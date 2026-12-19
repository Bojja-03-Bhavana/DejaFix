import React, { useEffect, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertTriangle, BookOpen, CheckCircle2, Info } from 'lucide-react';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { api } from '../services/api';
import { SyntheticBadge } from '../components/Badges';

export function InsightsPage() {
  const [insights, setInsights] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      try {
        const data = await api.getInsights();
        if (active) setInsights(data);
      } catch (err) {
        if (active) setError(err.message || 'Failed to load analytics');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  return (
    <DashboardLayout activeSection="insights">
      <div className="space-y-6">
        <div className="rounded-3xl border border-borderWarm bg-ivoryCard p-5 sm:p-6 shadow-editorial">
          <h1 className="text-2xl font-semibold text-inkPrimary font-editorial">
            Incident Intelligence &amp; Analytics
          </h1>
          <p className="mt-1 text-sm text-inkSecondary">
            Real-time metrics calculated directly from stored SQLite incident and feedback records.
          </p>
          {insights?.synthetic_data_notice && (
            <div className="mt-3 inline-flex items-center gap-2 rounded-xl border border-plumBrand/25 bg-plumSoft/60 px-3 py-1.5 text-xs font-medium text-plumBrand">
              <Info className="h-4 w-4 shrink-0" />
              {insights.synthetic_data_notice}
            </div>
          )}
        </div>

        {loading && (
          <div className="rounded-3xl border border-borderWarm bg-ivoryCard p-10 text-center text-sm text-inkMuted">
            Calculating analytics from incident database...
          </div>
        )}

        {error && (
          <div className="rounded-2xl border border-coralBrand/40 bg-coralSoft p-4 text-sm text-coralBrand">
            {error}
          </div>
        )}

        {insights && !loading && (
          <>
            {/* Top KPI Cards */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl border border-borderWarm bg-ivoryCard p-5 shadow-editorial">
                <p className="text-xs font-semibold uppercase tracking-wider text-inkMuted">
                  Total Incidents
                </p>
                <p className="mt-2 text-3xl font-semibold text-inkPrimary font-editorial">
                  {insights.total_incidents}
                </p>
                <p className="mt-1 text-xs text-inkSecondary">
                  {insights.resolved_incidents} resolved · {insights.active_incidents} open
                </p>
              </div>

              <div className="rounded-2xl border border-borderWarm bg-ivoryCard p-5 shadow-editorial">
                <p className="text-xs font-semibold uppercase tracking-wider text-emeraldBrand">
                  Fix Success Rate
                </p>
                <p className="mt-2 text-3xl font-semibold text-emeraldBrand font-editorial">
                  {insights.fix_success_rate}%
                </p>
                <p className="mt-1 text-xs text-inkSecondary">
                  {insights.total_successful_fixes} verified working fix(es)
                </p>
              </div>

              <div className="rounded-2xl border border-borderWarm bg-ivoryCard p-5 shadow-editorial">
                <p className="text-xs font-semibold uppercase tracking-wider text-coralBrand">
                  Fix Failure Rate
                </p>
                <p className="mt-2 text-3xl font-semibold text-coralBrand font-editorial">
                  {insights.fix_failure_rate}%
                </p>
                <p className="mt-1 text-xs text-inkSecondary">
                  {insights.total_failed_fixes} failed troubleshooting attempt(s)
                </p>
              </div>

              <div className="rounded-2xl border border-borderWarm bg-ivoryCard p-5 shadow-editorial">
                <p className="text-xs font-semibold uppercase tracking-wider text-plumBrand">
                  Services Covered
                </p>
                <p className="mt-2 text-3xl font-semibold text-plumBrand font-editorial">
                  {insights.service_distribution.length}
                </p>
                <p className="mt-1 text-xs text-inkSecondary">Distinct services in memory bank</p>
              </div>
            </div>

            {/* Charts Row */}
            <div className="grid gap-6 lg:grid-cols-2">
              <div className="rounded-3xl border border-borderWarm bg-ivoryCard p-5 sm:p-6 shadow-editorial">
                <h2 className="text-base font-semibold text-inkPrimary mb-1">
                  Incidents Over Time
                </h2>
                <p className="text-xs text-inkMuted mb-4">
                  Daily incident volume vs. resolved count
                </p>
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={insights.incidents_over_time}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E7DFD1" />
                      <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#73827C' }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#73827C' }} />
                      <Tooltip />
                      <Area
                        type="monotone"
                        dataKey="total"
                        name="Total Incidents"
                        stroke="#0F6B5C"
                        fill="#E6F3F0"
                        strokeWidth={2}
                      />
                      <Area
                        type="monotone"
                        dataKey="failed_attempts"
                        name="Failed Fix Attempts"
                        stroke="#C8553D"
                        fill="#FCECE8"
                        strokeWidth={2}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="rounded-3xl border border-borderWarm bg-ivoryCard p-5 sm:p-6 shadow-editorial">
                <h2 className="text-base font-semibold text-inkPrimary mb-1">
                  Service-Wise Incident Distribution
                </h2>
                <p className="text-xs text-inkMuted mb-4">
                  Incident count grouped by affected microservice
                </p>
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={insights.service_distribution} layout="vertical" margin={{ left: 30 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E7DFD1" />
                      <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: '#73827C' }} />
                      <YAxis
                        dataKey="service"
                        type="category"
                        width={125}
                        tick={{ fontSize: 11, fill: '#1A2421' }}
                      />
                      <Tooltip />
                      <Bar dataKey="count" name="Incidents" fill="#0F6B5C" radius={[0, 6, 6, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            {/* Repeated Root Causes & Repeated Failed Fixes */}
            <div className="grid gap-6 lg:grid-cols-2">
              <div className="rounded-3xl border border-borderWarm bg-ivoryCard p-5 sm:p-6 shadow-editorial">
                <div className="flex items-center gap-2 mb-4">
                  <CheckCircle2 className="h-5 w-5 text-emeraldBrand" />
                  <h2 className="text-base font-semibold text-inkPrimary">
                    Most Repeated Root Causes
                  </h2>
                </div>
                <div className="space-y-3">
                  {insights.most_repeated_root_causes.map((rc) => (
                    <div
                      key={rc.root_cause}
                      className="flex items-start justify-between gap-3 rounded-2xl border border-borderWarm bg-ivoryBrand p-3.5"
                    >
                      <span className="text-xs sm:text-sm text-inkPrimary leading-snug">
                        {rc.root_cause}
                      </span>
                      <span className="shrink-0 rounded-full bg-emeraldSoft px-2.5 py-0.5 font-mono text-xs font-semibold text-emeraldBrand">
                        {rc.count}x
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-3xl border border-borderWarm bg-ivoryCard p-5 sm:p-6 shadow-editorial">
                <div className="flex items-center gap-2 mb-4">
                  <AlertTriangle className="h-5 w-5 text-coralBrand" />
                  <h2 className="text-base font-semibold text-inkPrimary">
                    Frequently Repeated Failed Fixes
                  </h2>
                </div>
                <div className="space-y-3">
                  {insights.frequently_repeated_failed_fixes.map((ff) => (
                    <div
                      key={ff.fix}
                      className="rounded-2xl border border-coralBrand/30 bg-coralSoft/70 p-3.5"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <span className="text-xs sm:text-sm font-semibold text-inkPrimary">
                          {ff.fix}
                        </span>
                        <span className="shrink-0 rounded-full bg-coralBrand px-2.5 py-0.5 font-mono text-xs font-semibold text-white">
                          Failed {ff.count}x
                        </span>
                      </div>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {ff.incidents.map((iid) => (
                          <span
                            key={iid}
                            className="rounded bg-white/80 px-2 py-0.5 font-mono text-[11px] font-semibold text-coralBrand"
                          >
                            {iid}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Lessons Learned */}
            <div className="rounded-3xl border border-borderWarm bg-ivoryCard p-5 sm:p-6 shadow-editorial">
              <div className="flex items-center gap-2 mb-4">
                <BookOpen className="h-5 w-5 text-plumBrand" />
                <h2 className="text-base font-semibold text-inkPrimary">
                  Accumulated Lessons Learned
                </h2>
              </div>
              <div className="grid gap-3 md:grid-cols-2">
                {insights.lessons_learned.map((item) => (
                  <div
                    key={item.incident_id}
                    className="rounded-2xl border border-borderWarm bg-ivoryBrand p-4 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-emeraldBrand">
                          {item.incident_id}
                        </span>
                        <span className="text-xs font-semibold text-inkSecondary">
                          {item.service}
                        </span>
                      </div>
                      {item.is_synthetic && <SyntheticBadge />}
                    </div>
                    <p className="text-xs text-inkPrimary leading-relaxed">{item.lesson}</p>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
