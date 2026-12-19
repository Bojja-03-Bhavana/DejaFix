import React from 'react';
import { AlertTriangle, CheckCircle2, Database, Layers, Sparkles, X } from 'lucide-react';
import { SyntheticBadge } from './Badges';

export function DemoStoryModal({ open, onClose, storyData, loading, error }) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-inkPrimary/45 p-4 backdrop-blur-xs">
      <div className="relative max-h-[90vh] w-full max-w-5xl overflow-y-auto rounded-3xl border border-borderWarm bg-ivoryCard p-6 sm:p-8 shadow-elevated">
        <div className="flex items-start justify-between gap-4 border-b border-borderWarm pb-4 mb-6">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-1.5">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emeraldSoft px-3 py-1 text-xs font-semibold text-emeraldBrand">
                <Sparkles className="h-3.5 w-3.5" />
                60-Second Progression Demo
              </span>
              <SyntheticBadge />
            </div>
            <h2 className="text-2xl font-semibold text-inkPrimary font-editorial">
              How DejaFix Learns: Incident 1 → Incident 5 → Incident 20
            </h2>
            <p className="text-xs text-inkMuted mt-1">
              {storyData?.synthetic_notice ||
                'All 20 demonstration records are clearly labelled synthetic demonstration data.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-2 text-inkSecondary hover:bg-borderWarm/50"
            aria-label="Close demo story"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {loading && (
          <div className="py-12 text-center text-sm text-inkSecondary">
            Running Incident 1 → Incident 5 → Incident 20 progression against memory store...
          </div>
        )}

        {error && (
          <div className="rounded-2xl border border-coralBrand/40 bg-coralSoft p-4 text-sm text-coralBrand">
            {error}
          </div>
        )}

        {!loading && !error && storyData?.stages && (
          <div className="grid gap-5 lg:grid-cols-3">
            {storyData.stages.map((stage) => {
              const analysis = stage.analysis;
              const topRec = analysis?.recommendations?.[0];
              const warnings = analysis?.failed_fix_warnings || [];
              const recalled = analysis?.recalled_incidents || [];

              return (
                <div
                  key={stage.stage}
                  className="flex flex-col justify-between rounded-2xl border border-borderWarm bg-ivoryBrand p-5 shadow-editorial"
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-bold uppercase tracking-wider text-plumBrand">
                        Stage {stage.stage}
                      </span>
                      <span className="rounded-full bg-ivoryCard border border-borderWarm px-2.5 py-0.5 text-[11px] font-semibold text-inkSecondary">
                        {recalled.length} recalled
                      </span>
                    </div>

                    <div>
                      <h3 className="text-base font-semibold text-inkPrimary mb-1">
                        {stage.label}
                      </h3>
                      <p className="text-xs leading-relaxed text-inkSecondary">
                        {stage.narrative}
                      </p>
                    </div>

                    {/* Recalled IDs */}
                    <div className="rounded-xl border border-borderWarm bg-ivoryCard p-3">
                      <div className="flex items-center gap-1.5 text-[11px] font-semibold text-emeraldBrand mb-1">
                        <Database className="h-3.5 w-3.5" />
                        Recalled Memory
                      </div>
                      {recalled.length === 0 ? (
                        <p className="text-xs text-inkMuted">
                          None — cold start. No prior incident history available.
                        </p>
                      ) : (
                        <div className="flex flex-wrap gap-1.5">
                          {recalled.map((r) => (
                            <span
                              key={r.incident_id}
                              className="rounded-md bg-emeraldSoft px-2 py-0.5 font-mono text-[11px] font-semibold text-emeraldBrand"
                            >
                              {r.incident_id}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Warnings */}
                    {warnings.length > 0 ? (
                      <div className="rounded-xl border border-coralBrand/40 bg-coralSoft p-3">
                        <div className="flex items-center gap-1.5 text-[11px] font-semibold text-coralBrand mb-1">
                          <AlertTriangle className="h-3.5 w-3.5" />
                          Failed-Fix Warning ({warnings[0].failure_count}x)
                        </div>
                        <p className="text-xs text-inkPrimary leading-snug">
                          {warnings[0].message}
                        </p>
                      </div>
                    ) : (
                      <div className="rounded-xl border border-dashed border-borderWarm bg-ivoryCard/60 p-3 text-xs text-inkMuted">
                        No failed-fix warnings available at this stage.
                      </div>
                    )}

                    {/* Top Ranked Recommendation */}
                    {topRec && (
                      <div className="rounded-xl border border-emeraldBrand/25 bg-emeraldSoft/40 p-3">
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emeraldBrand">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Top Recommendation
                          </span>
                          <span className="rounded bg-ivoryCard px-1.5 py-0.5 text-[10px] font-medium text-inkSecondary">
                            {topRec.evidence_type === 'historical_evidence' ? 'Evidence' : 'Generic'}
                          </span>
                        </div>
                        <p className="text-xs font-semibold text-inkPrimary">{topRec.title}</p>
                        <p className="text-[11px] text-inkSecondary mt-1 leading-snug">
                          {topRec.rationale}
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="mt-4 pt-3 border-t border-borderWarm flex items-center justify-between text-[11px] text-inkMuted">
                    <span className="inline-flex items-center gap-1">
                      <Layers className="h-3 w-3" />
                      {analysis?.ai_provider === 'groq' ? 'Groq AI' : 'Grounded Triage'}
                    </span>
                    <span className="font-mono">{analysis?.memory_provider}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
