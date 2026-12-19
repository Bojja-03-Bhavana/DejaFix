"""Hindsight Cloud memory integration service with bounded retries and transparent fallback."""

from __future__ import annotations

import logging
import re
import time
from dataclasses import dataclass
from typing import Any, Dict, List, Optional, Tuple

from hindsight_client import Hindsight
from sqlalchemy.orm import Session

from app.config import Settings, get_settings
from app.models.incident import Incident, MemoryFallbackEntry
from app.schemas.incident import RecalledIncidentEvidence
from app.utils.sanitizer import mask_dict, mask_secrets

logger = logging.getLogger(__name__)


def slugify_bank_id(team_name: str, default_bank_id: str) -> str:
    """Create a clean, deterministic memory bank ID per team."""
    if not team_name:
        return default_bank_id
    slug = re.sub(r"[^a-z0-9]+", "-", team_name.lower()).strip("-")
    return f"dejafix-{slug}" if slug else default_bank_id


@dataclass
class MemoryOperationResult:
    success: bool
    provider: str  # "hindsight_cloud" | "local_fallback" | "unavailable" | "disabled"
    message: str
    error: str = ""


class HindsightMemoryService:
    """Service layer wrapping Hindsight Cloud retain(), recall(), and reflect()."""

    def __init__(self, settings: Optional[Settings] = None):
        self.settings = settings or get_settings()
        self._client: Optional[Hindsight] = None
        self._initialized_banks: set[str] = set()

    def _get_client(self) -> Optional[Hindsight]:
        if not self.settings.has_hindsight_key:
            return None
        if self._client is None:
            self._client = Hindsight(
                base_url=self.settings.hindsight_base_url,
                api_key=self.settings.hindsight_api_key,
                timeout=float(self.settings.hindsight_timeout_seconds),
                max_attempts=3,
            )
        return self._client

    def _retry_call(self, fn, max_attempts: int = 3, base_delay: float = 0.6):
        """Execute a Hindsight SDK call with bounded exponential backoff retries."""
        last_exc: Optional[Exception] = None
        for attempt in range(1, max_attempts + 1):
            try:
                return fn()
            except Exception as exc:
                last_exc = exc
                logger.warning("Hindsight attempt %s/%s failed: %s", attempt, max_attempts, exc)
                if attempt < max_attempts:
                    time.sleep(base_delay * attempt)
        assert last_exc is not None
        raise last_exc

    def ensure_team_bank(self, bank_id: str, team_name: str) -> None:
        """Ensure a Hindsight memory bank exists for the team."""
        if bank_id in self._initialized_banks:
            return
        client = self._get_client()
        if client is None:
            return
        try:
            self._retry_call(
                lambda: client.create_bank(
                    bank_id=bank_id,
                    name=f"DejaFix - {team_name}",
                    mission=(
                        "Store production incident alerts, symptoms, root causes, successful fixes, "
                        "failed troubleshooting attempts, and lessons learned so the team never repeats failed fixes."
                    ),
                ),
                max_attempts=2,
            )
            self._initialized_banks.add(bank_id)
        except Exception as exc:
            # If the bank already exists or endpoint handles implicit bank creation, log and continue
            logger.info("ensure_team_bank(%s) note: %s", bank_id, exc)
            self._initialized_banks.add(bank_id)

    def check_health(self, team_name: Optional[str] = None) -> Tuple[bool, str]:
        """Verify Hindsight Cloud connectivity if credentials are present."""
        if not self.settings.has_hindsight_key:
            return False, "Hindsight API key not configured"
        client = self._get_client()
        if client is None:
            return False, "Hindsight client unavailable"
        bank_id = slugify_bank_id(team_name or self.settings.team_name, self.settings.memory_bank_id)
        try:
            self._retry_call(lambda: client.recall(bank_id=bank_id, query="health check", max_tokens=64, budget="low"), max_attempts=1)
            return True, "Connected to Hindsight Cloud"
        except Exception as exc:
            return False, f"Hindsight Cloud unreachable: {exc}"

    def retain_incident(
        self,
        db: Session,
        incident: Incident,
        context: str = "incident_outcome",
        extra_note: str = "",
    ) -> MemoryOperationResult:
        """Persist sanitized incident knowledge using Hindsight retain(), or clearly labelled fallback."""
        bank_id = slugify_bank_id(incident.team_name, self.settings.memory_bank_id)

        sanitized_payload = mask_dict(
            {
                "incident_id": incident.incident_id,
                "service": incident.service,
                "severity": incident.severity,
                "status": incident.status,
                "alert_text": incident.alert_text,
                "symptoms": incident.symptoms or [],
                "root_cause": incident.root_cause or "",
                "actions_attempted": incident.troubleshooting_attempts or [],
                "successful_actions": incident.successful_fixes or [],
                "failed_actions": incident.failed_fixes or [],
                "resolution": incident.resolution or "",
                "lessons_learned": incident.lessons_learned or "",
                "extra_note": extra_note,
            }
        )

        content = (
            f"Incident {sanitized_payload['incident_id']} | Service: {sanitized_payload['service']} "
            f"| Severity: {sanitized_payload['severity']} | Status: {sanitized_payload['status']} "
            f"| Timestamp: {incident.created_at.isoformat()}\n"
            f"Alert: {sanitized_payload['alert_text']}\n"
            f"Symptoms: {'; '.join(sanitized_payload['symptoms']) or 'N/A'}\n"
            f"Root Cause: {sanitized_payload['root_cause'] or 'Under investigation'}\n"
            f"Actions Attempted: {'; '.join(sanitized_payload['actions_attempted']) or 'None'}\n"
            f"Successful Actions: {'; '.join(sanitized_payload['successful_actions']) or 'None'}\n"
            f"Failed Actions: {'; '.join(sanitized_payload['failed_actions']) or 'None'}\n"
            f"Resolution: {sanitized_payload['resolution'] or 'Pending'}\n"
            f"Lessons Learned: {sanitized_payload['lessons_learned'] or 'Pending'}"
        )
        if sanitized_payload["extra_note"]:
            content += f"\nEngineer Feedback Note: {sanitized_payload['extra_note']}"

        tags = [incident.service, incident.severity, f"status:{incident.status}"]
        if incident.is_synthetic:
            tags.append("synthetic")

        client = self._get_client()
        if client is not None:
            try:
                self.ensure_team_bank(bank_id, incident.team_name)
                resp = self._retry_call(
                    lambda: client.retain(
                        bank_id=bank_id,
                        content=content,
                        timestamp=incident.created_at.isoformat(),
                        context=context,
                        document_id=incident.incident_id,
                        metadata={
                            "incident_id": incident.incident_id,
                            "service": incident.service,
                            "severity": incident.severity,
                            "is_synthetic": str(incident.is_synthetic).lower(),
                        },
                        tags=tags,
                    )
                )
                if getattr(resp, "success", False):
                    incident.memory_synced = True
                    incident.memory_provider = "hindsight_cloud"
                    db.commit()
                    return MemoryOperationResult(
                        success=True,
                        provider="hindsight_cloud",
                        message=f"Retained {incident.incident_id} into Hindsight Cloud bank '{bank_id}'.",
                    )
                raise RuntimeError("Hindsight retain() returned success=False")
            except Exception as exc:
                err_msg = mask_secrets(str(exc))
                logger.error("Hindsight retain failed for %s: %s", incident.incident_id, err_msg)
                if not self.settings.enable_local_memory_fallback:
                    return MemoryOperationResult(
                        success=False,
                        provider="unavailable",
                        message="Hindsight Cloud memory service unavailable; outcome was saved to SQLite only.",
                        error=err_msg,
                    )
                # Explicit local development fallback (never disguised as Hindsight Cloud)
                self._save_local_fallback(db, bank_id, incident.incident_id, content, context, tags)
                incident.memory_synced = False
                incident.memory_provider = "local_fallback"
                db.commit()
                return MemoryOperationResult(
                    success=True,
                    provider="local_fallback",
                    message=(
                        "Hindsight Cloud unavailable — stored in local development memory fallback "
                        "(not Hindsight Cloud)."
                    ),
                    error=err_msg,
                )

        # No Hindsight credentials configured
        if self.settings.enable_local_memory_fallback:
            self._save_local_fallback(db, bank_id, incident.incident_id, content, context, tags)
            incident.memory_synced = False
            incident.memory_provider = "local_fallback"
            db.commit()
            return MemoryOperationResult(
                success=True,
                provider="local_fallback",
                message=(
                    "Hindsight Cloud credentials not configured — saved to local development memory fallback "
                    "(not Hindsight Cloud)."
                ),
            )

        return MemoryOperationResult(
            success=False,
            provider="unavailable",
            message="Memory service unavailable: Hindsight API key not configured and local fallback disabled.",
        )

    def _save_local_fallback(
        self,
        db: Session,
        bank_id: str,
        incident_id: str,
        content: str,
        context: str,
        tags: List[str],
    ) -> None:
        db.add(
            MemoryFallbackEntry(
                bank_id=bank_id,
                incident_id=incident_id,
                content=mask_secrets(content),
                context=context,
                tags=tags,
            )
        )

    def recall_similar_incidents(
        self,
        db: Session,
        query_text: str,
        service: str,
        symptoms: List[str],
        team_name: Optional[str] = None,
        max_history_incident_num: Optional[int] = None,
        limit: int = 4,
    ) -> Tuple[List[RecalledIncidentEvidence], str, str]:
        """Retrieve relevant prior incidents via Hindsight recall() or explicit local fallback.

        Returns (recalled_items, memory_provider, status_message).
        """
        resolved_team = team_name or self.settings.team_name
        bank_id = slugify_bank_id(resolved_team, self.settings.memory_bank_id)
        sanitized_query = mask_secrets(f"{service}: {query_text} Symptoms: {', '.join(symptoms)}")

        client = self._get_client()
        # Note: Demo story progression with max_history_incident_num uses deterministic timeline slicing
        if client is not None and max_history_incident_num is None:
            try:
                self.ensure_team_bank(bank_id, resolved_team)
                recall_resp = self._retry_call(
                    lambda: client.recall(
                        bank_id=bank_id,
                        query=sanitized_query,
                        max_tokens=2048,
                        budget="mid",
                    )
                )
                results = getattr(recall_resp, "results", []) or []
                evidence = self._map_hindsight_results(db, results, limit=limit)
                return (
                    evidence,
                    "hindsight_cloud",
                    f"Recalled {len(evidence)} historical memory match(es) from Hindsight Cloud bank '{bank_id}'.",
                )
            except Exception as exc:
                err_msg = mask_secrets(str(exc))
                logger.error("Hindsight recall failed: %s", err_msg)
                if not self.settings.enable_local_memory_fallback:
                    return (
                        [],
                        "unavailable",
                        f"Memory service unavailable: Hindsight Cloud recall() failed ({err_msg}).",
                    )
                evidence = self._local_recall(
                    db,
                    query_text=sanitized_query,
                    service=service,
                    symptoms=symptoms,
                    max_history_incident_num=max_history_incident_num,
                    limit=limit,
                )
                return (
                    evidence,
                    "local_fallback",
                    f"Hindsight Cloud unavailable ({err_msg}) — recalled {len(evidence)} match(es) from local development fallback.",
                )

        if self.settings.enable_local_memory_fallback:
            evidence = self._local_recall(
                db,
                query_text=sanitized_query,
                service=service,
                symptoms=symptoms,
                max_history_incident_num=max_history_incident_num,
                limit=limit,
            )
            reason = (
                "Demo timeline slice active — using local development memory store."
                if max_history_incident_num is not None
                else "Hindsight Cloud API key not configured — using local development memory fallback (not Hindsight Cloud)."
            )
            return (evidence, "local_fallback", reason)

        return (
            [],
            "unavailable",
            "Memory service unavailable: Hindsight Cloud not configured and local fallback disabled.",
        )

    def _map_hindsight_results(
        self, db: Session, results: List[Any], limit: int = 4
    ) -> List[RecalledIncidentEvidence]:
        """Map Hindsight RecallResult items back to verified incident records."""
        evidences: List[RecalledIncidentEvidence] = []
        seen_ids: set[str] = set()

        for item in results:
            text = getattr(item, "text", "") or ""
            metadata = getattr(item, "metadata", None) or {}
            doc_id = getattr(item, "document_id", None) or metadata.get("incident_id")
            if not doc_id:
                match = re.search(r"\b(INC-\d+)\b", text)
                if match:
                    doc_id = match.group(1)

            scores = getattr(item, "scores", None) or {}
            score_val: Optional[float] = None
            if isinstance(scores, dict):
                for key in ("combined", "rerank", "semantic", "score"):
                    if isinstance(scores.get(key), (int, float)):
                        score_val = round(float(scores[key]), 3)
                        break

            if doc_id and doc_id not in seen_ids:
                inc = db.query(Incident).filter(Incident.incident_id == doc_id).first()
                if inc:
                    seen_ids.add(doc_id)
                    evidences.append(
                        RecalledIncidentEvidence(
                            incident_id=inc.incident_id,
                            service=inc.service,
                            severity=inc.severity,
                            root_cause=inc.root_cause or "Under investigation",
                            successful_fixes=inc.successful_fixes or [],
                            failed_fixes=inc.failed_fixes or [],
                            lessons_learned=inc.lessons_learned or "",
                            relevance_score=score_val,
                            why_recalled=f"Hindsight TEMPR recall matched memory snippet: {text[:160]}",
                            source="hindsight_cloud",
                            is_synthetic=inc.is_synthetic,
                        )
                    )
            if len(evidences) >= limit:
                break

        return evidences

    def _local_recall(
        self,
        db: Session,
        query_text: str,
        service: str,
        symptoms: List[str],
        max_history_incident_num: Optional[int] = None,
        limit: int = 4,
    ) -> List[RecalledIncidentEvidence]:
        """Transparent local keyword+service similarity recall over stored SQLite incidents."""
        candidates = db.query(Incident).order_by(Incident.created_at.asc()).all()
        query_tokens = self._tokenize(f"{service} {query_text} {' '.join(symptoms)}")
        if not query_tokens:
            return []

        scored: List[Tuple[float, Incident, List[str]]] = []
        for inc in candidates:
            if max_history_incident_num is not None:
                inc_num = self._extract_incident_number(inc.incident_id)
                if inc_num is None or inc_num >= max_history_incident_num:
                    continue

            corpus = (
                f"{inc.service} {inc.alert_text} {' '.join(inc.symptoms or [])} "
                f"{inc.root_cause} {inc.lessons_learned}"
            )
            doc_tokens = self._tokenize(corpus)
            overlap = query_tokens.intersection(doc_tokens)
            if not overlap:
                continue

            # Weighted score: token Jaccard-like recall + exact service bonus
            base_score = len(overlap) / max(len(query_tokens), 1)
            service_bonus = 0.28 if inc.service.lower() == service.lower() else 0.0
            score = min(0.99, round(base_score * 0.72 + service_bonus, 3))

            if score >= 0.22:
                matched_terms = sorted(list(overlap))[:6]
                scored.append((score, inc, matched_terms))

        scored.sort(key=lambda pair: pair[0], reverse=True)
        evidences: List[RecalledIncidentEvidence] = []
        for score, inc, matched_terms in scored[:limit]:
            why = (
                f"Matched service '{inc.service}' and terms [{', '.join(matched_terms)}]"
                if inc.service.lower() == service.lower()
                else f"Matched shared symptom terms [{', '.join(matched_terms)}]"
            )
            evidences.append(
                RecalledIncidentEvidence(
                    incident_id=inc.incident_id,
                    service=inc.service,
                    severity=inc.severity,
                    root_cause=inc.root_cause or "Under investigation",
                    successful_fixes=inc.successful_fixes or [],
                    failed_fixes=inc.failed_fixes or [],
                    lessons_learned=inc.lessons_learned or "",
                    relevance_score=score,
                    why_recalled=why,
                    source="local_fallback",
                    is_synthetic=inc.is_synthetic,
                )
            )
        return evidences

    def reflect_on_incidents(
        self,
        db: Session,
        service: str,
        recalled: List[RecalledIncidentEvidence],
        team_name: Optional[str] = None,
        use_cloud: bool = True,
    ) -> str:
        """Synthesize historical lessons using Hindsight reflect() or transparent local summary."""
        if not recalled:
            return "No prior matching incidents were available for reflection."

        resolved_team = team_name or self.settings.team_name
        bank_id = slugify_bank_id(resolved_team, self.settings.memory_bank_id)
        client = self._get_client()

        if use_cloud and client is not None:
            try:
                query = (
                    f"What troubleshooting actions have repeatedly failed for {service} or similar symptoms, "
                    f"and what lessons should engineers follow?"
                )
                resp = self._retry_call(
                    lambda: client.reflect(bank_id=bank_id, query=query, budget="low")
                )
                text = getattr(resp, "text", "") or ""
                if text.strip():
                    return text.strip()
            except Exception as exc:
                logger.warning("Hindsight reflect() failed, falling back to deterministic synthesis: %s", exc)

        # Deterministic reflection strictly grounded in recalled evidence
        failed_counts: Dict[str, List[str]] = {}
        worked_items: List[str] = []
        for item in recalled:
            for ff in item.failed_fixes:
                failed_counts.setdefault(ff, []).append(item.incident_id)
            for sf in item.successful_fixes:
                worked_items.append(f"{sf} ({item.incident_id})")

        parts: List[str] = []
        if failed_counts:
            top_failed, ids = max(failed_counts.items(), key=lambda kv: len(kv[1]))
            parts.append(
                f"Avoid repeating '{top_failed}' — it failed in {', '.join(ids)}."
            )
        if worked_items:
            parts.append(f"Proven fixes from history: {worked_items[0]}.")
        return " ".join(parts) if parts else "Review recalled incident root causes before taking action."

    @staticmethod
    def _tokenize(text: str) -> set[str]:
        stopwords = {
            "the", "and", "for", "with", "from", "into", "that", "this", "are", "was",
            "were", "has", "have", "had", "returning", "errors", "error", "issue", "on",
            "in", "to", "of", "a", "an", "by", "after", "under", "during", "due",
        }
        words = set(re.findall(r"[a-z0-9_/-]{3,}", text.lower()))
        return {w for w in words if w not in stopwords}

    @staticmethod
    def _extract_incident_number(incident_id: str) -> Optional[int]:
        match = re.search(r"(\d+)$", incident_id or "")
        return int(match.group(1)) if match else None
