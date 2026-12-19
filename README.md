# DejaFix — The Incident Response Agent That Never Repeats a Failed Fix

> **AI Agents That Learn Using Hindsight**

DejaFix is a full-stack AI incident response assistant that remembers previous production incidents, retrieves similar past outages via **Hindsight Cloud**, warns engineers before they repeat previously failed fixes, ranks actionable recommendations using **Groq (`openai/gpt-oss-120b`)**, and continuously improves from engineer feedback.

---

## 1. What Is DejaFix?

DevOps and SRE teams frequently face recurring production incidents. When an outage hits at 2:00 AM, stateless chatbots start from scratch and suggest generic steps—often the exact same pod restarts or configuration tweaks that already failed in earlier incidents.

DejaFix solves this in a 60-second closed loop:
1. **Recall**: Retrieves similar historical incidents from your team's Hindsight memory bank.
2. **Warn**: Surfaces prominent coral warnings when a troubleshooting action previously failed on similar incidents.
3. **Learn**: Records engineer feedback (`Worked` / `Failed`) and retains outcomes via `retain()` and `reflect()`.

---

## 2. Main Features

- **Premium Editorial SaaS Landing Page**: Explains the problem, Recall → Warn → Learn workflow, Memory ON vs OFF comparison, features, and use cases.
- **Interactive Live Demo Dashboard**:
  - Real-time incident overview metrics (Total, Active, Resolved, Failed fixes).
  - Conversational AI Incident Assistant powered by Groq (`openai/gpt-oss-120b`).
  - Evidence-backed coral Failed-Fix Warnings.
  - Hindsight Memory Panel displaying recalled incident IDs, relevance scores, root causes, working/failed fixes, lessons learned, and `reflect()` synthesis.
  - Live **Memory ON / OFF** switch to compare stateless vs. memory-backed triage.
  - **Worked / Failed** feedback buttons that update SQLite and retain outcomes into Hindsight.
  - **Run Demo Story** button demonstrating **Incident 1 → Incident 5 → Incident 20** progression.
- **Searchable Incident History**: Filter by incident ID, service, severity, status, and date order with full detail inspection.
- **Real Analytics & Insights**: Calculates success/failure rates, repeated root causes, repeated failed fixes, service distribution, and incidents over time directly from SQLite records.
- **Security & Guardrails**: Secret masking (`sanitizer.py`), human-approval flags on risky actions, strict CORS, and zero fabricated incident history.

---

## 3. Technology Stack

- **Frontend**: React 18, Vite, Tailwind CSS, React Router, Lucide React, Recharts
- **Backend**: Python, FastAPI, Pydantic, SQLAlchemy, SQLite, Uvicorn
- **AI**: Groq API (`openai/gpt-oss-120b`)
- **Long-Term Memory**: Hindsight Cloud by Vectorize (`hindsight-client`)

---

## 4. Folder Structure

```text
DejaFix/
  frontend/
    src/
      components/        # BrandLogo, Navbar, Footer, HeroIllustration, Badges, DemoStoryModal
      hooks/             # AppContext (Memory ON/OFF + system status)
      layouts/           # DashboardLayout (sidebar + header)
      pages/             # LandingPage, LiveDemoPage, IncidentHistoryPage, InsightsPage, SettingsPage
      services/          # API client (/api/*)
      App.jsx
      main.jsx
    package.json
    vite.config.js
  backend/
    app/
      api/routes.py      # FastAPI endpoints
      database/          # SQLAlchemy engine & session management
      models/            # Incident, FeedbackRecord, MemoryFallbackEntry ORM models
      schemas/           # Pydantic request/response schemas
      services/          # hindsight_service.py, groq_service.py, incident_service.py
      utils/             # sanitizer.py (secret masking)
      config.py          # Environment settings loader
      main.py            # FastAPI entrypoint + startup seed check
    seed/
      seed_incidents.py  # Idempotent 20-incident synthetic demonstration dataset
    tests/
      test_api.py        # Pytest integration suite
    requirements.txt
  docs/
    architecture.md
    hindsight-integration.md
    testing.md
  .env.example
  .gitignore
  README.md
```

---

## 5. Prerequisites

- **Python** 3.11+ (tested on Python 3.14)
- **Node.js** 18+ and **npm** (tested on Node v24 / npm 11)
- Optional for live cloud AI & memory:
  - A **Groq API Key**
  - A **Hindsight Cloud API Key**

---

## 6. Install Frontend Dependencies

```powershell
cd DejaFix/frontend
npm install
```

---

## 7. Install Backend Dependencies

```powershell
cd DejaFix/backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

---

## 8. Create a Hindsight Cloud Account

1. Visit **https://hindsight.vectorize.io/** and sign up for a Hindsight Cloud account.
2. Create or select your workspace/organization in the Hindsight dashboard.

---

## 9. Obtain Hindsight Credentials

1. Open your Hindsight Cloud dashboard → **API Keys**.
2. Generate a new API key (typically prefixed with `hsk_` or `hs_`).
3. Keep the base URL as `https://api.hindsight.vectorize.io` (or your instance URL shown in the dashboard).

---

## 10. Obtain a Groq API Key

1. Visit **https://console.groq.com/keys** and sign in.
2. Click **Create API Key**, name it `dejafix-local`, and copy the `gsk_...` key.

---

## 11. Configure `.env`

From the `DejaFix/` directory, copy `.env.example` to `.env`:

```powershell
Copy-Item .env.example .env
```

Edit `.env` and fill in your credentials (never commit `.env` to Git):

```env
GROQ_API_KEY=gsk_your_actual_groq_key
GROQ_MODEL=openai/gpt-oss-120b

HINDSIGHT_API_KEY=hsk_your_actual_hindsight_key
HINDSIGHT_BASE_URL=https://api.hindsight.vectorize.io
```

### Which Features Require Real API Credentials?

- **Works out-of-the-box without API keys**: Full UI, SQLite incident database, 20 synthetic seed incidents, search/filters, Insights charts, Memory ON/OFF toggle, Incident 1 → 5 → 20 Demo Story, feedback persistence, and clearly labelled local development fallback (`local_fallback` + deterministic triage).
- **Requires `GROQ_API_KEY`**: Live LLM alert reasoning and structured recommendation synthesis using `openai/gpt-oss-120b`.
- **Requires `HINDSIGHT_API_KEY`**: Live Hindsight Cloud semantic/entity/temporal `retain()`, `recall()`, and `reflect()` persistence in your cloud team bank.

---

## 12. Seed the 20 Synthetic Incidents

The backend automatically seeds 20 clearly labelled synthetic incidents if the database is empty on first startup. You can also run the idempotent seed script manually:

```powershell
cd DejaFix/backend
.\.venv\Scripts\python.exe -m seed.seed_incidents
```

---

## 13. Start the Backend Server

```powershell
cd DejaFix/backend
.\.venv\Scripts\uvicorn.exe app.main:app --host 127.0.0.1 --port 8000 --reload
```

Backend API will be available at `http://127.0.0.1:8000` (Swagger docs at `http://127.0.0.1:8000/docs`).

---

## 14. Start the Frontend Development Server

In a second terminal:

```powershell
cd DejaFix/frontend
npm run dev
```

Open **http://localhost:5173** in your browser.

---

## 15. Run the 60-Second Demo

1. Open `http://localhost:5173` and click **Try Live Demo**.
2. Click **Run Demo Story (INC 1 → 5 → 20)** to watch how Incident 1 starts blind, Incident 5 recalls `INC-001`, and Incident 20 triggers a prominent coral warning against restarting checkout pods.
3. Click **Analyze Incident** with the pre-filled alert:
   `"Checkout API returning HTTP 500 errors. Database connection pool exhausted."`
4. Inspect the coral Failed-Fix Warning and Hindsight Memory Panel.
5. Toggle **Memory: OFF** in the top header and click **Analyze Incident** again to see generic stateless output without warnings.
6. Toggle **Memory: ON**, type a note, and click **Worked** or **Failed** on a recommendation to teach DejaFix in real time.

---

## 16. How Hindsight `retain()`, `recall()`, and `reflect()` Work in DejaFix

- **`retain()`**: Whenever an incident is created or engineer feedback (`Worked`/`Failed`) is submitted, secrets are masked and the structured incident narrative is stored into the team's Hindsight bank (`dejafix-core-infra-sre`).
- **`recall()`**: When a new alert arrives with Memory ON, DejaFix queries Hindsight's multi-strategy TEMPR engine to retrieve matching past incidents and maps them back to SQLite records.
- **`reflect()`**: Synthesizes cross-incident patterns (e.g., repeated failures of a specific remediation) into concise operational guidance.

---

## 17. Troubleshooting Common Errors

- **Frontend shows `Backend Disconnected`**: Ensure Uvicorn is running on `127.0.0.1:8000`.
- **Groq or Hindsight shows `Fallback Mode` / `Local Dev Fallback`**: Verify `.env` is in `DejaFix/.env` (or `DejaFix/backend/.env`) and contains valid non-placeholder API keys, then restart Uvicorn.
- **Port already in use**: Change `BACKEND_PORT` or run Vite with `npm run dev -- --port 5174` (update `CORS_ORIGINS` in `.env` accordingly).
- **Reset synthetic data**: Use **Settings → Reset Synthetic Records to Baseline** or `POST /api/seed?reset=true`.

---

## 18. Deployment Instructions

1. **Database**: Set `DATABASE_URL` in `.env` to a managed PostgreSQL connection string (`postgresql+psycopg://user:pass@host:5432/dejafix`).
2. **Backend**: Deploy `backend/app/main.py` using Uvicorn/Gunicorn behind HTTPS with `GROQ_API_KEY`, `HINDSIGHT_API_KEY`, and production `CORS_ORIGINS` configured as secret environment variables.
3. **Frontend**: Run `npm run build` in `frontend/`, set `VITE_API_BASE_URL` to your deployed API URL, and host `frontend/dist/` on Vercel, Netlify, or Cloudflare Pages.
