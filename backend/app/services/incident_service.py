"""Core orchestration service connecting SQLite incident storage, Hindsight memory, and Groq AI."""

from __future__ import annotations

import re
from collections import Counter, defaultdict
from typing import Dict, List, Optional

from sqlalchemy.orm import Session

from app.config import get_settings
from app.models.incident import FeedbackRecord, Incident
from app.schemas.incident import (
    AnalyzeAlertRequest,
    AnalyzeAlertResponse,
    FailedFixWarning,
    FeedbackRequest,
    FeedbackResponse,
    IncidentCreate,
    IncidentOut,
    IncidentOverviewStats,
    InsightsResponse,
    RecalledIncidentEvidence,
)
from app.services.groq_service import GroqAIService
from app.services.hindsight_service import HindsightMemoryService
from app.utils.sanitizer import mask_list, mask_secrets


class IncidentService:
    """Orchestrates incident intake, memory recall/retain/reflect, AI triage, and real analytics."""

    def __init__(
        self,
        memory_service: Optional[HindsightMemoryService] = None,
        ai_service: Optional[GroqAIService] = None,
    ):
        self.settings = get_settings()
        self.memory = memory_service or HindsightMemoryService(self.settings)
        self.ai = ai_service or GroqAIService(self.settings)

    def generate_next_incident_id(self, db: Session) -> str:
        """Generate next sequential INC-XXX identifier."""
        rows = db.query(Incident.incident_id).all()
        max_num = 0
        for (iid,) in rows:
            match = re.search(r"(\d+)$", iid or "")
            if match:
                max_num = max(max_num, int(match.group(1)))
        return f"INC-{max_num + 1:03d}"

    def get_overview_stats(self, db: Session) -> IncidentOverviewStats:
        incidents = db.query(Incident).all()
        total = len(incidents)
        active = sum(1 for i in incidents if i.status in ("active", "investigating"))
        resolved = sum(1 for i in incidents if i.status == "resolved")
        failed_fixes = sum(len(i.failed_fixes or []) for i in incidents)
        synthetic_count = sum(1 for i in incidents if i.is_synthetic)
        return IncidentOverviewStats(
            total_incidents=total,
            active_incidents=active,
            resolved_incidents=resolved,
            failed_fixes=failed_fixes,
            synthetic_count=synthetic_count,
        )

    def list_incidents(
        self,
        db: Session,
        search: Optional[str] = None,
        service: Optional[str] = None,
        severity: Optional[str] = None,
        status: Optional[str] = None,
        sort: str = "newest",
    ) -> List[Incident]:
        query = db.query(Incident)
        if severity and severity != "all":
            query = query.filter(Incident.severity == severity)
        if status and status != "all":
            query = query.filter(Incident.status == status)
        if service and service != "all":
            query = query.filter(Incident.service.ilike(f"%{service}%"))

        if sort == "oldest":
            query = query.order_by(Incident.created_at.asc())
        else:
            query = query.order_by(Incident.created_at.desc())

        items = query.all()
        if search:
            term = search.strip().lower()
            items = [
                inc
                for inc in items
                if term in inc.incident_id.lower()
                or term in inc.service.lower()
                or term in inc.alert_text.lower()
                or term in (inc.root_cause or "").lower()
            ]
        return items

    def get_incident_by_id(self, db: Session, incident_id: str) -> Optional[Incident]:
        return db.query(Incident).filter(Incident.incident_id == incident_id).first()

    def create_incident(self, db: Session, payload: IncidentCreate) -> Incident:
        iid = payload.incident_id or self.generate_next_incident_id(db)
        inc = Incident(
            incident_id=iid,
            team_name=payload.team_name or self.settings.team_name,
            service=mask_secrets(payload.service),
            severity=payload.severity,
            status=payload.status,
            alert_text=mask_secrets(payload.alert_text),
            symptoms=mask_list(payload.symptoms),
            root_cause=mask_secrets(payload.root_cause),
            troubleshooting_attempts=mask_list(payload.troubleshooting_attempts),
            successful_fixes=mask_list(payload.successful_fixes),
            failed_fixes=mask_list(payload.failed_fixes),
            resolution=mask_secrets(payload.resolution),
            lessons_learned=mask_secrets(payload.lessons_learned),
            is_synthetic=payload.is_synthetic,
        )
        db.add(inc)
        db.commit()
        db.refresh(inc)

        mem_res = self.memory.retain_incident(db, inc, context="incident_created")
        inc.memory_provider = mem_res.provider
        inc.memory_synced = mem_res.success and mem_res.provider == "hindsight_cloud"
        db.commit()
        db.refresh(inc)
        return inc

    def analyze_alert(self, db: Session, payload: AnalyzeAlertRequest) -> AnalyzeAlertResponse:
        sanitized_alert = mask_secrets(payload.alert_text.strip())
        team_name = payload.team_name or self.settings.team_name

        # Step 1: Extract service, severity, symptoms
        service, severity, symptoms = self.ai.extract_alert_context(
            sanitized_alert,
            service_hint=payload.service_hint,
            severity_hint=payload.severity_hint,
        )

        # Step 2: Recall memories ONLY when memory_enabled is True
        recalled: List[RecalledIncidentEvidence] = []
        if payload.memory_enabled:
            recalled, memory_provider, memory_msg = self.memory.recall_similar_incidents(
                db=db,
                query_text=sanitized_alert,
                service=service,
                symptoms=symptoms,
                team_name=team_name,
                max_history_incident_num=payload.max_history_incident_num,
            )
        else:
            memory_provider = "disabled"
            memory_msg = "Memory is OFF. Historical incident recall was skipped; showing stateless recommendations only."

        # Step 3: Build evidence-backed failed-fix warnings strictly from recalled records
        failed_warnings = self._build_failed_fix_warnings(recalled)

        # Step 4: Generate ranked recommendations with Groq (or grounded deterministic fallback)
        ai_result = self.ai.generate_triage(
            alert_text=sanitized_alert,
            service=service,
            severity=severity,
            symptoms=symptoms,
            recalled_incidents=recalled,
            failed_warnings=failed_warnings,
            memory_enabled=payload.memory_enabled,
        )

        # Step 5: Reflect on recalled experiences if memory is enabled and matches exist
        reflection_summary = ""
        if payload.memory_enabled and recalled:
            reflection_summary = self.memory.reflect_on_incidents(
                db=db,
                service=ai_result["service"],
                recalled=recalled,
                team_name=team_name,
                use_cloud=(memory_provider == "hindsight_cloud"),
            )

        no_history_msg: Optional[str] = None
        if payload.memory_enabled and not recalled:
            no_history_msg = (
                "No similar historical incident found. This recommendation is based on current "
                "symptoms, not previous incident memory."
            )

        # Step 6: Persist incident record if requested (not during ephemeral story replay)
        incident_id = f"DEMO-STEP-{payload.max_history_incident_num}" if payload.max_history_incident_num else ""
        if payload.create_incident:
            new_inc = Incident(
                incident_id=self.generate_next_incident_id(db),
                team_name=team_name,
                service=ai_result["service"],
                severity=ai_result["severity"],
                status="active",
                alert_text=sanitized_alert,
                symptoms=ai_result["symptoms"],
                root_cause="",
                troubleshooting_attempts=[],
                successful_fixes=[],
                failed_fixes=[],
                resolution="",
                lessons_learned="",
                is_synthetic=False,
                memory_synced=False,
                memory_provider=memory_provider,
            )
            db.add(new_inc)
            db.commit()
            db.refresh(new_inc)
            incident_id = new_inc.incident_id

        return AnalyzeAlertResponse(
            incident_id=incident_id or "INC-LIVE",
            service=ai_result["service"],
            severity=ai_result["severity"],
            symptoms=ai_result["symptoms"],
            summary=ai_result["summary"],
            memory_enabled=payload.memory_enabled,
            memory_provider=memory_provider,
            memory_status_message=memory_msg,
            ai_provider=ai_result["ai_provider"],
            ai_warning=ai_result.get("ai_warning"),
            recalled_incidents=recalled,
            failed_fix_warnings=failed_warnings,
            recommendations=ai_result["recommendations"],
            reflection_summary=reflection_summary,
            no_similar_history_message=no_history_msg,
        )

    def submit_feedback(self, db: Session, payload: FeedbackRequest) -> FeedbackResponse:
        inc = self.get_incident_by_id(db, payload.incident_id)
        if not inc:
            raise ValueError(f"Incident '{payload.incident_id}' not found.")

        fix_clean = mask_secrets(payload.fix_title.strip())
        notes_clean = mask_secrets(payload.engineer_notes.strip())

        attempts = list(inc.troubleshooting_attempts or [])
        if fix_clean not in attempts:
            attempts.append(fix_clean)
        inc.troubleshooting_attempts = attempts

        if payload.root_cause:
            inc.root_cause = mask_secrets(payload.root_cause.strip())

        if payload.outcome == "worked":
            succ = list(inc.successful_fixes or [])
            if fix_clean not in succ:
                succ.append(fix_clean)
            inc.successful_fixes = succ
            inc.status = "resolved"
            inc.resolution = notes_clean or f"Resolved by applying: {fix_clean}"
            if payload.lessons_learned:
                inc.lessons_learned = mask_secrets(payload.lessons_learned.strip())
            elif not inc.lessons_learned:
                inc.lessons_learned = f"Verified fix for {inc.service}: {fix_clean}."
        else:
            failed = list(inc.failed_fixes or [])
            if fix_clean not in failed:
                failed.append(fix_clean)
            inc.failed_fixes = failed
            if inc.status == "active":
                inc.status = "investigating"
            if payload.lessons_learned:
                inc.lessons_learned = mask_secrets(payload.lessons_learned.strip())
            elif not inc.lessons_learned:
                inc.lessons_learned = f"Avoid repeating '{fix_clean}' on {inc.service} — confirmed ineffective."

        db.commit()
        db.refresh(inc)

        # Retain updated incident knowledge in Hindsight (or transparent fallback)
        mem_res = self.memory.retain_incident(
            db=db,
            incident=inc,
            context=f"feedback_{payload.outcome}",
            extra_note=f"Fix '{fix_clean}' marked as {payload.outcome}. {notes_clean}".strip(),
        )

        feedback_row = FeedbackRecord(
            incident_id=inc.incident_id,
            fix_title=fix_clean,
            outcome=payload.outcome,
            engineer_notes=notes_clean,
            memory_retained=mem_res.success,
            memory_provider=mem_res.provider,
            memory_error=mem_res.error,
        )
        db.add(feedback_row)
        db.commit()
        db.refresh(inc)

        reflection_note = (
            f"Recorded '{fix_clean}' as {payload.outcome.upper()} for {inc.incident_id}. "
            f"Future recalls for {inc.service} will reflect this outcome."
        )

        return FeedbackResponse(
            status="recorded",
            incident=IncidentOut.model_validate(inc),
            memory_retained=mem_res.success,
            memory_provider=mem_res.provider,
            memory_message=mem_res.message,
            reflection_updated=reflection_note,
        )

    def compute_insights(self, db: Session) -> InsightsResponse:
        incidents = db.query(Incident).order_by(Incident.created_at.asc()).all()
        total = len(incidents)
        active = sum(1 for i in incidents if i.status in ("active", "investigating"))
        resolved = sum(1 for i in incidents if i.status == "resolved")

        total_succ = sum(len(i.successful_fixes or []) for i in incidents)
        total_fail = sum(len(i.failed_fixes or []) for i in incidents)
        denom = total_succ + total_fail
        succ_rate = round((total_succ / denom) * 100, 1) if denom else 0.0
        fail_rate = round((total_fail / denom) * 100, 1) if denom else 0.0

        root_cause_counter: Counter[str] = Counter()
        failed_fix_map: Dict[str, List[str]] = defaultdict(list)
        service_counter: Counter[str] = Counter()
        date_buckets: Dict[str, Dict[str, int]] = defaultdict(lambda: {"total": 0, "resolved": 0, "failed_attempts": 0})
        lessons: List[dict] = []

        for inc in incidents:
            service_counter[inc.service] += 1
            if inc.root_cause and not inc.root_cause.lower().startswith("pending"):
                root_cause_counter[inc.root_cause] += 1
            for ff in inc.failed_fixes or []:
                failed_fix_map[ff].append(inc.incident_id)

            day_key = inc.created_at.strftime("%Y-%m-%d")
            date_buckets[day_key]["total"] += 1
            if inc.status == "resolved":
                date_buckets[day_key]["resolved"] += 1
            date_buckets[day_key]["failed_attempts"] += len(inc.failed_fixes or [])

            if inc.lessons_learned:
                lessons.append(
                    {
                        "incident_id": inc.incident_id,
                        "service": inc.service,
                        "lesson": inc.lessons_learned,
                        "is_synthetic": inc.is_synthetic,
                    }
                )

        most_repeated_root_causes = [
            {"root_cause": rc, "count": cnt}
            for rc, cnt in root_cause_counter.most_common(6)
        ]

        frequently_repeated_failed_fixes = [
            {"fix": fix, "count": len(ids), "incidents": ids}
            for fix, ids in sorted(failed_fix_map.items(), key=lambda kv: len(kv[1]), reverse=True)[:6]
        ]

        incidents_over_time = [
            {"date": day, **vals}
            for day, vals in sorted(date_buckets.items())
        ]

        service_distribution = [
            {"service": svc, "count": cnt}
            for svc, cnt in service_counter.most_common()
        ]

        synthetic_count = sum(1 for i in incidents if i.is_synthetic)
        notice = (
            f"All metrics are computed directly from {total} stored incident record(s) in SQLite "
            f"({synthetic_count} synthetic demonstration record(s), {total - synthetic_count} live record(s))."
        )

        return InsightsResponse(
            total_incidents=total,
            active_incidents=active,
            resolved_incidents=resolved,
            total_successful_fixes=total_succ,
            total_failed_fixes=total_fail,
            fix_success_rate=succ_rate,
            fix_failure_rate=fail_rate,
            most_repeated_root_causes=most_repeated_root_causes,
            frequently_repeated_failed_fixes=frequently_repeated_failed_fixes,
            incidents_over_time=incidents_over_time,
            service_distribution=service_distribution,
            lessons_learned=lessons[:12],
            synthetic_data_notice=notice,
        )

    @staticmethod
    def _build_failed_fix_warnings(recalled: List[RecalledIncidentEvidence]) -> List[FailedFixWarning]:
        if not recalled:
            return []
        fix_incidents: Dict[str, List[str]] = defaultdict(list)
        for item in recalled:
            for ff in item.failed_fixes:
                norm = ff.strip()
                if norm and item.incident_id not in fix_incidents[norm]:
                    fix_incidents[norm].append(item.incident_id)

        warnings: List[FailedFixWarning] = []
        for fix_name, inc_ids in sorted(fix_incidents.items(), key=lambda kv: len(kv[1]), reverse=True):
            count = len(inc_ids)
            noun = "incident" if count == 1 else "similar previous incidents"
            msg = (
                f"WARNING: '{fix_name}' failed in {count} {noun} ({', '.join(inc_ids)}). "
                f"Investigate root cause before repeating this action."
            )
            warnings.append(
                FailedFixWarning(
                    fix_name=fix_name,
                    message=msg,
                    supporting_incidents=inc_ids,
                    failure_count=count,
                )
            )
        return warnings
