import React, { useState } from 'react';
import { Brain, CheckCircle2, Database, KeyRound, RefreshCw, ShieldCheck } from 'lucide-react';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { useAppContext } from '../hooks/useAppContext';
import { api } from '../services/api';

export function SettingsPage() {
  const { memoryEnabled, setMemoryEnabled, systemStatus, refreshStatus } = useAppContext();
  const [seeding, setSeeding] = useState(false);
  const [seedMessage, setSeedMessage] = useState('');

  const handleReseed = async (reset = false) => {
    setSeeding(true);
    setSeedMessage('');
    try {
      const res = await api.seedDatabase(reset);
      setSeedMessage(
        `Seed verified: ${res.inserted} inserted, ${res.skipped} already present (20 synthetic demo records).`
      );
      await refreshStatus();
    } catch (err) {
      setSeedMessage(`Error: ${err.message}`);
    } finally {
      setSeeding(false);
    }
  };

  return (
    <DashboardLayout activeSection="settings">
      <div className="space-y-6 max-w-4xl">
        <div className="rounded-3xl border border-borderWarm bg-ivoryCard p-6 shadow-editorial">
          <h1 className="text-2xl font-semibold text-inkPrimary font-editorial">
            Workspace &amp; Integration Settings
          </h1>
          <p className="mt-1 text-sm text-inkSecondary">
            Inspect backend connectivity, memory bank assignment, and demonstration dataset state. API keys live strictly in backend <span className="font-mono">.env</span> variables and are never exposed to the browser.
          </p>
        </div>

        {/* Memory Toggle Card */}
        <div className="rounded-3xl border border-borderWarm bg-ivoryCard p-6 shadow-editorial flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emeraldSoft text-emeraldBrand">
              <Brain className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-inkPrimary">Hindsight Long-Term Memory</h2>
              <p className="text-xs text-inkSecondary mt-0.5 max-w-lg">
                Toggle Memory OFF to compare stateless recommendations against Hindsight-powered historical recall and failed-fix warnings.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMemoryEnabled(!memoryEnabled)}
            className={`rounded-2xl px-4 py-2 text-xs font-semibold transition-colors ${
              memoryEnabled
                ? 'bg-emeraldBrand text-white'
                : 'bg-coralSoft text-coralBrand border border-coralBrand/30'
            }`}
          >
            {memoryEnabled ? 'Memory ON' : 'Memory OFF'}
          </button>
        </div>

        {/* Integration Status Grid */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-borderWarm bg-ivoryCard p-5 shadow-editorial space-y-2">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 text-sm font-semibold text-inkPrimary">
                <KeyRound className="h-4 w-4 text-emeraldBrand" />
                Groq AI Engine
              </span>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                  systemStatus?.groq_configured
                    ? 'bg-emeraldSoft text-emeraldBrand'
                    : 'bg-goldSoft text-[#9A6B12]'
                }`}
              >
                {systemStatus?.groq_configured ? 'Configured' : 'Fallback Mode'}
              </span>
            </div>
            <p className="text-xs text-inkSecondary">
              Model: <span className="font-mono">{systemStatus?.groq_model || 'openai/gpt-oss-120b'}</span>
            </p>
            <p className="text-[11px] text-inkMuted">
              Set <span className="font-mono">GROQ_API_KEY</span> in backend <span className="font-mono">.env</span> to enable live LLM synthesis.
            </p>
          </div>

          <div className="rounded-2xl border border-borderWarm bg-ivoryCard p-5 shadow-editorial space-y-2">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 text-sm font-semibold text-inkPrimary">
                <Database className="h-4 w-4 text-plumBrand" />
                Hindsight Cloud Memory
              </span>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                  systemStatus?.hindsight_reachable
                    ? 'bg-emeraldSoft text-emeraldBrand'
                    : 'bg-goldSoft text-[#9A6B12]'
                }`}
              >
                {systemStatus?.hindsight_reachable
                  ? 'Connected'
                  : systemStatus?.local_fallback_enabled
                    ? 'Local Dev Fallback'
                    : 'Unavailable'}
              </span>
            </div>
            <p className="text-xs text-inkSecondary">
              Bank ID: <span className="font-mono">{systemStatus?.memory_bank_id || 'dejafix-core-infra-sre'}</span>
            </p>
            <p className="text-[11px] text-inkMuted">
              Endpoint: <span className="font-mono">{systemStatus?.hindsight_base_url || 'https://api.hindsight.vectorize.io'}</span>
            </p>
          </div>
        </div>

        {/* Seed Control */}
        <div className="rounded-3xl border border-borderWarm bg-ivoryCard p-6 shadow-editorial space-y-4">
          <div className="flex items-start gap-3">
            <div className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-plumSoft text-plumBrand">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-inkPrimary">Synthetic Seed Dataset (20 Incidents)</h2>
              <p className="text-xs text-inkSecondary mt-0.5">
                Seeding is idempotent—running it verifies all 20 synthetic demonstration incidents exist without duplicating rows.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              disabled={seeding}
              onClick={() => handleReseed(false)}
              className="inline-flex items-center gap-2 rounded-xl bg-emeraldBrand px-4 py-2 text-xs font-semibold text-white hover:bg-emeraldDark disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${seeding ? 'animate-spin' : ''}`} />
              Verify / Seed 20 Synthetic Incidents
            </button>
            <button
              type="button"
              disabled={seeding}
              onClick={() => handleReseed(true)}
              className="inline-flex items-center gap-2 rounded-xl border border-borderWarm px-4 py-2 text-xs font-semibold text-inkSecondary hover:border-coralBrand hover:text-coralBrand disabled:opacity-50"
            >
              Reset Synthetic Records to Baseline
            </button>
          </div>

          {seedMessage && (
            <div className="flex items-center gap-2 rounded-xl bg-emeraldSoft px-3.5 py-2.5 text-xs font-medium text-emeraldDark">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              {seedMessage}
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
