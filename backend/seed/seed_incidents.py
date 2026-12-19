"""Idempotent seed script for 20 realistic synthetic demonstration incidents.

All records are explicitly flagged with `is_synthetic=True` so the UI and analytics
clearly label them as synthetic demonstration data.
"""

from datetime import datetime, timedelta, timezone
from typing import Dict, List

from sqlalchemy.orm import Session

from app.config import get_settings
from app.database.connection import SessionLocal, init_db
from app.models.incident import Incident, MemoryFallbackEntry


BASE_TIME = datetime(2026, 11, 18, 9, 0, 0, tzinfo=timezone.utc)


def build_synthetic_incidents() -> List[Dict]:
    """Return 20 realistic synthetic incidents covering all core SRE failure domains."""
    return [
        {
            "incident_id": "INC-001",
            "service": "checkout-api",
            "severity": "critical",
            "status": "resolved",
            "alert_text": "Checkout API returning HTTP 500 errors. Database connection pool exhausted.",
            "symptoms": [
                "HTTP 500 spike on POST /api/v1/checkout",
                "Timeout waiting for connection from Hikari/SQLAlchemy pool",
                "PostgreSQL active connections at 100/100 limit",
            ],
            "root_cause": "Database connection pool exhaustion caused by unclosed idle-in-transaction sessions",
            "troubleshooting_attempts": [
                "Restart checkout-api service pods",
                "Inspect PostgreSQL pg_stat_activity for idle-in-transaction queries",
                "Terminate stuck idle transactions and tune pool timeout",
            ],
            "successful_fixes": [
                "Terminate stuck idle-in-transaction sessions and configure idle_in_transaction_session_timeout",
            ],
            "failed_fixes": [
                "Restart checkout-api service pods",
            ],
            "resolution": "Terminated blocking idle-in-transaction PostgreSQL sessions and enforced 30s idle transaction timeout.",
            "lessons_learned": "[Synthetic Demo Data] Restarting checkout-api pods only resets client connections temporarily while leaked DB transactions remain open; inspect pg_stat_activity first.",
            "days_ago": 28,
        },
        {
            "incident_id": "INC-002",
            "service": "kubernetes-worker",
            "severity": "high",
            "status": "resolved",
            "alert_text": "Kubernetes pod CrashLoopBackOff on order-fulfillment-worker after OOMKilled exit code 137.",
            "symptoms": [
                "Pod restarts > 12 in 15 minutes",
                "Exit code 137 (OOMKilled)",
                "Memory usage hits 1Gi limit during batch PDF invoice export",
            ],
            "root_cause": "Memory limit too low for concurrent PDF batch rendering in Kubernetes pod",
            "troubleshooting_attempts": [
                "Delete pod to force fresh scheduling",
                "Stream PDF chunks instead of loading full buffer and raise memory limit to 2Gi",
            ],
            "successful_fixes": [
                "Refactor batch PDF export to stream chunks and raise pod memory limit to 2Gi",
            ],
            "failed_fixes": [
                "Delete pod to force fresh scheduling",
            ],
            "resolution": "Deployed streaming PDF exporter and updated Kubernetes deployment memory limit from 1Gi to 2Gi.",
            "lessons_learned": "[Synthetic Demo Data] Deleting CrashLoopBackOff pods with OOMKilled (137) does not resolve memory spikes; inspect container memory profiles and batch sizes.",
            "days_ago": 26,
        },
        {
            "incident_id": "INC-003",
            "service": "redis-session-cache",
            "severity": "high",
            "status": "resolved",
            "alert_text": "Redis connection failures: ECONNREFUSED and maxclients reached on session cache cluster.",
            "symptoms": [
                "User login latency > 4.5s",
                "ERR max number of clients reached",
                "Fallback to DB session lookup causing load spike",
            ],
            "root_cause": "Redis client connection leak in auth-middleware after retry storm",
            "troubleshooting_attempts": [
                "Flush Redis cache keys",
                "Enable connection pooling reuse and prune idle Redis clients",
            ],
            "successful_fixes": [
                "Enable singleton Redis connection pool reuse and set tcp-keepalive=60",
            ],
            "failed_fixes": [
                "Flush Redis cache keys",
            ],
            "resolution": "Rolled out singleton connection pool in auth-middleware and set idle client timeout in Redis.",
            "lessons_learned": "[Synthetic Demo Data] Flushing Redis keys destroys warm cache without reducing open TCP client count; fix client pool reuse and client timeout.",
            "days_ago": 25,
        },
        {
            "incident_id": "INC-004",
            "service": "payment-gateway",
            "severity": "critical",
            "status": "resolved",
            "alert_text": "Payment gateway timeouts: upstream Stripe/Acquirer webhook latency exceeding 15s.",
            "symptoms": [
                "504 Gateway Timeout on /payments/authorize",
                "Checkout retry queue growing rapidly",
                "Circuit breaker not tripping on slow upstream responses",
            ],
            "root_cause": "Missing strict upstream HTTP read timeout and circuit breaker on payment gateway client",
            "troubleshooting_attempts": [
                "Increase API gateway request timeout from 15s to 60s",
                "Configure 5s upstream timeout, idempotency keys, and circuit breaker fallback",
            ],
            "successful_fixes": [
                "Configure 5s upstream timeout with idempotency keys and circuit breaker",
            ],
            "failed_fixes": [
                "Increase API gateway request timeout from 15s to 60s",
            ],
            "resolution": "Applied 5s timeout + circuit breaker on payment client so worker threads stop piling up.",
            "lessons_learned": "[Synthetic Demo Data] Raising upstream timeouts worsens thread exhaustion during payment provider slowdowns; fail fast with circuit breakers.",
            "days_ago": 23,
        },
        {
            "incident_id": "INC-005",
            "service": "checkout-api",
            "severity": "critical",
            "status": "resolved",
            "alert_text": "Checkout API returning HTTP 500 errors and pool wait timeouts under flash-sale traffic.",
            "symptoms": [
                "HTTP 500 on /api/v1/checkout",
                "QueuePool limit of size 20 overflow 10 reached",
                "Elevated PostgreSQL connection wait time",
            ],
            "root_cause": "Database connection pool exhaustion caused by unclosed sessions and missing PgBouncer transaction pooling",
            "troubleshooting_attempts": [
                "Restart checkout-api service pods",
                "Scale checkout-api replicas from 4 to 10 without pooling",
                "Route checkout-api through PgBouncer transaction pooling and close async sessions cleanly",
            ],
            "successful_fixes": [
                "Route checkout-api through PgBouncer transaction pooling and enforce context-managed DB sessions",
            ],
            "failed_fixes": [
                "Restart checkout-api service pods",
                "Scale checkout-api replicas from 4 to 10 without pooling",
            ],
            "resolution": "Enabled PgBouncer transaction pooling and fixed unclosed DB session context in promo validator.",
            "lessons_learned": "[Synthetic Demo Data] Both pod restarts and horizontal scaling fail during DB connection pool exhaustion because more replicas open even more DB connections.",
            "days_ago": 21,
        },
        {
            "incident_id": "INC-006",
            "service": "analytics-engine",
            "severity": "medium",
            "status": "resolved",
            "alert_text": "Memory leak detected in analytics-engine: RSS growing linearly by 180MB/hour until crash.",
            "symptoms": [
                "Steady heap growth over 6 hours",
                "GC pause times > 900ms",
                "Event loop lag alerts firing",
            ],
            "root_cause": "In-memory query result cache lacking LRU eviction bound",
            "troubleshooting_attempts": [
                "Schedule hourly pod restarts via cron",
                "Replace unbounded dict cache with bounded LRU cache (maxsize=1024, ttl=300s)",
            ],
            "successful_fixes": [
                "Replace unbounded in-memory dict cache with bounded LRU cache",
            ],
            "failed_fixes": [
                "Schedule hourly pod restarts via cron",
            ],
            "resolution": "Replaced unbounded cache dictionary with TTL-bounded LRU cache, stabilizing memory at 420MB.",
            "lessons_learned": "[Synthetic Demo Data] Scheduled restarts mask memory leaks and drop in-flight analytics jobs; bound all in-memory caches.",
            "days_ago": 19,
        },
        {
            "incident_id": "INC-007",
            "service": "search-indexer",
            "severity": "high",
            "status": "resolved",
            "alert_text": "High CPU usage (98% sustained) on search-indexer nodes causing query latency degradation.",
            "symptoms": [
                "CPU utilization > 96% across 3 nodes",
                "p99 search latency jumped from 85ms to 2.4s",
                "Regex backtracking observed in flamegraph",
            ],
            "root_cause": "Catastrophic regex backtracking on unvalidated user wildcard queries",
            "troubleshooting_attempts": [
                "Add 2 additional compute nodes to autoscaling group",
                "Replace nested quantifier regex with linear prefix tokenizer and query length cap",
            ],
            "successful_fixes": [
                "Replace backtracking regex with linear tokenizer and max query length validation",
            ],
            "failed_fixes": [
                "Add 2 additional compute nodes to autoscaling group",
            ],
            "resolution": "Sanitized search regex and capped query complexity, dropping CPU back to 24%.",
            "lessons_learned": "[Synthetic Demo Data] Adding nodes does not stop pathological regex CPU lockups when bad queries hit every replica.",
            "days_ago": 18,
        },
        {
            "incident_id": "INC-008",
            "service": "api-gateway",
            "severity": "critical",
            "status": "resolved",
            "alert_text": "API gateway failures: 502 Bad Gateway across all public routes immediately after v2.14 deploy.",
            "symptoms": [
                "100% 502 Bad Gateway on ingress",
                "Upstream TLS handshake mismatch in gateway logs",
                "Triggered 3 minutes after config release",
            ],
            "root_cause": "Deployment configuration error: mismatched upstream port and TLS flag in ingress manifest",
            "troubleshooting_attempts": [
                "Reload ingress controller pods",
                "Roll back ingress ConfigMap to v2.13 and add pre-deploy schema validation",
            ],
            "successful_fixes": [
                "Roll back ingress ConfigMap to v2.13 and validate upstream port mapping",
            ],
            "failed_fixes": [
                "Reload ingress controller pods",
            ],
            "resolution": "Rolled back gateway config to v2.13 within 4 minutes and added CI validation.",
            "lessons_learned": "[Synthetic Demo Data] When 502 errors begin immediately after deployment, check ConfigMap diffs and roll back configuration instead of restarting ingress.",
            "days_ago": 17,
        },
        {
            "incident_id": "INC-009",
            "service": "inventory-db",
            "severity": "high",
            "status": "resolved",
            "alert_text": "Database connection exhaustion and lock contention on inventory_reservations table.",
            "symptoms": [
                "Connection pool wait queue > 150 requests",
                "PostgreSQL row lock wait > 12s",
                "Deadlock errors in inventory service logs",
            ],
            "root_cause": "Missing composite index on (sku_id, status) causing full table scans inside transactions",
            "troubleshooting_attempts": [
                "Increase DB max_connections from 100 to 300",
                "Create CONCURRENTLY composite index on (sku_id, status) and shorten transaction scope",
            ],
            "successful_fixes": [
                "Create composite index on (sku_id, status) concurrently and narrow transaction scope",
            ],
            "failed_fixes": [
                "Increase DB max_connections from 100 to 300",
            ],
            "resolution": "Added composite index concurrently; query duration dropped from 1.9s to 4ms.",
            "lessons_learned": "[Synthetic Demo Data] Raising max_connections without fixing slow unindexed queries increases lock contention and memory pressure.",
            "days_ago": 15,
        },
        {
            "incident_id": "INC-010",
            "service": "edge-proxy",
            "severity": "medium",
            "status": "resolved",
            "alert_text": "Network latency spike between us-east-1a and us-east-1b availability zones (>450ms RTT).",
            "symptoms": [
                "Cross-AZ RPC latency > 450ms",
                "gRPC deadline exceeded errors",
                "TCP retransmission rate elevated to 4.2%",
            ],
            "root_cause": "Cross-AZ traffic routing misconfiguration bypassing topology-aware local endpoints",
            "troubleshooting_attempts": [
                "Restart Envoy sidecar proxies",
                "Enable Kubernetes Topology Aware Hints for zone-local routing",
            ],
            "successful_fixes": [
                "Enable Kubernetes Topology Aware Hints to keep RPC traffic zone-local",
            ],
            "failed_fixes": [
                "Restart Envoy sidecar proxies",
            ],
            "resolution": "Enabled zone-local service routing, reducing inter-service RTT from 450ms to 3ms.",
            "lessons_learned": "[Synthetic Demo Data] Sidecar restarts do not fix cross-AZ network congestion; verify topology-aware routing.",
            "days_ago": 14,
        },
        {
            "incident_id": "INC-011",
            "service": "billing-worker",
            "severity": "high",
            "status": "resolved",
            "alert_text": "Deployment configuration error: billing-worker failing startup with KeyError STRIPE_WEBHOOK_SECRET.",
            "symptoms": [
                "New release pods stuck in CrashLoopBackOff",
                "Missing environment key in Kubernetes Secret",
                "Invoice webhook processing paused",
            ],
            "root_cause": "New release referenced secret key not yet provisioned in production Secret manifest",
            "troubleshooting_attempts": [
                "Force redeploy pipeline without changing manifests",
                "Provision missing secret key in vault-synced Secret and redeploy",
            ],
            "successful_fixes": [
                "Sync missing secret key in Secret manifest and roll out deployment",
            ],
            "failed_fixes": [
                "Force redeploy pipeline without changing manifests",
            ],
            "resolution": "Synced missing key via external-secrets and verified healthy readiness probes.",
            "lessons_learned": "[Synthetic Demo Data] Re-running identical deployments never fixes missing environment secrets; verify secret diff first.",
            "days_ago": 13,
        },
        {
            "incident_id": "INC-012",
            "service": "auth-service",
            "severity": "high",
            "status": "resolved",
            "alert_text": "High CPU usage (94%) on auth-service during morning login surge.",
            "symptoms": [
                "Login endpoint p95 > 3.2s",
                "Bcrypt hashing saturating worker threads",
                "Health checks timing out under CPU starvation",
            ],
            "root_cause": "Bcrypt cost factor bumped from 10 to 14 in recent PR, increasing CPU per login 16x",
            "troubleshooting_attempts": [
                "Restart auth-service pods",
                "Revert bcrypt cost factor to 11 and offload hashing to bounded worker pool",
            ],
            "successful_fixes": [
                "Revert bcrypt cost factor to 11 and isolate hashing in bounded thread pool",
            ],
            "failed_fixes": [
                "Restart auth-service pods",
            ],
            "resolution": "Reverted cost factor PR and restored sub-120ms login latency.",
            "lessons_learned": "[Synthetic Demo Data] Inspect recent security/hashing parameter PRs when auth CPU jumps without traffic anomaly.",
            "days_ago": 12,
        },
        {
            "incident_id": "INC-013",
            "service": "redis-rate-limiter",
            "severity": "medium",
            "status": "resolved",
            "alert_text": "Redis connection failures causing API gateway rate limiter to fail closed with HTTP 503.",
            "symptoms": [
                "HTTP 503 on public API endpoints",
                "Redis cluster failover timeout",
                "Sentinel DNS resolution stale in gateway cache",
            ],
            "root_cause": "Gateway cached stale Redis primary IP after Sentinel failover",
            "troubleshooting_attempts": [
                "Increase Redis memory allocation",
                "Configure DNS TTL refresh (5s) and fail-open circuit breaker on rate-limiter",
            ],
            "successful_fixes": [
                "Configure 5s DNS refresh for Redis Sentinel and fail-open fallback for rate-limiter",
            ],
            "failed_fixes": [
                "Increase Redis memory allocation",
            ],
            "resolution": "Updated Redis client DNS refresh policy and added fail-open safety mode.",
            "lessons_learned": "[Synthetic Demo Data] Rate limiters must fail-open with alerts during Redis failover rather than blocking all customer traffic.",
            "days_ago": 10,
        },
        {
            "incident_id": "INC-014",
            "service": "notification-service",
            "severity": "medium",
            "status": "resolved",
            "alert_text": "Memory leak in notification-service WebSocket broadcaster dropping active connections.",
            "symptoms": [
                "Disconnected client objects retained in global subscriber set",
                "Heap usage climbing steadily over 12h",
                "WebSocket heartbeat timeouts",
            ],
            "root_cause": "WebSocket disconnect handler failed to remove closed sockets on abnormal EOF",
            "troubleshooting_attempts": [
                "Double container memory limit without code fix",
                "Add finally cleanup block and weakref tracking for closed WebSocket connections",
            ],
            "successful_fixes": [
                "Ensure WebSocket disconnect cleanup in finally block and prune stale sockets",
            ],
            "failed_fixes": [
                "Double container memory limit without code fix",
            ],
            "resolution": "Patched disconnect cleanup handler; memory plateaued cleanly at 180MB.",
            "lessons_learned": "[Synthetic Demo Data] Raising memory limits only delays OOM on connection registry leaks; clean up closed handles in finally blocks.",
            "days_ago": 9,
        },
        {
            "incident_id": "INC-015",
            "service": "payment-gateway",
            "severity": "high",
            "status": "resolved",
            "alert_text": "Payment gateway timeouts and duplicate charge warnings on retry burst.",
            "symptoms": [
                "Timeout waiting on 3DS verification endpoint",
                "Client retries missing idempotency header",
                "Elevated error budget burn rate",
            ],
            "root_cause": "Retry policy fired without exponential backoff or idempotency key propagation",
            "troubleshooting_attempts": [
                "Manually clear retry queue",
                "Enforce deterministic idempotency keys and jittered exponential backoff",
            ],
            "successful_fixes": [
                "Enforce deterministic idempotency keys with jittered exponential backoff",
            ],
            "failed_fixes": [
                "Manually clear retry queue",
            ],
            "resolution": "Deployed idempotency enforcement and jittered backoff; timeout cascade ended.",
            "lessons_learned": "[Synthetic Demo Data] Clearing retry queues drops legitimate payments; fix retry backoff and idempotency.",
            "days_ago": 8,
        },
        {
            "incident_id": "INC-016",
            "service": "api-gateway",
            "severity": "high",
            "status": "resolved",
            "alert_text": "API gateway failures: HTTP 429 and 502 spike due to misconfigured healthcheck path.",
            "symptoms": [
                "Load balancer marking healthy backend targets unhealthy",
                "Ingress returning 502 No Healthy Upstream",
                "Backend CPU idle while gateway errors surge",
            ],
            "root_cause": "Deployment configuration error changed readiness probe path from /healthz to /health",
            "troubleshooting_attempts": [
                "Scale backend deployment to 12 replicas",
                "Restore /healthz probe path in Helm chart values",
            ],
            "successful_fixes": [
                "Restore /healthz readiness probe path in Helm deployment config",
            ],
            "failed_fixes": [
                "Scale backend deployment to 12 replicas",
            ],
            "resolution": "Fixed readiness probe path in Helm chart; all pods marked healthy within 30s.",
            "lessons_learned": "[Synthetic Demo Data] Scaling replicas fails when readiness probes point to a non-existent path; inspect pod events and probe paths.",
            "days_ago": 6,
        },
        {
            "incident_id": "INC-017",
            "service": "kubernetes-worker",
            "severity": "high",
            "status": "resolved",
            "alert_text": "Kubernetes pod crashes with Evicted status due to ephemeral-storage exhaustion.",
            "symptoms": [
                "Pods evicted across worker node pool",
                "DiskPressure taint active on 2 nodes",
                "Temp media transcoding files left in /tmp",
            ],
            "root_cause": "Transcoder jobs wrote uncleaned temporary files to container /tmp layer",
            "troubleshooting_attempts": [
                "Drain and cordon node without fixing temp cleanup",
                "Mount size-limited emptyDir volume and delete temp files in job finally block",
            ],
            "successful_fixes": [
                "Mount bounded emptyDir volume and clean /tmp artifacts after each job",
            ],
            "failed_fixes": [
                "Drain and cordon node without fixing temp cleanup",
            ],
            "resolution": "Added bounded emptyDir and temp cleanup; zero evictions since patch.",
            "lessons_learned": "[Synthetic Demo Data] Draining nodes shifts disk-exhausting pods onto remaining healthy nodes; fix temp file cleanup.",
            "days_ago": 5,
        },
        {
            "incident_id": "INC-018",
            "service": "cdn-edge-router",
            "severity": "medium",
            "status": "resolved",
            "alert_text": "Network latency and TLS handshake failures on EU edge POP after cipher suite update.",
            "symptoms": [
                "TLS handshake duration > 900ms",
                "Mobile client connection drops in EU region",
                "Packet fragmentation on MTU 1500 tunnel",
            ],
            "root_cause": "GRE tunnel MTU mismatch caused packet fragmentation during large TLS certificate chains",
            "troubleshooting_attempts": [
                "Purge CDN edge cache",
                "Adjust tunnel MTU to 1420 and enable TLS session resumption",
            ],
            "successful_fixes": [
                "Set tunnel MTU to 1420 and enable TLS 1.3 session ticket resumption",
            ],
            "failed_fixes": [
                "Purge CDN edge cache",
            ],
            "resolution": "Lowered MTU to 1420 and enabled TLS session tickets, cutting handshake time to 45ms.",
            "lessons_learned": "[Synthetic Demo Data] Cache purges never fix network-layer MTU fragmentation during TLS handshakes.",
            "days_ago": 4,
        },
        {
            "incident_id": "INC-019",
            "service": "checkout-api",
            "severity": "high",
            "status": "investigating",
            "alert_text": "Checkout API intermittent HTTP 500s on coupon validation queries during peak traffic.",
            "symptoms": [
                "Intermittent HTTP 500 on /api/v1/checkout/apply-coupon",
                "DB connection acquire time averaging 1.8s",
                "Slow query log showing sequential scan on coupon_redemptions",
            ],
            "root_cause": "Slow coupon lookup holding DB connections open longer than pool budget",
            "troubleshooting_attempts": [
                "Check PgBouncer pool stats and slow query log",
            ],
            "successful_fixes": [],
            "failed_fixes": [],
            "resolution": "",
            "lessons_learned": "[Synthetic Demo Data] Slow SQL queries reduce effective connection pool capacity even without explicit leaks.",
            "days_ago": 2,
        },
        {
            "incident_id": "INC-020",
            "service": "checkout-api",
            "severity": "critical",
            "status": "active",
            "alert_text": "Checkout API returning HTTP 500 errors. Database connection pool exhausted.",
            "symptoms": [
                "HTTP 500 errors on POST /api/v1/checkout",
                "Database connection pool exhausted (100/100 active)",
                "SQLAlchemy TimeoutError: QueuePool limit reached",
            ],
            "root_cause": "Pending verification — matches prior checkout-api DB connection pool exhaustion pattern",
            "troubleshooting_attempts": [
                "Captured active alert and queried DejaFix historical memory",
            ],
            "successful_fixes": [],
            "failed_fixes": [],
            "resolution": "",
            "lessons_learned": "[Synthetic Demo Data] Historical evidence from INC-001 and INC-005 shows restarting checkout-api pods fails; inspect pg_stat_activity and PgBouncer pool saturation immediately.",
            "days_ago": 0,
        },
    ]


def seed_database(db: Session, reset_synthetic: bool = False) -> Dict[str, int]:
    """Seed the 20 synthetic incidents idempotently without duplicating records."""
    settings = get_settings()
    items = build_synthetic_incidents()
    inserted = 0
    skipped = 0

    if reset_synthetic:
        db.query(Incident).filter(Incident.is_synthetic.is_(True)).delete()
        db.query(MemoryFallbackEntry).filter(
            MemoryFallbackEntry.incident_id.in_([i["incident_id"] for i in items])
        ).delete(synchronize_session=False)
        db.commit()

    for item in items:
        existing = db.query(Incident).filter(Incident.incident_id == item["incident_id"]).first()
        if existing:
            skipped += 1
            continue

        ts = BASE_TIME + timedelta(days=28 - item["days_ago"])
        inc = Incident(
            incident_id=item["incident_id"],
            team_name=settings.team_name,
            service=item["service"],
            severity=item["severity"],
            status=item["status"],
            alert_text=item["alert_text"],
            symptoms=item["symptoms"],
            root_cause=item["root_cause"],
            troubleshooting_attempts=item["troubleshooting_attempts"],
            successful_fixes=item["successful_fixes"],
            failed_fixes=item["failed_fixes"],
            resolution=item["resolution"],
            lessons_learned=item["lessons_learned"],
            is_synthetic=True,
            memory_synced=True,
            memory_provider="local_fallback",
            created_at=ts,
            updated_at=ts,
        )
        db.add(inc)

        # Also seed local fallback memory entries so offline/unconfigured demo works faithfully
        summary_text = (
            f"Incident {item['incident_id']} | Service: {item['service']} | Severity: {item['severity']}\n"
            f"Alert: {item['alert_text']}\n"
            f"Symptoms: {'; '.join(item['symptoms'])}\n"
            f"Root Cause: {item['root_cause']}\n"
            f"Successful Fixes: {'; '.join(item['successful_fixes']) or 'None yet'}\n"
            f"Failed Fixes: {'; '.join(item['failed_fixes']) or 'None'}\n"
            f"Lessons Learned: {item['lessons_learned']}"
        )
        db.add(
            MemoryFallbackEntry(
                bank_id=settings.memory_bank_id,
                incident_id=item["incident_id"],
                content=summary_text,
                context="synthetic_seed_incident",
                tags=[item["service"], item["severity"], "synthetic"],
                created_at=ts,
            )
        )
        inserted += 1

    db.commit()
    return {"inserted": inserted, "skipped": skipped, "total_seed_records": len(items)}


if __name__ == "__main__":
    init_db()
    with SessionLocal() as session:
        result = seed_database(session)
        print(f"Seed complete: {result}")
