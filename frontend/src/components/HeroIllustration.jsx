import React from 'react';
import { AlertTriangle, CheckCircle2, Database, Sparkles, History } from 'lucide-react';

export function HeroIllustration() {
  return (
    <div className="relative mx-auto w-full max-w-xl">
      {/* Subtle warm editorial backdrop */}
      <div className="absolute -inset-4 rounded-3xl bg-gradient-to-br from-emeraldSoft/70 via-goldSoft/40 to-plumSoft/50 blur-xl opacity-80" />

      <div className="relative rounded-3xl border border-borderWarm bg-ivoryCard p-6 shadow-elevated">
        {/* Top bar of the visual card */}
        <div className="flex items-center justify-between border-b border-borderWarm pb-4 mb-5">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-emeraldBrand text-white">
              <History className="h-4 w-4" />
            </span>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-inkMuted">
                Hindsight Memory Bank
              </p>
              <p className="text-sm font-semibold text-inkPrimary">
                Core Infrastructure SRE
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emeraldSoft px-3 py-1 text-xs font-semibold text-emeraldBrand">
            <span className="h-2 w-2 rounded-full bg-emeraldBrand animate-pulse" />
            Memory ON
          </span>
        </div>

        {/* Incoming Alert Node */}
        <div className="rounded-2xl border border-borderWarm bg-ivoryBrand p-4 mb-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1 rounded-md bg-coralSoft px-2 py-0.5 text-[11px] font-semibold text-coralBrand mb-1.5">
                INCOMING ALERT · INC-020
              </span>
              <p className="text-sm font-medium text-inkPrimary">
                &ldquo;Checkout API returning HTTP 500 errors. Database connection pool exhausted.&rdquo;
              </p>
            </div>
          </div>
        </div>

        {/* Connecting SVG memory threads */}
        <div className="my-2 flex justify-center">
          <svg width="260" height="44" viewBox="0 0 260 44" fill="none" aria-hidden="true">
            <path
              d="M130 2 C130 18, 45 14, 45 40"
              stroke="#0F6B5C"
              strokeWidth="2"
              strokeDasharray="4 4"
            />
            <path
              d="M130 2 C130 22, 130 22, 130 40"
              stroke="#C8553D"
              strokeWidth="2"
            />
            <path
              d="M130 2 C130 18, 215 14, 215 40"
              stroke="#E8B04B"
              strokeWidth="2"
              strokeDasharray="4 4"
            />
            <circle cx="130" cy="4" r="4" fill="#0F6B5C" />
            <circle cx="45" cy="40" r="3.5" fill="#0F6B5C" />
            <circle cx="130" cy="40" r="3.5" fill="#C8553D" />
            <circle cx="215" cy="40" r="3.5" fill="#E8B04B" />
          </svg>
        </div>

        {/* 3 Memory Cards: Recalled, Warned, Recommended */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="rounded-2xl border border-emeraldBrand/25 bg-emeraldSoft/55 p-3.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-emeraldBrand mb-1">
              <Database className="h-3.5 w-3.5" />
              Recalled
            </div>
            <p className="text-xs font-semibold text-inkPrimary">INC-001 &amp; INC-005</p>
            <p className="text-[11px] text-inkSecondary mt-1 leading-snug">
              Matched checkout-api pool saturation pattern.
            </p>
          </div>

          <div className="rounded-2xl border border-coralBrand/35 bg-coralSoft/80 p-3.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-coralBrand mb-1">
              <AlertTriangle className="h-3.5 w-3.5" />
              Blocked Fix
            </div>
            <p className="text-xs font-semibold text-inkPrimary">Pod Restart Failed 2x</p>
            <p className="text-[11px] text-inkSecondary mt-1 leading-snug">
              Restarting pods leaves leaked DB sessions open.
            </p>
          </div>

          <div className="rounded-2xl border border-goldBrand/40 bg-goldSoft/80 p-3.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-plumBrand mb-1">
              <Sparkles className="h-3.5 w-3.5" />
              Ranked #1 Fix
            </div>
            <p className="text-xs font-semibold text-inkPrimary">Inspect PgBouncer</p>
            <p className="text-[11px] text-inkSecondary mt-1 leading-snug">
              Terminate idle-in-transaction sessions first.
            </p>
          </div>
        </div>

        {/* Bottom feedback loop pill */}
        <div className="mt-4 flex items-center justify-between rounded-xl border border-borderWarm bg-ivoryBrand px-3.5 py-2.5 text-xs">
          <span className="flex items-center gap-2 text-inkSecondary font-medium">
            <CheckCircle2 className="h-4 w-4 text-emeraldBrand" />
            Outcome retained to Hindsight via feedback loop
          </span>
          <span className="font-mono text-[11px] text-plumBrand font-semibold">retain() → reflect()</span>
        </div>
      </div>
    </div>
  );
}
