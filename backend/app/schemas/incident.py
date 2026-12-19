"""Pydantic schemas for API requests, responses, AI recommendations, and memory payloads."""

from datetime import datetime
from typing import List, Literal, Optional

from pydantic import BaseModel, Field


SeverityType = Literal["critical", "high", "medium", "low"]
StatusType = Literal["active", "investigating", "resolved"]


class IncidentBase(BaseModel):
    service: str = Field(..., min_length=1, max_length=128)
    severity: SeverityType = "high"
    status: StatusType = "active"
    alert_text: str = Field(..., min_length=3, max_length=4000)
    symptoms: List[str] = Field(default_factory=list)
    root_cause: str = ""
    troubleshooting_attempts: List[str] = Field(default_factory=list)
    successful_fixes: List[str] = Field(default_factory=list)
    failed_fixes: List[str] = Field(default_factory=list)
    resolution: str = ""
    lessons_learned: str = ""
    is_synthetic: bool = False


class IncidentCreate(IncidentBase):
    incident_id: Optional[str] = None
    team_name: Optional[str] = None


class IncidentOut(IncidentBase):
    id: int
    incident_id: str
    team_name: str
    memory_synced: bool
    memory_provider: str
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class IncidentOverviewStats(BaseModel):
    total_incidents: int
    active_incidents: int
    resolved_incidents: int
    failed_fixes: int
    synthetic_count: int


class RecalledIncidentEvidence(BaseModel):
    incident_id: str
    service: str
    severity: str
    root_cause: str
    successful_fixes: List[str] = Field(default_factory=list)
    failed_fixes: List[str] = Field(default_factory=list)
    lessons_learned: str = ""
    relevance_score: Optional[float] = None
    why_recalled: str
    source: str  # "hindsight_cloud" | "local_fallback"
    is_synthetic: bool = False


class RankedRecommendation(BaseModel):
    rank: int
    title: str
    action_steps: List[str] = Field(default_factory=list)
    rationale: str
    evidence_type: Literal["historical_evidence", "general_suggestion"]
    supporting_incidents: List[str] = Field(default_factory=list)
    requires_human_approval: bool = False
    risk_note: Optional[str] = None


class FailedFixWarning(BaseModel):
    fix_name: str
    message: str
    supporting_incidents: List[str] = Field(default_factory=list)
    failure_count: int


class AnalyzeAlertRequest(BaseModel):
    alert_text: str = Field(..., min_length=3, max_length=4000)
    memory_enabled: bool = True
    team_name: Optional[str] = None
    create_incident: bool = True
    service_hint: Optional[str] = None
    severity_hint: Optional[SeverityType] = None
    max_history_incident_num: Optional[int] = None  # Used by Demo Story progression (1, 5, 20)


class AnalyzeAlertResponse(BaseModel):
    incident_id: str
    service: str
    severity: SeverityType
    symptoms: List[str]
    summary: str
    memory_enabled: bool
    memory_provider: str  # "hindsight_cloud" | "local_fallback" | "disabled" | "unavailable"
    memory_status_message: str
    ai_provider: str  # "groq" | "deterministic_fallback"
    ai_warning: Optional[str] = None
    recalled_incidents: List[RecalledIncidentEvidence] = Field(default_factory=list)
    failed_fix_warnings: List[FailedFixWarning] = Field(default_factory=list)
    recommendations: List[RankedRecommendation] = Field(default_factory=list)
    reflection_summary: str = ""
    no_similar_history_message: Optional[str] = None


class FeedbackRequest(BaseModel):
    incident_id: str = Field(..., min_length=1, max_length=32)
    fix_title: str = Field(..., min_length=2, max_length=256)
    outcome: Literal["worked", "failed"]
    engineer_notes: str = Field(default="", max_length=2000)
    root_cause: Optional[str] = None
    lessons_learned: Optional[str] = None
    approve_risky_action: bool = False


class FeedbackResponse(BaseModel):
    status: str
    incident: IncidentOut
    memory_retained: bool
    memory_provider: str
    memory_message: str
    reflection_updated: Optional[str] = None


class InsightsResponse(BaseModel):
    total_incidents: int
    active_incidents: int
    resolved_incidents: int
    total_successful_fixes: int
    total_failed_fixes: int
    fix_success_rate: float
    fix_failure_rate: float
    most_repeated_root_causes: List[dict]
    frequently_repeated_failed_fixes: List[dict]
    incidents_over_time: List[dict]
    service_distribution: List[dict]
    lessons_learned: List[dict]
    synthetic_data_notice: str


class SystemStatusResponse(BaseModel):
    app_name: str
    team_name: str
    memory_bank_id: str
    groq_configured: bool
    groq_model: str
    hindsight_configured: bool
    hindsight_base_url: str
    hindsight_reachable: bool
    local_fallback_enabled: bool
    database_connected: bool
    total_incidents: int
