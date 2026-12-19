import React, { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertOctagon,
  AlertTriangle,
  Brain,
  CheckCircle2,
  Database,
  Loader2,
  Play,
  Send,
  ShieldAlert,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  WifiOff,
} from 'lucide-react';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { api } from '../services/api';
import { useAppContext } from '../hooks/useAppContext';
import { SeverityBadge, StatusBadge, SyntheticBadge } from '../components/Badges';
import { DemoStoryModal } from '../components/DemoStoryModal';

const PRESET_ALERTS = [
  {
    label: 'Checkout DB Pool Exhaustion',
    text: 'Checkout API returning HTTP 500 errors. Database connection pool exhausted.',
  },
  {
    label: 'Redis MaxClients Reached',
    text: 'Redis connection failures: ECONNREFUSED and maxclients reached on session cache cluster.',
  },
  {
    label: 'Kubernetes OOMKilled 137',
    text: 'Kubernetes pod CrashLoopBackOff on order-fulfillment-worker after OOMKilled exit code 137.',
  },
  {
    label: 'Novel Alert (No History)',
    text: 'CoreDNS UDP packet drops on kube-system coredns-7c9f pods causing external DNS timeouts.',
  },
];

export function LiveDemoPage() {
  const [searchParams] = useSearchParams();
  const activeView = searchParams.get('view') === 'overview' ? 'overview' : 'live assistant';

  const { memoryEnabled, setMemoryEnabled, systemStatus, refreshStatus } = useAppContext();

  const [overview, setOverview] = useState(null);
  const [incidents, setIncidents] = useState([]);
  const [loadingList, setLoadingList] = useState(true);

  const [alertInput, setAlertInput] = useState(PRESET_ALERTS[0].text);
  const [analyzing, setAnalyzing] = useState(false);
  const [analysis, setAnalysis] = useState(null);
  const [analyzeError, setAnalyzeError] = useState('');

  const [engineerNotes, setEngineerNotes] = useState('');
  const [feedbackSubmitting, setFeedbackSubmitting] = useState('');
  const [feedbackBanner, setFeedbackBanner] = useState(null);

  const [storyOpen, setStoryOpen] = useState(false);
  const [storyLoading, setStoryLoading] = useState(false);
  const [storyData, setStoryData] = useState(null);
  const [storyError, setStoryError] = useState('');

  const loadDashboardData = useCallback(async () => {
    setLoadingList(true);
    try {
      const [ov, incList] = await Promise.all([
        api.getOverview(),
        api.listIncidents({ sort: 'newest' }),
      ]);
      setOverview(ov);
      setIncidents(incList);
    } catch (err) {
      console.error('Failed loading dashboard data:', err);
    } finally {
      setLoadingList(false);
    }
  }, []);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  const handleAnalyze = async (e, customAlertText = null, persistIncident = true) => {
    if (e) e.preventDefault();
    const textToSend = (customAlertText ?? alertInput).trim();
    if (!textToSend) return;

    setAnalyzing(true);
    setAnalyzeError('');
    setFeedbackBanner(null);

    try {
      const res = await api.analyzeAlert({
        alert_text: textToSend,
        memory_enabled: memoryEnabled,
        create_incident: persistIncident,
      });
      setAnalysis(res);
      await Promise.all([loadDashboardData(), refreshStatus()]);
    } catch (err) {
      setAnalyzeError(err.message || 'Failed to analyze alert');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleFeedback = async (fixTitle, outcome) => {
    if (!analysis?.incident_id) return;
    setFeedbackSubmitting(`${fixTitle}-${outcome}`);
    setFeedbackBanner(null);
    try {
      const res = await api.submitFeedback({
        incident_id: analysis.incident_id,
        fix_title: fixTitle,
        outcome,
        engineer_notes: engineerNotes,
        approve_risky_action: true,
      });
      setFeedbackBanner({
        type: res.memory_retained ? 'success' : 'warning',
        title: `Feedback recorded (${outcome.toUpperCase()}) for ${analysis.incident_id}`,
        message: res.memory_message,
        reflection: res.reflection_updated,
      });
      setEngineerNotes('');
      await loadDashboardData();
    } catch (err) {
      setFeedbackBanner({
        type: 'error',
        title: 'Unable to save feedback',
        message: err.message || 'Unknown error occurred',
      });
    } finally {
      setFeedbackSubmitting('');
    }
  };

  const handleRunDemoStory = async () => {
    setStoryOpen(true);
    setStoryLoading(true);
    setStoryError('');
    try {
      const data = await api.getDemoStory();
      setStoryData(data);
    } catch (err) {
      setStoryError(err.message || 'Failed to execute demo story');
    } finally {
      setStoryLoading(false);
    }
  };

  return (
    <DashboardLayout activeSection={activeView}>
      <div className="space-y-6">
        {/* Top Action & Demo Bar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-3xl border border-borderWarm bg-ivoryCard p-5 shadow-editorial">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <h1 className="text-2xl font-semibold text-inkPrimary font-editorial">
                Incident Response Command Center
              </h1>
              {overview?.synthetic_count > 0 && <SyntheticBadge />}
            </div>
            <p className="text-sm text-inkSecondary">
              Paste an incoming alert, compare <span className="font-semibold">Memory ON</span> vs{' '}
              <span className="font-semibold">Memory OFF</span>, and teach DejaFix with real feedback.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleRunDemoStory}
              className="inline-flex items-center gap-2 rounded-2xl bg-plumBrand px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-plumBrand/90 transition-all"
            >
              <Play className="h-4 w-4" />
              Run Demo Story (INC 1 → 5 → 20)
            </button>
          </div>
        </div>

        {/* C. INCIDENT OVERVIEW CARDS */}
        <section aria-label="Incident overview metrics" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-borderWarm bg-ivoryCard p-5 shadow-editorial">
            <p className="text-xs font-semibold uppercase tracking-wider text-inkMuted">Total Incidents</p>
            <p className="mt-2 text-3xl font-semibold text-inkPrimary font-editorial">
              {overview ? overview.total_incidents : '—'}
            </p>
            <p className="mt-1 text-xs text-inkSecondary">
              Includes {overview?.synthetic_count ?? 20} synthetic demo records
            </p>
          </div>

          <div className="rounded-2xl border border-borderWarm bg-ivoryCard p-5 shadow-editorial">
            <p className="text-xs font-semibold uppercase tracking-wider text-coralBrand">Active Incidents</p>
            <p className="mt-2 text-3xl font-semibold text-coralBrand font-editorial">
              {overview ? overview.active_incidents : '—'}
            </p>
            <p className="mt-1 text-xs text-inkSecondary">Active or investigating triage</p>
          </div>

          <div className="rounded-2xl border border-borderWarm bg-ivoryCard p-5 shadow-editorial">
            <p className="text-xs font-semibold uppercase tracking-wider text-emeraldBrand">Resolved Incidents</p>
            <p className="mt-2 text-3xl font-semibold text-emeraldBrand font-editorial">
              {overview ? overview.resolved_incidents : '—'}
            </p>
            <p className="mt-1 text-xs text-inkSecondary">Verified working resolutions</p>
          </div>

          <div className="rounded-2xl border border-borderWarm bg-ivoryCard p-5 shadow-editorial">
            <p className="text-xs font-semibold uppercase tracking-wider text-plumBrand">Failed Fixes Logged</p>
            <p className="mt-2 text-3xl font-semibold text-plumBrand font-editorial">
              {overview ? overview.failed_fixes : '—'}
            </p>
            <p className="mt-1 text-xs text-inkSecondary">Blocked from repeating by memory</p>
          </div>
        </section>

        {/* MAIN SPLIT WORKSPACE: AI CHAT ASSISTANT + MEMORY PANEL */}
        <div className="grid gap-6 lg:grid-cols-12 items-start">
          {/* LEFT: E. AI CHAT ASSISTANT & F. FAILED-FIX WARNINGS & H. FEEDBACK */}
          <div className="lg:col-span-7 space-y-5">
            <div className="rounded-3xl border border-borderWarm bg-ivoryCard p-5 sm:p-6 shadow-editorial">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <div className="flex items-center gap-2">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-emeraldBrand text-white">
                    <Sparkles className="h-4 w-4" />
                  </span>
                  <div>
                    <h2 className="text-lg font-semibold text-inkPrimary">AI Incident Assistant</h2>
                    <p className="text-xs text-inkMuted">
                      Model: <span className="font-mono">{systemStatus?.groq_model || 'openai/gpt-oss-120b'}</span>
                    </p>
                  </div>
                </div>

                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                    memoryEnabled
                      ? 'bg-emeraldSoft text-emeraldBrand'
                      : 'bg-coralSoft text-coralBrand'
                  }`}
                >
                  <Brain className="h-3.5 w-3.5" />
                  {memoryEnabled ? 'Memory ON — Recalling History' : 'Memory OFF — Stateless Mode'}
                </span>
              </div>

              {/* Preset Alert Pills */}
              <div className="mb-3">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-inkMuted mb-2">
                  Sample Production Alerts
                </p>
                <div className="flex flex-wrap gap-2">
                  {PRESET_ALERTS.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => setAlertInput(preset.text)}
                      className="rounded-xl border border-borderWarm bg-ivoryBrand px-3 py-1.5 text-xs font-medium text-inkSecondary hover:border-emeraldBrand hover:text-emeraldBrand transition-colors"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Alert Input Form */}
              <form onSubmit={(e) => handleAnalyze(e, null, true)} className="space-y-3">
                <label htmlFor="alert-input" className="sr-only">
                  Paste incident alert
                </label>
                <textarea
                  id="alert-input"
                  rows={3}
                  value={alertInput}
                  onChange={(e) => setAlertInput(e.target.value)}
                  placeholder="Paste an alert, e.g. Checkout API returning HTTP 500 errors. Database connection pool exhausted."
                  className="w-full rounded-2xl border border-borderWarm bg-ivoryBrand p-3.5 text-sm text-inkPrimary placeholder:text-inkMuted focus:border-emeraldBrand focus:outline-none focus:ring-2 focus:ring-emeraldBrand/15"
                />
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setMemoryEnabled(!memoryEnabled)}
                    className="text-xs font-medium text-inkSecondary underline decoration-borderWarm underline-offset-4 hover:text-emeraldBrand"
                  >
                    Switch to Memory {memoryEnabled ? 'OFF' : 'ON'} to compare
                  </button>

                  <button
                    type="submit"
                    disabled={analyzing || !alertInput.trim()}
                    className="inline-flex items-center gap-2 rounded-2xl bg-emeraldBrand px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emeraldDark disabled:opacity-50 transition-all"
                  >
                    {analyzing ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Analyzing Alert...
                      </>
                    ) : (
                      <>
                        <Send className="h-4 w-4" />
                        Analyze Incident
                      </>
                    )}
                  </button>
                </div>
              </form>

              {analyzeError && (
                <div className="mt-4 rounded-2xl border border-coralBrand/40 bg-coralSoft p-4 text-sm text-coralBrand">
                  {analyzeError}
                </div>
              )}
            </div>

            {/* Analysis Results */}
            {analysis && (
              <div className="space-y-4">
                {/* Memory OFF notice */}
                {!analysis.memory_enabled && (
                  <div className="rounded-2xl border border-goldBrand/50 bg-goldSoft p-4 flex items-start gap-3">
                    <WifiOff className="h-5 w-5 text-[#9A6B12] shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-semibold text-inkPrimary">
                        Memory is Disabled — Stateless Recommendation Mode
                      </p>
                      <p className="text-xs text-inkSecondary mt-0.5">
                        {analysis.memory_status_message}
                      </p>
                    </div>
                  </div>
                )}

                {/* F. PROMINENT CORAL FAILED-FIX WARNINGS */}
                {analysis.failed_fix_warnings?.length > 0 && (
                  <div className="space-y-2.5" role="alert">
                    {analysis.failed_fix_warnings.map((warn) => (
                      <div
                        key={warn.fix_name}
                        className="rounded-2xl border-2 border-coralBrand bg-coralSoft p-4 sm:p-5 shadow-editorial"
                      >
                        <div className="flex items-start gap-3">
                          <AlertOctagon className="h-6 w-6 text-coralBrand shrink-0 mt-0.5" />
                          <div>
                            <p className="text-xs font-bold uppercase tracking-wider text-coralBrand">
                              Failed-Fix Warning · Verified Evidence
                            </p>
                            <p className="mt-1 text-sm font-semibold text-inkPrimary leading-snug">
                              {warn.message}
                            </p>
                            <div className="mt-2 flex flex-wrap gap-1.5">
                              {warn.supporting_incidents.map((iid) => (
                                <span
                                  key={iid}
                                  className="rounded-md bg-white/80 border border-coralBrand/30 px-2 py-0.5 font-mono text-[11px] font-semibold text-coralBrand"
                                >
                                  {iid}
                                </span>
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Extracted Alert Context & Summary */}
                <div className="rounded-3xl border border-borderWarm bg-ivoryCard p-5 sm:p-6 shadow-editorial">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-borderWarm pb-3 mb-4">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-emeraldBrand bg-emeraldSoft px-2.5 py-1 rounded-lg">
                        {analysis.incident_id}
                      </span>
                      <span className="text-sm font-semibold text-inkPrimary">{analysis.service}</span>
                      <SeverityBadge severity={analysis.severity} />
                    </div>
                    <span className="text-[11px] font-mono text-inkMuted">
                      AI: {analysis.ai_provider === 'groq' ? 'Groq openai/gpt-oss-120b' : 'Deterministic Fallback'}
                    </span>
                  </div>

                  {analysis.ai_warning && (
                    <div className="mb-3 rounded-xl border border-goldBrand/40 bg-goldSoft/60 px-3 py-2 text-xs text-inkSecondary">
                      {analysis.ai_warning}
                    </div>
                  )}

                  <p className="text-sm text-inkPrimary leading-relaxed mb-3">{analysis.summary}</p>

                  <div className="flex flex-wrap gap-1.5">
                    {analysis.symptoms.map((sym, idx) => (
                      <span
                        key={idx}
                        className="rounded-lg border border-borderWarm bg-ivoryBrand px-2.5 py-1 text-xs text-inkSecondary"
                      >
                        {sym}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Feedback Status Banner */}
                {feedbackBanner && (
                  <div
                    className={`rounded-2xl border p-4 text-sm ${
                      feedbackBanner.type === 'error'
                        ? 'border-coralBrand/50 bg-coralSoft text-coralBrand'
                        : feedbackBanner.type === 'warning'
                          ? 'border-goldBrand/50 bg-goldSoft text-inkPrimary'
                          : 'border-emeraldBrand/40 bg-emeraldSoft text-emeraldDark'
                    }`}
                  >
                    <p className="font-semibold">{feedbackBanner.title}</p>
                    <p className="text-xs mt-1">{feedbackBanner.message}</p>
                    {feedbackBanner.reflection && (
                      <p className="text-xs mt-1 font-medium">{feedbackBanner.reflection}</p>
                    )}
                  </div>
                )}

                {/* Ranked Recommendations + Worked / Failed Feedback Buttons */}
                <div className="rounded-3xl border border-borderWarm bg-ivoryCard p-5 sm:p-6 shadow-editorial space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <h3 className="text-lg font-semibold text-inkPrimary">
                      Ranked Troubleshooting Recommendations
                    </h3>
                    <input
                      type="text"
                      value={engineerNotes}
                      onChange={(e) => setEngineerNotes(e.target.value)}
                      placeholder="Optional engineer note before clicking Worked/Failed..."
                      className="sm:w-72 rounded-xl border border-borderWarm bg-ivoryBrand px-3 py-1.5 text-xs text-inkPrimary placeholder:text-inkMuted focus:border-emeraldBrand focus:outline-none"
                    />
                  </div>

                  <div className="space-y-4">
                    {analysis.recommendations.map((rec) => (
                      <div
                        key={rec.rank}
                        className="rounded-2xl border border-borderWarm bg-ivoryBrand p-4 sm:p-5 transition-all"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3 mb-2">
                          <div className="flex items-center gap-2.5">
                            <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emeraldBrand text-xs font-bold text-white">
                              #{rec.rank}
                            </span>
                            <h4 className="text-sm sm:text-base font-semibold text-inkPrimary">
                              {rec.title}
                            </h4>
                          </div>

                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                              rec.evidence_type === 'historical_evidence'
                                ? 'bg-emeraldSoft text-emeraldBrand'
                                : 'bg-plumSoft text-plumBrand'
                            }`}
                          >
                            {rec.evidence_type === 'historical_evidence'
                              ? 'Historical Evidence'
                              : 'General Suggestion'}
                          </span>
                        </div>

                        <p className="text-xs sm:text-sm text-inkSecondary leading-relaxed mb-3">
                          {rec.rationale}
                        </p>

                        {rec.action_steps?.length > 0 && (
                          <ul className="mb-3 space-y-1 text-xs text-inkSecondary list-disc list-inside">
                            {rec.action_steps.map((step, i) => (
                              <li key={i}>{step}</li>
                            ))}
                          </ul>
                        )}

                        {rec.requires_human_approval && (
                          <div className="mb-3 inline-flex items-center gap-1.5 rounded-lg border border-goldBrand/50 bg-goldSoft px-2.5 py-1 text-[11px] font-semibold text-[#9A6B12]">
                            <ShieldAlert className="h-3.5 w-3.5" />
                            Human Approval Required: {rec.risk_note || 'Review before executing in production.'}
                          </div>
                        )}

                        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-borderWarm">
                          <div className="flex flex-wrap items-center gap-1.5 text-xs">
                            {rec.supporting_incidents?.length > 0 ? (
                              <>
                                <span className="text-inkMuted">Supporting:</span>
                                {rec.supporting_incidents.map((iid) => (
                                  <span
                                    key={iid}
                                    className="rounded bg-emeraldSoft px-2 py-0.5 font-mono text-[11px] font-semibold text-emeraldBrand"
                                  >
                                    {iid}
                                  </span>
                                ))}
                              </>
                            ) : (
                              <span className="text-inkMuted text-[11px]">
                                Based on current symptoms (no historical citation)
                              </span>
                            )}
                          </div>

                          {/* H. WORKED / FAILED FEEDBACK BUTTONS */}
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              disabled={Boolean(feedbackSubmitting)}
                              onClick={() => handleFeedback(rec.title, 'worked')}
                              className="inline-flex items-center gap-1.5 rounded-xl border border-emeraldBrand/40 bg-emeraldSoft px-3 py-1.5 text-xs font-semibold text-emeraldBrand hover:bg-emeraldBrand hover:text-white transition-colors disabled:opacity-50"
                            >
                              <ThumbsUp className="h-3.5 w-3.5" />
                              Worked
                            </button>
                            <button
                              type="button"
                              disabled={Boolean(feedbackSubmitting)}
                              onClick={() => handleFeedback(rec.title, 'failed')}
                              className="inline-flex items-center gap-1.5 rounded-xl border border-coralBrand/40 bg-coralSoft px-3 py-1.5 text-xs font-semibold text-coralBrand hover:bg-coralBrand hover:text-white transition-colors disabled:opacity-50"
                            >
                              <ThumbsDown className="h-3.5 w-3.5" />
                              Failed
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {!analysis && !analyzing && (
              <div className="rounded-3xl border border-dashed border-borderWarm bg-ivoryCard/70 p-8 text-center">
                <Brain className="mx-auto h-9 w-9 text-emeraldBrand mb-3" />
                <h3 className="text-base font-semibold text-inkPrimary">
                  Ready to triage your next alert
                </h3>
                <p className="mt-1 text-sm text-inkSecondary max-w-md mx-auto">
                  Click <span className="font-semibold">Analyze Incident</span> above to test how DejaFix recalls
                  historical incidents, warns against failed fixes, and learns from your feedback.
                </p>
              </div>
            )}
          </div>

          {/* RIGHT: G. MEMORY PANEL */}
          <aside className="lg:col-span-5 space-y-5">
            <div className="rounded-3xl border border-borderWarm bg-ivoryCard p-5 sm:p-6 shadow-editorial">
              <div className="flex items-center justify-between border-b border-borderWarm pb-3 mb-4">
                <div className="flex items-center gap-2">
                  <Database className="h-5 w-5 text-emeraldBrand" />
                  <h2 className="text-lg font-semibold text-inkPrimary">Hindsight Memory Panel</h2>
                </div>
                {analysis && (
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      analysis.memory_provider === 'hindsight_cloud'
                        ? 'bg-emeraldSoft text-emeraldBrand'
                        : analysis.memory_provider === 'disabled'
                          ? 'bg-borderWarm text-inkSecondary'
                          : analysis.memory_provider === 'unavailable'
                            ? 'bg-coralSoft text-coralBrand'
                            : 'bg-goldSoft text-[#9A6B12]'
                    }`}
                  >
                    {analysis.memory_provider === 'hindsight_cloud'
                      ? 'Hindsight Cloud'
                      : analysis.memory_provider === 'disabled'
                        ? 'Memory OFF'
                        : analysis.memory_provider === 'unavailable'
                          ? 'Unavailable'
                          : 'Local Dev Fallback'}
                  </span>
                )}
              </div>

              {!analysis ? (
                <p className="text-sm text-inkSecondary leading-relaxed">
                  Recalled incident IDs, relevance scores, prior root causes, successful &amp; failed
                  fixes, and Hindsight <span className="font-mono">reflect()</span> lessons will appear here
                  after analyzing an alert.
                </p>
              ) : (
                <div className="space-y-4">
                  <p className="text-xs text-inkMuted leading-relaxed">
                    {analysis.memory_status_message}
                  </p>

                  {analysis.no_similar_history_message && (
                    <div className="rounded-2xl border border-borderWarm bg-ivoryBrand p-4 text-sm text-inkSecondary">
                      {analysis.no_similar_history_message}
                    </div>
                  )}

                  {analysis.reflection_summary && (
                    <div className="rounded-2xl border border-plumBrand/25 bg-plumSoft/60 p-4">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-plumBrand mb-1">
                        Hindsight reflect() Synthesis
                      </p>
                      <p className="text-xs sm:text-sm text-inkPrimary leading-relaxed">
                        {analysis.reflection_summary}
                      </p>
                    </div>
                  )}

                  {analysis.recalled_incidents?.map((item) => (
                    <div
                      key={item.incident_id}
                      className="rounded-2xl border border-borderWarm bg-ivoryBrand p-4 space-y-2.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold text-emeraldBrand bg-emeraldSoft px-2 py-0.5 rounded">
                            {item.incident_id}
                          </span>
                          <span className="text-xs font-semibold text-inkPrimary">{item.service}</span>
                          {item.is_synthetic && <SyntheticBadge />}
                        </div>
                        {item.relevance_score !== null && item.relevance_score !== undefined && (
                          <span className="font-mono text-[11px] text-inkMuted">
                            Relevance: {Math.round(item.relevance_score * 100)}%
                          </span>
                        )}
                      </div>

                      <p className="text-[11px] text-inkSecondary italic">{item.why_recalled}</p>

                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-inkMuted">
                          Previous Root Cause
                        </p>
                        <p className="text-xs text-inkPrimary mt-0.5">{item.root_cause}</p>
                      </div>

                      {item.successful_fixes?.length > 0 && (
                        <div>
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-emeraldBrand">
                            Successful Fixes
                          </p>
                          <ul className="mt-0.5 space-y-1">
                            {item.successful_fixes.map((sf, idx) => (
                              <li key={idx} className="flex items-start gap-1.5 text-xs text-inkPrimary">
                                <CheckCircle2 className="h-3.5 w-3.5 text-emeraldBrand shrink-0 mt-0.5" />
                                <span>{sf}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {item.failed_fixes?.length > 0 && (
                        <div>
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-coralBrand">
                            Failed Fixes
                          </p>
                          <ul className="mt-0.5 space-y-1">
                            {item.failed_fixes.map((ff, idx) => (
                              <li key={idx} className="flex items-start gap-1.5 text-xs text-coralBrand">
                                <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                                <span>{ff}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {item.lessons_learned && (
                        <div className="border-t border-borderWarm pt-2">
                          <p className="text-[11px] font-semibold text-inkMuted">Lesson Learned</p>
                          <p className="text-xs text-inkSecondary mt-0.5">{item.lessons_learned}</p>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </aside>
        </div>

        {/* D. RECENT INCIDENT LIST */}
        <section className="rounded-3xl border border-borderWarm bg-ivoryCard p-5 sm:p-6 shadow-editorial">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-lg font-semibold text-inkPrimary">Recent Incident Stream</h2>
              <p className="text-xs text-inkMuted">
                Click any incident alert to load it into the AI Assistant.
              </p>
            </div>
            <Link
              to="/history"
              className="text-xs font-semibold text-emeraldBrand hover:underline"
            >
              View Full Incident History →
            </Link>
          </div>

          {loadingList ? (
            <div className="py-8 text-center text-sm text-inkMuted">Loading incidents...</div>
          ) : incidents.length === 0 ? (
            <div className="py-8 text-center text-sm text-inkMuted">No incidents found.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-borderWarm text-[11px] uppercase tracking-wider text-inkMuted">
                    <th className="py-2.5 pr-4">Incident ID</th>
                    <th className="py-2.5 pr-4">Service</th>
                    <th className="py-2.5 pr-4">Severity</th>
                    <th className="py-2.5 pr-4">Status</th>
                    <th className="py-2.5 pr-4">Timestamp</th>
                    <th className="py-2.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-borderWarm/60">
                  {incidents.slice(0, 8).map((inc) => (
                    <tr key={inc.incident_id} className="hover:bg-ivoryBrand/70 transition-colors">
                      <td className="py-3 pr-4 font-mono text-xs font-semibold text-emeraldBrand whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <span>{inc.incident_id}</span>
                          {inc.is_synthetic && <SyntheticBadge />}
                        </div>
                      </td>
                      <td className="py-3 pr-4 font-medium text-inkPrimary whitespace-nowrap">
                        {inc.service}
                      </td>
                      <td className="py-3 pr-4 whitespace-nowrap">
                        <SeverityBadge severity={inc.severity} />
                      </td>
                      <td className="py-3 pr-4 whitespace-nowrap">
                        <StatusBadge status={inc.status} />
                      </td>
                      <td className="py-3 pr-4 text-xs text-inkMuted whitespace-nowrap font-mono">
                        {new Date(inc.created_at).toLocaleString()}
                      </td>
                      <td className="py-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => {
                            setAlertInput(inc.alert_text);
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                          className="rounded-lg border border-borderWarm px-2.5 py-1 text-xs font-medium text-inkSecondary hover:border-emeraldBrand hover:text-emeraldBrand"
                        >
                          Load Alert
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      <DemoStoryModal
        open={storyOpen}
        onClose={() => setStoryOpen(false)}
        storyData={storyData}
        loading={storyLoading}
        error={storyError}
      />
    </DashboardLayout>
  );
}
