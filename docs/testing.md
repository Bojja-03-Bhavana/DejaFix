# DejaFix Testing Guide

## 1. Automated Backend Tests (Pytest)

Run from the `DejaFix/` root directory:

```powershell
& "backend/.venv/Scripts/python.exe" -m pytest backend/tests -v
```

Test coverage (`backend/tests/test_api.py`):
- `test_secret_masking`: Verifies Bearer tokens, Groq/Hindsight keys, and PostgreSQL credentials are masked before storage.
- `test_idempotent_seeding_and_overview`: Verifies 20 synthetic incidents seed cleanly and repeat seed calls do not duplicate rows.
- `test_incident_history_filters`: Verifies search, severity, and service filters on `/api/incidents`.
- `test_memory_on_vs_off_and_warnings`: Verifies Memory ON recalls `INC-001` & `INC-005` and emits failed-fix warnings, while Memory OFF skips recall and warnings.
- `test_no_similar_historical_incident_honest_message`: Verifies novel alerts return the exact honest no-history message.
- `test_feedback_learning_updates_future_recommendations`: Verifies clicking Failed retains the outcome and triggers warnings on subsequent similar alerts.
- `test_demo_story_progression`: Verifies `GET /api/demo-story` across Stage 1, Stage 5, and Stage 20.
- `test_insights_real_calculations`: Verifies analytics calculations match stored SQLite records.

## 2. Frontend Production Build Verification

```powershell
npm --prefix frontend run build
```

## 3. Manual End-to-End 60-Second Verification

1. Start backend (`uvicorn app.main:app --reload`) and frontend (`npm run dev`).
2. Open `http://localhost:5173`.
3. Click **Try Live Demo**.
4. Click **Run Demo Story (INC 1 → 5 → 20)** and inspect the 3-stage progression.
5. Analyze `"Checkout API returning HTTP 500 errors. Database connection pool exhausted."` with **Memory ON** — verify coral warning appears.
6. Toggle **Memory OFF** and re-analyze — verify memory disabled banner appears and no warnings/recalled incidents are shown.
7. Toggle **Memory ON**, click **Failed** on a recommendation, and re-analyze to confirm feedback persists.
8. Inspect **Incident History** filters and **Insights** charts.
