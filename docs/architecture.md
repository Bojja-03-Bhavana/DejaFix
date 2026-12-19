# DejaFix Architecture Overview

DejaFix is a full-stack AI incident response system designed around a closed-loop memory architecture: **Recall → Warn → Recommend → Feedback → Retain → Reflect**.

## 1. System Components

```
+-------------------------------------------------------------+
|                   React + Vite Frontend                     |
|  Landing Page | Live Demo Dashboard | History | Insights    |
|  (Tailwind CSS, Recharts, Lucide Icons, React Router)       |
+------------------------------+------------------------------+
                               | HTTP JSON (/api/*)
                               v
+-------------------------------------------------------------+
|                   FastAPI Backend (Python)                  |
|  routes.py -> IncidentService -> GroqAIService              |
|                               -> HindsightMemoryService     |
|                               -> Secret Sanitizer           |
+--------------+------------------------------+---------------+
               |                              |
               v                              v
+-----------------------------+  +----------------------------+
|   SQLite (SQLAlchemy ORM)   |  |  Hindsight Cloud (Vectorize)|
|   - incidents               |  |  - One memory bank / team  |
|   - feedback_records        |  |  - retain() / recall()     |
|   - memory_fallback_entries |  |  - reflect()               |
+-----------------------------+  +----------------------------+
```

## 2. Backend Layers (`backend/app/`)

- `config.py`: Pydantic Settings loader reading `.env` securely. API keys never leave the backend.
- `utils/sanitizer.py`: Regex-based secret masking for Bearer tokens, Groq/Hindsight/OpenAI/GitHub/AWS keys, and DB connection passwords before persistence or Hindsight `retain()`.
- `database/connection.py` & `models/incident.py`: SQLAlchemy 2.x abstraction defaulting to SQLite (`dejafix.db`) and easily portable to PostgreSQL by updating `DATABASE_URL`.
- `services/hindsight_service.py`: Official `hindsight-client` wrapper implementing `retain()`, `recall()`, and `reflect()` with bounded retries and transparent local fallback when credentials are missing or the cloud service is unreachable.
- `services/groq_service.py`: Groq SDK wrapper targeting `openai/gpt-oss-120b` with strict JSON Schema structured outputs, bounded retry, plain-text fallback, and grounded deterministic fallback. Also enforces human-approval flags on risky production actions.
- `services/incident_service.py`: Orchestrates alert triage, evidence-verified failed-fix warning aggregation, feedback recording, real SQLite insights computation, and the 3-stage `Incident 1 → 5 → 20` demo story.

## 3. Security & Guardrails

- **No invented history**: Failed-fix warnings and `historical_evidence` tags are strictly validated against actually recalled incident IDs.
- **No silent fake cloud**: Local fallback memory is explicitly labelled `local_fallback` and never disguised as Hindsight Cloud.
- **Human-in-the-loop**: Risky actions (restarts, scaling, DB session termination, rollbacks, cache flushes) are flagged `requires_human_approval: true`.
- **Restricted CORS**: Configured explicitly via `CORS_ORIGINS`.
