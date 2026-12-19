"""FastAPI API routes for DejaFix."""

from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.config import get_settings
from app.database.connection import get_db
from app.models.incident import Incident
from app.schemas.incident import (
    AnalyzeAlertRequest,
    AnalyzeAlertResponse,
    FeedbackRequest,
    FeedbackResponse,
    IncidentCreate,
    IncidentOut,
    IncidentOverviewStats,
    InsightsResponse,
    SystemStatusResponse,
)
from app.services.hindsight_service import slugify_bank_id
from app.services.incident_service import IncidentService
from seed.seed_incidents import seed_database

router = APIRouter(prefix="/api")
service = IncidentService()


@router.get("/health")
def health_check():
    return {"status": "ok", "service": "DejaFix API"}


@router.get("/status", response_model=SystemStatusResponse)
def get_system_status(db: Session = Depends(get_db)):
    settings = get_settings()
    db_ok = True
    total = 0
    try:
        db.execute(text("SELECT 1"))
        total = db.query(Incident).count()
    except Exception:
        db_ok = False

    hindsight_ok = False
    if settings.has_hindsight_key:
        hindsight_ok, _ = service.memory.check_health(settings.team_name)

    return SystemStatusResponse(
        app_name=settings.app_name,
        team_name=settings.team_name,
        memory_bank_id=slugify_bank_id(settings.team_name, settings.memory_bank_id),
        groq_configured=settings.has_groq_key,
        groq_model=settings.groq_model,
        hindsight_configured=settings.has_hindsight_key,
        hindsight_base_url=settings.hindsight_base_url,
        hindsight_reachable=hindsight_ok,
        local_fallback_enabled=settings.enable_local_memory_fallback,
        database_connected=db_ok,
        total_incidents=total,
    )


@router.get("/incidents/overview", response_model=IncidentOverviewStats)
def get_incidents_overview(db: Session = Depends(get_db)):
    return service.get_overview_stats(db)


@router.get("/incidents", response_model=List[IncidentOut])
def list_incidents(
    search: Optional[str] = Query(default=None),
    svc: Optional[str] = Query(default=None, alias="service"),
    severity: Optional[str] = Query(default=None),
    inc_status: Optional[str] = Query(default=None, alias="status"),
    sort: str = Query(default="newest"),
    db: Session = Depends(get_db),
):
    return service.list_incidents(
        db,
        search=search,
        service=svc,
        severity=severity,
        status=inc_status,
        sort=sort,
    )


@router.get("/incidents/{incident_id}", response_model=IncidentOut)
def get_incident(incident_id: str, db: Session = Depends(get_db)):
    inc = service.get_incident_by_id(db, incident_id)
    if not inc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Incident {incident_id} not found")
    return inc


@router.post("/incidents", response_model=IncidentOut, status_code=status.HTTP_201_CREATED)
def create_incident(payload: IncidentCreate, db: Session = Depends(get_db)):
    return service.create_incident(db, payload)


@router.post("/assistant/analyze", response_model=AnalyzeAlertResponse)
def analyze_alert(payload: AnalyzeAlertRequest, db: Session = Depends(get_db)):
    return service.analyze_alert(db, payload)


@router.post("/feedback", response_model=FeedbackResponse)
def submit_feedback(payload: FeedbackRequest, db: Session = Depends(get_db)):
    try:
        return service.submit_feedback(db, payload)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc


@router.get("/insights", response_model=InsightsResponse)
def get_insights(db: Session = Depends(get_db)):
    return service.compute_insights(db)


@router.post("/seed")
def trigger_seed(reset: bool = Query(default=False), db: Session = Depends(get_db)):
    result = seed_database(db, reset_synthetic=reset)
    return {"status": "ok", "synthetic_data": True, **result}


@router.get("/demo-story")
def run_demo_story(db: Session = Depends(get_db)):
    """Execute the 3-stage Incident 1 -> Incident 5 -> Incident 20 progression against stored data."""
    alert = "Checkout API returning HTTP 500 errors. Database connection pool exhausted."

    step_1 = service.analyze_alert(
        db,
        AnalyzeAlertRequest(
            alert_text=alert,
            memory_enabled=True,
            create_incident=False,
            service_hint="checkout-api",
            severity_hint="critical",
            max_history_incident_num=1,
        ),
    )
    step_5 = service.analyze_alert(
        db,
        AnalyzeAlertRequest(
            alert_text=alert,
            memory_enabled=True,
            create_incident=False,
            service_hint="checkout-api",
            severity_hint="critical",
            max_history_incident_num=5,
        ),
    )
    step_20 = service.analyze_alert(
        db,
        AnalyzeAlertRequest(
            alert_text=alert,
            memory_enabled=True,
            create_incident=False,
            service_hint="checkout-api",
            severity_hint="critical",
            max_history_incident_num=20,
        ),
    )

    return {
        "synthetic_notice": "All 20 baseline records in this demonstration are clearly labelled synthetic demonstration data.",
        "stages": [
            {
                "stage": 1,
                "label": "Incident 1 (Cold Start — No Prior Memory)",
                "narrative": "First time checkout-api sees connection pool exhaustion. Without prior memory, generic troubleshooting is suggested and pod restart fails.",
                "analysis": step_1,
            },
            {
                "stage": 5,
                "label": "Incident 5 (Early Recall — INC-001 Remembered)",
                "narrative": "DejaFix recalls INC-001, flags that restarting checkout-api pods failed once before, and surfaces the prior idle-transaction fix.",
                "analysis": step_5,
            },
            {
                "stage": 20,
                "label": "Incident 20 (Mature Memory — Repeated Failure Blocked)",
                "narrative": "With INC-001 and INC-005 retained, DejaFix issues a prominent coral warning that restarting checkout-api failed twice and ranks PgBouncer/DB pool inspection #1.",
                "analysis": step_20,
            },
        ],
    }
