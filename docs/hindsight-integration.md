# Hindsight Cloud Integration Guide

DejaFix uses **Hindsight** by Vectorize (`https://hindsight.vectorize.io/`) via the official `hindsight-client` Python SDK (`hindsight_client.Hindsight`) as its long-term team memory layer.

## 1. Memory Bank Strategy

- **One Memory Bank per Team**: `slugify_bank_id(team_name)` maps each team (default: `Core Infrastructure SRE`) to a dedicated bank ID (`dejafix-core-infra-sre`).
- `ensure_team_bank()` initializes the bank via `client.create_bank(bank_id=..., name=..., mission=...)`.

## 2. Core Operations Implemented

### `retain()` — Saving Incident Knowledge & Feedback
Called in `HindsightMemoryService.retain_incident()`:
1. Masks API keys, tokens, and connection passwords using `mask_dict()` / `mask_secrets()`.
2. Formats incident ID, service, severity, status, alert, symptoms, root cause, attempted/successful/failed actions, resolution, lessons learned, and timestamp.
3. Calls `client.retain(bank_id=..., content=..., timestamp=..., context=..., document_id=incident.incident_id, metadata=..., tags=...)` with bounded retries.
4. Only marks `memory_synced=True` and `memory_provider="hindsight_cloud"` if `RetainResponse.success` is `True`.

### `recall()` — Retrieving Relevant Past Incidents
Called in `HindsightMemoryService.recall_similar_incidents()` whenever `memory_enabled=True`:
1. Calls `client.recall(bank_id=..., query=sanitized_query, max_tokens=2048, budget="mid")`.
2. Maps returned `RecallResult` items back to stored SQLite `Incident` records via `document_id` / `metadata["incident_id"]` / incident ID pattern matching.
3. Exposes `why_recalled`, `relevance_score`, prior root causes, successful fixes, failed fixes, and lessons learned.

### `reflect()` — Synthesizing Lessons Learned
Called in `HindsightMemoryService.reflect_on_incidents()`:
1. Calls `client.reflect(bank_id=..., query=..., budget="low")` to synthesize cross-incident patterns (such as repeatedly failing restarts) into actionable guidance.

## 3. Transparent Fallback Policy

- When `HINDSIGHT_API_KEY` is unconfigured or Hindsight Cloud is unreachable, DejaFix never pretends local storage is Hindsight Cloud.
- If `ENABLE_LOCAL_MEMORY_FALLBACK=true`, DejaFix uses `memory_fallback_entries` + SQLite keyword/service scoring and clearly displays `Local Dev Fallback` in both API responses and UI badges.
- If `ENABLE_LOCAL_MEMORY_FALLBACK=false`, DejaFix clearly reports `Memory Unavailable`.
