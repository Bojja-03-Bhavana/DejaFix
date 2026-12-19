"""Groq AI service using openai/gpt-oss-120b with structured outputs, retries, and safe fallbacks."""

from __future__ import annotations

import json
import logging
import re
from typing import Any, Dict, List, Optional, Tuple

from groq import Groq
from pydantic import BaseModel, Field

from app.config import Settings, get_settings
from app.schemas.incident import (
    FailedFixWarning,
    RankedRecommendation,
    RecalledIncidentEvidence,
    SeverityType,
)
from app.utils.sanitizer import mask_secrets

logger = logging.getLogger(__name__)


class GroqStructuredRecommendation(BaseModel):
    rank: int
    title: str
    action_steps: List[str] = Field(default_factory=list)
    rationale: str
    evidence_type: str  # "historical_evidence" | "general_suggestion"
    supporting_incidents: List[str] = Field(default_factory=list)
    requires_human_approval: bool = False
    risk_note: Optional[str] = None


class GroqStructuredOutput(BaseModel):
    service: str
    severity: SeverityType
    symptoms: List[str]
    summary: str
    recommendations: List[GroqStructuredRecommendation]


_RISKY_KEYWORDS = (
    "restart",
    "reboot",
    "terminate",
    "kill",
    "delete",
    "flush",
    "rollback",
    "roll back",
    "drain",
    "cordon",
    "scale",
    "drop",
)


def _needs_human_approval(title: str, steps: List[str]) -> bool:
    combined = f"{title} {' '.join(steps)}".lower()
    return any(kw in combined for kw in _RISKY_KEYWORDS)


class GroqAIService:
    """Service wrapping Groq chat completions for incident triage and ranking."""

    def __init__(self, settings: Optional[Settings] = None):
        self.settings = settings or get_settings()
        self._client: Optional[Groq] = None

    def _get_client(self) -> Optional[Groq]:
        if not self.settings.has_groq_key:
            return None
        if self._client is None:
            self._client = Groq(
                api_key=self.settings.groq_api_key,
                timeout=float(self.settings.groq_timeout_seconds),
                max_retries=2,
            )
        return self._client

    def extract_alert_context(
        self,
        alert_text: str,
        service_hint: Optional[str] = None,
        severity_hint: Optional[SeverityType] = None,
    ) -> Tuple[str, SeverityType, List[str]]:
        """Extract service, severity, and technical symptoms quickly for recall query building."""
        lowered = alert_text.lower()

        # Heuristic extraction first (also used when Groq key is absent)
        service = service_hint or self._infer_service(lowered)
        severity = severity_hint or self._infer_severity(lowered)
        symptoms = self._infer_symptoms(alert_text)
        return service, severity, symptoms

    def generate_triage(
        self,
        alert_text: str,
        service: str,
        severity: SeverityType,
        symptoms: List[str],
        recalled_incidents: List[RecalledIncidentEvidence],
        failed_warnings: List[FailedFixWarning],
        memory_enabled: bool,
    ) -> Dict[str, Any]:
        """Generate ranked recommendations using Groq openai/gpt-oss-120b or safe fallback."""
        sanitized_alert = mask_secrets(alert_text)
        client = self._get_client()

        if client is None:
            return self._deterministic_triage(
                alert_text=sanitized_alert,
                service=service,
                severity=severity,
                symptoms=symptoms,
                recalled_incidents=recalled_incidents,
                failed_warnings=failed_warnings,
                memory_enabled=memory_enabled,
                ai_warning="GROQ_API_KEY not configured — using deterministic incident analysis fallback.",
            )

        history_context = self._format_recalled_for_prompt(recalled_incidents, failed_warnings, memory_enabled)
        system_prompt = (
            "You are DejaFix, a senior SRE incident response assistant. "
            "Analyze the alert and ONLY cite historical incident IDs provided in the context. "
            "NEVER invent past incidents or claim a fix worked without evidence. "
            "Clearly distinguish 'historical_evidence' (backed by provided incident IDs) from 'general_suggestion'. "
            "Never recommend auto-executing risky production changes; mark risky actions with requires_human_approval=true."
        )
        user_prompt = (
            f"Incoming Alert: {sanitized_alert}\n"
            f"Detected Service: {service}\n"
            f"Detected Severity: {severity}\n"
            f"Extracted Symptoms: {json.dumps(symptoms)}\n"
            f"Memory Enabled: {memory_enabled}\n\n"
            f"{history_context}\n\n"
            "Return ranked troubleshooting recommendations explaining why each is suggested."
        )

        # Attempt 1 & 2: Structured JSON output via json_schema
        schema = {
            "type": "object",
            "properties": {
                "service": {"type": "string"},
                "severity": {"type": "string", "enum": ["critical", "high", "medium", "low"]},
                "symptoms": {"type": "array", "items": {"type": "string"}},
                "summary": {"type": "string"},
                "recommendations": {
                    "type": "array",
                    "items": {
                        "type": "object",
                        "properties": {
                            "rank": {"type": "integer"},
                            "title": {"type": "string"},
                            "action_steps": {"type": "array", "items": {"type": "string"}},
                            "rationale": {"type": "string"},
                            "evidence_type": {
                                "type": "string",
                                "enum": ["historical_evidence", "general_suggestion"],
                            },
                            "supporting_incidents": {"type": "array", "items": {"type": "string"}},
                            "requires_human_approval": {"type": "boolean"},
                            "risk_note": {"type": ["string", "null"]},
                        },
                        "required": [
                            "rank",
                            "title",
                            "action_steps",
                            "rationale",
                            "evidence_type",
                            "supporting_incidents",
                            "requires_human_approval",
                            "risk_note",
                        ],
                        "additionalProperties": False,
                    },
                },
            },
            "required": ["service", "severity", "symptoms", "summary", "recommendations"],
            "additionalProperties": False,
        }

        valid_recalled_ids = {item.incident_id for item in recalled_incidents}

        for attempt in range(1, 3):
            try:
                completion = client.chat.completions.create(
                    model=self.settings.groq_model,
                    temperature=0.1,
                    messages=[
                        {"role": "system", "content": system_prompt},
                        {"role": "user", "content": user_prompt},
                    ],
                    response_format={
                        "type": "json_schema",
                        "json_schema": {
                            "name": "dejafix_triage_response",
                            "strict": True,
                            "schema": schema,
                        },
                    },
                )
                raw = completion.choices[0].message.content or "{}"
                parsed = GroqStructuredOutput.model_validate_json(raw)

                recs: List[RankedRecommendation] = []
                for idx, rec in enumerate(parsed.recommendations, start=1):
                    # Guardrail: strip any hallucinated incident IDs not actually recalled
                    verified_ids = [iid for iid in rec.supporting_incidents if iid in valid_recalled_ids]
                    ev_type = "historical_evidence" if verified_ids and memory_enabled else "general_suggestion"
                    needs_approval = rec.requires_human_approval or _needs_human_approval(rec.title, rec.action_steps)
                    recs.append(
                        RankedRecommendation(
                            rank=idx,
                            title=rec.title,
                            action_steps=rec.action_steps,
                            rationale=rec.rationale,
                            evidence_type=ev_type,
                            supporting_incidents=verified_ids,
                            requires_human_approval=needs_approval,
                            risk_note=rec.risk_note or (
                                "Requires explicit engineer approval before running in production."
                                if needs_approval
                                else None
                            ),
                        )
                    )

                return {
                    "service": parsed.service or service,
                    "severity": parsed.severity or severity,
                    "symptoms": parsed.symptoms or symptoms,
                    "summary": parsed.summary,
                    "recommendations": recs,
                    "ai_provider": "groq",
                    "ai_warning": None,
                }
            except Exception as exc:
                logger.warning("Groq structured output attempt %s failed: %s", attempt, exc)

        # Fallback to plain-text Groq completion
        try:
            completion = client.chat.completions.create(
                model=self.settings.groq_model,
                temperature=0.2,
                messages=[
                    {"role": "system", "content": system_prompt},
                    {
                        "role": "user",
                        "content": user_prompt + "\nProvide concise plain-text triage steps.",
                    },
                ],
            )
            plain_text = (completion.choices[0].message.content or "").strip()
            if plain_text:
                fallback = self._deterministic_triage(
                    alert_text=sanitized_alert,
                    service=service,
                    severity=severity,
                    symptoms=symptoms,
                    recalled_incidents=recalled_incidents,
                    failed_warnings=failed_warnings,
                    memory_enabled=memory_enabled,
                    ai_warning="Structured schema failed; combined Groq plain-text guidance with grounded triage.",
                )
                fallback["summary"] = plain_text[:600]
                fallback["ai_provider"] = "groq"
                return fallback
        except Exception as exc:
            logger.error("Groq plain-text fallback failed: %s", exc)
            return self._deterministic_triage(
                alert_text=sanitized_alert,
                service=service,
                severity=severity,
                symptoms=symptoms,
                recalled_incidents=recalled_incidents,
                failed_warnings=failed_warnings,
                memory_enabled=memory_enabled,
                ai_warning=f"Groq API call failed ({mask_secrets(str(exc))}). Showing safe deterministic analysis.",
            )

        return self._deterministic_triage(
            alert_text=sanitized_alert,
            service=service,
            severity=severity,
            symptoms=symptoms,
            recalled_incidents=recalled_incidents,
            failed_warnings=failed_warnings,
            memory_enabled=memory_enabled,
            ai_warning="Groq returned an empty response; showing safe deterministic analysis.",
        )

    def _deterministic_triage(
        self,
        alert_text: str,
        service: str,
        severity: SeverityType,
        symptoms: List[str],
        recalled_incidents: List[RecalledIncidentEvidence],
        failed_warnings: List[FailedFixWarning],
        memory_enabled: bool,
        ai_warning: Optional[str] = None,
    ) -> Dict[str, Any]:
        """Grounded deterministic fallback when Groq API is unavailable or unconfigured."""
        recs: List[RankedRecommendation] = []
        seen_titles: set[str] = set()
        rank = 1

        # 1. Prioritize proven successful fixes from recalled incidents when memory is ON
        if memory_enabled and recalled_incidents:
            for item in recalled_incidents:
                for fix in item.successful_fixes:
                    norm = fix.strip()
                    if norm and norm.lower() not in seen_titles:
                        seen_titles.add(norm.lower())
                        needs_approval = _needs_human_approval(norm, [])
                        recs.append(
                            RankedRecommendation(
                                rank=rank,
                                title=norm,
                                action_steps=[
                                    f"Verify current {service} metrics match {item.incident_id} ({item.root_cause}).",
                                    f"Prepare execution plan for: {norm}.",
                                    "Confirm blast radius and obtain engineer approval before applying change.",
                                ],
                                rationale=(
                                    f"Previously resolved similar incident {item.incident_id} "
                                    f"(root cause: {item.root_cause})."
                                ),
                                evidence_type="historical_evidence",
                                supporting_incidents=[item.incident_id],
                                requires_human_approval=needs_approval,
                                risk_note=(
                                    "Production state change — requires explicit human approval."
                                    if needs_approval
                                    else None
                                ),
                            )
                        )
                        rank += 1

        # 2. Add general diagnostic recommendations tailored to detected symptoms (never claiming history if none)
        general_steps = self._general_recommendations_for(service, alert_text)
        for title, steps, rationale in general_steps:
            if title.lower() in seen_titles:
                continue
            # Do not promote a fix that is already in failed_warnings as top advice
            if any(w.fix_name.lower() in title.lower() or title.lower() in w.fix_name.lower() for w in failed_warnings):
                continue
            seen_titles.add(title.lower())
            needs_approval = _needs_human_approval(title, steps)
            recs.append(
                RankedRecommendation(
                    rank=rank,
                    title=title,
                    action_steps=steps,
                    rationale=rationale,
                    evidence_type="general_suggestion",
                    supporting_incidents=[],
                    requires_human_approval=needs_approval,
                    risk_note=(
                        "Requires explicit engineer approval before modifying production state."
                        if needs_approval
                        else None
                    ),
                )
            )
            rank += 1
            if len(recs) >= 4:
                break

        if memory_enabled and recalled_incidents:
            summary = (
                f"Analyzed {service} ({severity}). Recalled {len(recalled_incidents)} similar historical "
                f"incident(s) and ranked fixes based on verified past outcomes."
            )
        elif not memory_enabled:
            summary = (
                f"Analyzed {service} ({severity}) with Memory OFF. Recommendations are generated strictly "
                f"from current alert symptoms without historical incident recall."
            )
        else:
            summary = (
                f"Analyzed {service} ({severity}). No matching historical incidents were found, "
                f"so recommendations are based on general troubleshooting of current symptoms."
            )

        return {
            "service": service,
            "severity": severity,
            "symptoms": symptoms,
            "summary": summary,
            "recommendations": recs,
            "ai_provider": "deterministic_fallback",
            "ai_warning": ai_warning,
        }

    @staticmethod
    def _format_recalled_for_prompt(
        recalled: List[RecalledIncidentEvidence],
        failed_warnings: List[FailedFixWarning],
        memory_enabled: bool,
    ) -> str:
        if not memory_enabled:
            return "Historical Memory: DISABLED by user toggle. Do not reference past incidents."
        if not recalled:
            return "Historical Memory: No similar historical incidents found."
        lines = ["Recalled Historical Incidents:"]
        for item in recalled:
            lines.append(
                f"- {item.incident_id} ({item.service}, {item.severity}): "
                f"Root Cause={item.root_cause} | "
                f"Worked={item.successful_fixes} | Failed={item.failed_fixes} | "
                f"Lesson={item.lessons_learned}"
            )
        if failed_warnings:
            lines.append("Previously Failed Fixes to Warn Against:")
            for w in failed_warnings:
                lines.append(f"- {w.message} (Evidence: {', '.join(w.supporting_incidents)})")
        return "\n".join(lines)

    @staticmethod
    def _infer_service(lowered: str) -> str:
        mapping = [
            ("checkout", "checkout-api"),
            ("payment", "payment-gateway"),
            ("stripe", "payment-gateway"),
            ("redis", "redis-session-cache"),
            ("kubernetes", "kubernetes-worker"),
            ("pod", "kubernetes-worker"),
            ("crashloop", "kubernetes-worker"),
            ("api gateway", "api-gateway"),
            ("502", "api-gateway"),
            ("auth", "auth-service"),
            ("login", "auth-service"),
            ("analytics", "analytics-engine"),
            ("search", "search-indexer"),
            ("inventory", "inventory-db"),
            ("billing", "billing-worker"),
            ("notification", "notification-service"),
            ("edge", "edge-proxy"),
            ("network", "edge-proxy"),
            ("database", "postgres-db"),
        ]
        for key, svc in mapping:
            if key in lowered:
                return svc
        return "core-api"

    @staticmethod
    def _infer_severity(lowered: str) -> SeverityType:
        if any(k in lowered for k in ("500", "502", "outage", "exhausted", "down", "critical", "100%")):
            return "critical"
        if any(k in lowered for k in ("timeout", "oom", "crashloop", "98%", "94%", "high cpu")):
            return "high"
        if any(k in lowered for k in ("latency", "slow", "intermittent", "leak")):
            return "medium"
        return "low"

    @staticmethod
    def _infer_symptoms(alert_text: str) -> List[str]:
        parts = [p.strip() for p in re.split(r"[.;\n]+", alert_text) if p.strip()]
        return parts[:4] if parts else [alert_text[:120]]

    @staticmethod
    def _general_recommendations_for(service: str, alert_text: str) -> List[Tuple[str, List[str], str]]:
        lowered = alert_text.lower()
        if "connection pool" in lowered or "database" in lowered or "pool" in lowered:
            return [
                (
                    "Inspect active PostgreSQL connections and PgBouncer pool saturation",
                    [
                        "Query pg_stat_activity grouped by state (active vs idle in transaction).",
                        "Check PgBouncer SHOW POOLS for cl_waiting and maxwait spikes.",
                        "Identify long-running or unclosed transactions before modifying service pods.",
                    ],
                    "Read-only DB pool inspection isolates whether connections are leaked by app sessions or blocked by slow queries.",
                ),
                (
                    "Terminate leaked idle-in-transaction sessions and verify DB session lifecycle",
                    [
                        "Audit recent deployments for unclosed SQLAlchemy/ORM session contexts.",
                        "With engineer approval, terminate idle-in-transaction PIDs older than 30s.",
                        "Verify idle_in_transaction_session_timeout is enforced.",
                    ],
                    "Clearing leaked DB transactions restores pool capacity without causing a cold-start reconnect storm.",
                ),
                (
                    "Restart checkout-api service pods",
                    [
                        "Perform rolling restart of checkout-api deployment.",
                        "Monitor HTTP 500 error rate and pool wait duration.",
                    ],
                    "Generic first-line mitigation often attempted when historical context is absent.",
                ),
            ]
        if "redis" in lowered:
            return [
                (
                    "Inspect Redis CLIENT LIST and connection pool reuse metrics",
                    [
                        "Run INFO clients and CLIENT LIST on the Redis cluster.",
                        "Check application middleware for per-request client instantiation.",
                    ],
                    "Verifies whether maxclients exhaustion is caused by leaked client connections.",
                ),
                (
                    "Verify Sentinel failover state and DNS refresh TTL",
                    [
                        "Compare application resolved Redis IP against current Sentinel master.",
                    ],
                    "Prevents stale primary routing after cluster failovers.",
                ),
            ]
        if "oom" in lowered or "crashloop" in lowered or "memory" in lowered:
            return [
                (
                    "Capture pod memory profile and container exit reason (kubectl describe pod)",
                    [
                        "Inspect container exit code and Last State (e.g. OOMKilled 137).",
                        "Compare heap RSS trend against recent release or batch job load.",
                    ],
                    "Identifies whether memory pressure comes from an unbounded cache or undersized resource limits.",
                ),
                (
                    "Check bounded cache limits and recent workload spikes",
                    [
                        "Verify LRU/TTL bounds on in-memory caches and streaming batch buffers.",
                    ],
                    "Addresses root cause of steady memory growth instead of temporary restarts.",
                ),
            ]
        return [
            (
                f"Inspect recent deployments, logs, and resource telemetry for {service}",
                [
                    f"Check error logs and p95 latency metrics for {service} over the past 30 minutes.",
                    "Correlate alert onset with recent config, secret, or code rollouts.",
                ],
                "Establishes timeline and isolates whether the failure is code, config, or dependency driven.",
            ),
            (
                f"Verify downstream dependency health and circuit breaker states for {service}",
                [
                    "Check database, cache, and external API health endpoints.",
                    "Confirm timeout and retry budgets are bounded.",
                ],
                "Prevents cascading failures across upstream services.",
            ),
        ]
