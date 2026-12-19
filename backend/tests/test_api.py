"""Comprehensive automated tests for DejaFix backend API, memory workflow, and sanitizer."""

import os
import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

# Ensure backend/ is importable
BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.database.connection import Base, get_db  # noqa: E402
from app.main import create_app  # noqa: E402
from app.utils.sanitizer import mask_secrets  # noqa: E402
from seed.seed_incidents import seed_database  # noqa: E402


@pytest.fixture()
def client(tmp_path):
    """Create an isolated SQLite database and TestClient per test session."""
    db_file = tmp_path / "test_dejafix.db"
    engine = create_engine(f"sqlite:///{db_file.as_posix()}", connect_args={"check_same_thread": False})
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine, future=True)
    Base.metadata.create_all(bind=engine)

    with TestingSessionLocal() as db:
        seed_database(db)

    app = create_app()

    def override_get_db():
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as tc:
        yield tc


def test_secret_masking():
    raw = (
        "Alert with Authorization: Bearer abc.def.ghi and "
        "GROQ_API_KEY=gsk_1234567890abcdef and "
        "postgres://admin:SuperSecretPass@db.internal:5432/prod and hsk_mySecretKey12345"
    )
    masked = mask_secrets(raw)
    assert "abc.def.ghi" not in masked
    assert "gsk_1234567890abcdef" not in masked
    assert "SuperSecretPass" not in masked
    assert "hsk_mySecretKey12345" not in masked
    assert "[REDACTED" in masked


def test_idempotent_seeding_and_overview(client):
    res1 = client.get("/api/incidents/overview")
    assert res1.status_code == 200
    data1 = res1.json()
    assert data1["total_incidents"] == 20
    assert data1["synthetic_count"] == 20

    # Running seed again should skip all 20 without duplicating
    seed_res = client.post("/api/seed?reset=false")
    assert seed_res.status_code == 200
    assert seed_res.json()["inserted"] == 0
    assert seed_res.json()["skipped"] == 20

    res2 = client.get("/api/incidents/overview")
    assert res2.json()["total_incidents"] == 20


def test_incident_history_filters(client):
    res = client.get("/api/incidents", params={"search": "INC-001"})
    assert res.status_code == 200
    items = res.json()
    assert len(items) == 1
    assert items[0]["incident_id"] == "INC-001"
    assert items[0]["is_synthetic"] is True

    crit = client.get("/api/incidents", params={"severity": "critical", "service": "checkout-api"})
    assert crit.status_code == 200
    crit_ids = {i["incident_id"] for i in crit.json()}
    assert {"INC-001", "INC-005", "INC-020"}.issubset(crit_ids)


def test_memory_on_vs_off_and_warnings(client):
    alert = "Checkout API returning HTTP 500 errors. Database connection pool exhausted."

    # Memory ON should recall prior checkout-api incidents and warn about pod restarts
    on_res = client.post(
        "/api/assistant/analyze",
        json={"alert_text": alert, "memory_enabled": True, "create_incident": False},
    )
    assert on_res.status_code == 200
    on_data = on_res.json()
    assert on_data["memory_enabled"] is True
    recalled_ids = {r["incident_id"] for r in on_data["recalled_incidents"]}
    assert "INC-001" in recalled_ids
    assert "INC-005" in recalled_ids
    assert len(on_data["failed_fix_warnings"]) >= 1
    assert any("Restart checkout-api service pods" in w["fix_name"] for w in on_data["failed_fix_warnings"])

    # Memory OFF must NOT recall historical incidents or show historical warnings
    off_res = client.post(
        "/api/assistant/analyze",
        json={"alert_text": alert, "memory_enabled": False, "create_incident": False},
    )
    assert off_res.status_code == 200
    off_data = off_res.json()
    assert off_data["memory_enabled"] is False
    assert off_data["memory_provider"] == "disabled"
    assert off_data["recalled_incidents"] == []
    assert off_data["failed_fix_warnings"] == []


def test_no_similar_historical_incident_honest_message(client):
    novel_alert = "Quantum photon telemetry bus checksum drift on satellite ground relay X99."
    res = client.post(
        "/api/assistant/analyze",
        json={"alert_text": novel_alert, "memory_enabled": True, "create_incident": False},
    )
    assert res.status_code == 200
    data = res.json()
    assert data["recalled_incidents"] == []
    assert (
        data["no_similar_history_message"]
        == "No similar historical incident found. This recommendation is based on current symptoms, not previous incident memory."
    )


def test_feedback_learning_updates_future_recommendations(client):
    # Create a new incident from an alert
    alert = "CoreDNS UDP packet drops on kube-system coredns pods causing external DNS timeouts."
    analyze_res = client.post(
        "/api/assistant/analyze",
        json={"alert_text": alert, "memory_enabled": True, "create_incident": True, "service_hint": "coredns-proxy"},
    )
    assert analyze_res.status_code == 200
    new_iid = analyze_res.json()["incident_id"]
    assert new_iid == "INC-021"

    # Submit FAILED feedback for a fix
    fb_fail = client.post(
        "/api/feedback",
        json={
            "incident_id": new_iid,
            "fix_title": "Flush CoreDNS node cache",
            "outcome": "failed",
            "engineer_notes": "Packet drops continued after cache flush.",
        },
    )
    assert fb_fail.status_code == 200
    assert fb_fail.json()["memory_retained"] is True
    assert "Flush CoreDNS node cache" in fb_fail.json()["incident"]["failed_fixes"]

    # Subsequent similar alert should recall INC-021 and warn against Flushing CoreDNS node cache!
    follow_up = client.post(
        "/api/assistant/analyze",
        json={"alert_text": alert, "memory_enabled": True, "create_incident": False, "service_hint": "coredns-proxy"},
    )
    assert follow_up.status_code == 200
    follow_data = follow_up.json()
    recalled_ids = {r["incident_id"] for r in follow_data["recalled_incidents"]}
    assert new_iid in recalled_ids
    assert any("Flush CoreDNS node cache" in w["fix_name"] for w in follow_data["failed_fix_warnings"])


def test_demo_story_progression(client):
    res = client.get("/api/demo-story")
    assert res.status_code == 200
    stages = res.json()["stages"]
    assert len(stages) == 3

    s1, s5, s20 = stages
    assert s1["analysis"]["recalled_incidents"] == []
    assert s1["analysis"]["failed_fix_warnings"] == []

    s5_ids = {r["incident_id"] for r in s5["analysis"]["recalled_incidents"]}
    assert "INC-001" in s5_ids
    assert s5["analysis"]["failed_fix_warnings"][0]["failure_count"] == 1

    s20_ids = {r["incident_id"] for r in s20["analysis"]["recalled_incidents"]}
    assert {"INC-001", "INC-005"}.issubset(s20_ids)
    assert s20["analysis"]["failed_fix_warnings"][0]["failure_count"] >= 2


def test_insights_real_calculations(client):
    res = client.get("/api/insights")
    assert res.status_code == 200
    data = res.json()
    assert data["total_incidents"] == 20
    assert data["total_failed_fixes"] > 0
    assert data["total_successful_fixes"] > 0
    assert len(data["service_distribution"]) >= 10
    assert len(data["frequently_repeated_failed_fixes"]) >= 1
