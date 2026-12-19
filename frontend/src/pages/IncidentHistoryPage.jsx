import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { api } from '../services/api';
import { SeverityBadge, StatusBadge, SyntheticBadge } from '../components/Badges';

export function IncidentHistoryPage() {
  const [incidents, setIncidents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [serviceFilter, setServiceFilter] = useState('');
  const [severityFilter, setSeverityFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortOrder, setSortOrder] = useState('newest');

  const [selected, setSelected] = useState(null);

  const fetchIncidents = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await api.listIncidents({
        search,
        service: serviceFilter,
        severity: severityFilter,
        status: statusFilter,
        sort: sortOrder,
      });
      setIncidents(data);
    } catch (err) {
      setError(err.message || 'Failed to load incident history');
    } finally {
      setLoading(false);
    }
  }, [search, serviceFilter, severityFilter, statusFilter, sortOrder]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchIncidents();
    }, 180);
    return () => clearTimeout(timer);
  }, [fetchIncidents]);

  return (
    <DashboardLayout activeSection="incident history">
      <div className="space-y-6">
        <div className="rounded-3xl border border-borderWarm bg-ivoryCard p-5 sm:p-6 shadow-editorial">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-5">
            <div>
              <h1 className="text-2xl font-semibold text-inkPrimary font-editorial">
                Incident History Timeline
              </h1>
              <p className="text-sm text-inkSecondary mt-0.5">
                Searchable, filterable archive of production and synthetic demonstration incidents stored in SQLite.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-ivoryBrand border border-borderWarm px-3 py-1 text-xs font-medium text-inkSecondary self-start">
              <Clock className="h-3.5 w-3.5 text-emeraldBrand" />
              {incidents.length} incident(s) shown
            </span>
          </div>

          {/* Search & Filter Bar */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <div className="relative lg:col-span-2">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-inkMuted" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by incident ID (INC-001), root cause, or alert..."
                className="w-full rounded-xl border border-borderWarm bg-ivoryBrand pl-9 pr-3 py-2 text-sm text-inkPrimary placeholder:text-inkMuted focus:border-emeraldBrand focus:outline-none"
              />
            </div>

            <div className="relative">
              <SlidersHorizontal className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-inkMuted" />
              <input
                type="text"
                value={serviceFilter}
                onChange={(e) => setServiceFilter(e.target.value)}
                placeholder="Filter by service..."
                className="w-full rounded-xl border border-borderWarm bg-ivoryBrand pl-9 pr-3 py-2 text-sm text-inkPrimary placeholder:text-inkMuted focus:border-emeraldBrand focus:outline-none"
              />
            </div>

            <select
              aria-label="Filter by severity"
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value)}
              className="rounded-xl border border-borderWarm bg-ivoryBrand px-3 py-2 text-sm text-inkPrimary focus:border-emeraldBrand focus:outline-none"
            >
              <option value="all">All Severities</option>
              <option value="critical">Critical</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>

            <div className="flex gap-2">
              <select
                aria-label="Filter by status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="flex-1 rounded-xl border border-borderWarm bg-ivoryBrand px-3 py-2 text-sm text-inkPrimary focus:border-emeraldBrand focus:outline-none"
              >
                <option value="all">All Statuses</option>
                <option value="active">Active</option>
                <option value="investigating">Investigating</option>
                <option value="resolved">Resolved</option>
              </select>

              <select
                aria-label="Sort by date"
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
                className="rounded-xl border border-borderWarm bg-ivoryBrand px-3 py-2 text-sm text-inkPrimary focus:border-emeraldBrand focus:outline-none"
              >
                <option value="newest">Newest</option>
                <option value="oldest">Oldest</option>
              </select>
            </div>
          </div>
        </div>

        {error && (
          <div className="rounded-2xl border border-coralBrand/40 bg-coralSoft p-4 text-sm text-coralBrand">
            {error}
          </div>
        )}

        {/* Timeline List */}
        {loading ? (
          <div className="rounded-3xl border border-borderWarm bg-ivoryCard p-10 text-center text-sm text-inkMuted">
            Loading incident timeline...
          </div>
        ) : incidents.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-borderWarm bg-ivoryCard p-10 text-center text-sm text-inkMuted">
            No incidents match your current search and filter criteria.
          </div>
        ) : (
          <div className="space-y-3">
            {incidents.map((inc) => (
              <button
                key={inc.incident_id}
                type="button"
                onClick={() => setSelected(inc)}
                className="w-full text-left rounded-2xl border border-borderWarm bg-ivoryCard p-5 shadow-editorial hover:border-emeraldBrand/50 transition-all"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-mono text-xs font-bold text-emeraldBrand bg-emeraldSoft px-2.5 py-1 rounded-lg">
                      {inc.incident_id}
                    </span>
                    <span className="text-sm font-semibold text-inkPrimary">{inc.service}</span>
                    <SeverityBadge severity={inc.severity} />
                    <StatusBadge status={inc.status} />
                    {inc.is_synthetic && <SyntheticBadge />}
                  </div>
                  <span className="font-mono text-xs text-inkMuted">
                    {new Date(inc.created_at).toLocaleString()}
                  </span>
                </div>

                <p className="text-sm text-inkPrimary font-medium mb-2">{inc.alert_text}</p>

                <div className="flex flex-wrap items-center gap-4 text-xs text-inkSecondary">
                  <span>
                    <strong className="text-inkPrimary">Root cause:</strong>{' '}
                    {inc.root_cause || 'Under investigation'}
                  </span>
                  {inc.failed_fixes?.length > 0 && (
                    <span className="text-coralBrand font-medium">
                      • {inc.failed_fixes.length} failed fix(es) logged
                    </span>
                  )}
                  {inc.successful_fixes?.length > 0 && (
                    <span className="text-emeraldBrand font-medium">
                      • {inc.successful_fixes.length} working fix(es)
                    </span>
                  )}
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Incident Detail Drawer Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-inkPrimary/45 p-4 backdrop-blur-xs">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-borderWarm bg-ivoryCard p-6 sm:p-8 shadow-elevated space-y-5">
            <div className="flex items-start justify-between gap-4 border-b border-borderWarm pb-4">
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-1.5">
                  <span className="font-mono text-xs font-bold text-emeraldBrand bg-emeraldSoft px-2.5 py-1 rounded-lg">
                    {selected.incident_id}
                  </span>
                  <SeverityBadge severity={selected.severity} />
                  <StatusBadge status={selected.status} />
                  {selected.is_synthetic && <SyntheticBadge />}
                </div>
                <h2 className="text-xl font-semibold text-inkPrimary font-editorial">
                  {selected.service}
                </h2>
                <p className="text-xs font-mono text-inkMuted mt-0.5">
                  {new Date(selected.created_at).toLocaleString()} · Memory: {selected.memory_provider}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-xl p-2 text-inkSecondary hover:bg-borderWarm/50"
                aria-label="Close incident details"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-inkMuted mb-1">
                Alert
              </h3>
              <p className="text-sm text-inkPrimary bg-ivoryBrand rounded-xl border border-borderWarm p-3.5">
                {selected.alert_text}
              </p>
            </div>

            {selected.symptoms?.length > 0 && (
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-inkMuted mb-1.5">
                  Symptoms
                </h3>
                <ul className="list-disc list-inside text-sm text-inkSecondary space-y-1">
                  {selected.symptoms.map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ul>
              </div>
            )}

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-inkMuted mb-1">
                Root Cause
              </h3>
              <p className="text-sm text-inkPrimary">{selected.root_cause || 'Pending root cause verification'}</p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-emeraldBrand/25 bg-emeraldSoft/40 p-4">
                <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-emeraldBrand mb-2">
                  <CheckCircle2 className="h-4 w-4" />
                  Successful Fixes
                </h3>
                {selected.successful_fixes?.length ? (
                  <ul className="space-y-1.5 text-xs text-inkPrimary">
                    {selected.successful_fixes.map((sf, i) => (
                      <li key={i}>• {sf}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-inkMuted">None recorded yet.</p>
                )}
              </div>

              <div className="rounded-2xl border border-coralBrand/30 bg-coralSoft/70 p-4">
                <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-coralBrand mb-2">
                  <AlertTriangle className="h-4 w-4" />
                  Failed Fixes
                </h3>
                {selected.failed_fixes?.length ? (
                  <ul className="space-y-1.5 text-xs text-coralBrand font-medium">
                    {selected.failed_fixes.map((ff, i) => (
                      <li key={i}>• {ff}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-inkMuted">No failed attempts recorded.</p>
                )}
              </div>
            </div>

            {selected.troubleshooting_attempts?.length > 0 && (
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-inkMuted mb-1.5">
                  All Troubleshooting Attempts
                </h3>
                <ol className="list-decimal list-inside text-xs text-inkSecondary space-y-1">
                  {selected.troubleshooting_attempts.map((a, i) => (
                    <li key={i}>{a}</li>
                  ))}
                </ol>
              </div>
            )}

            {selected.resolution && (
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-inkMuted mb-1">
                  Resolution
                </h3>
                <p className="text-sm text-inkPrimary">{selected.resolution}</p>
              </div>
            )}

            {selected.lessons_learned && (
              <div className="rounded-2xl border border-plumBrand/25 bg-plumSoft/50 p-4">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-plumBrand mb-1">
                  Lessons Learned
                </h3>
                <p className="text-sm text-inkPrimary">{selected.lessons_learned}</p>
              </div>
            )}
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
