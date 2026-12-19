import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Brain,
  CheckCircle2,
  Clock,
  Database,
  GitBranch,
  Layers,
  ListOrdered,
  RefreshCw,
  ServerCrash,
  ShieldAlert,
  Sparkles,
  Users,
  Wrench,
  XCircle,
} from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { HeroIllustration } from '../components/HeroIllustration';

const PROBLEMS = [
  {
    icon: Brain,
    title: 'Knowledge gets lost',
    desc: 'Postmortems sit buried in Slack threads and wikis while on-call engineers rotate every week.',
  },
  {
    icon: RefreshCw,
    title: 'Failed fixes get repeated',
    desc: 'Teams try the same pod restarts or timeout bumps during outages even though they failed twice before.',
  },
  {
    icon: ServerCrash,
    title: 'Stateless chatbots forget',
    desc: 'Standard LLM chats start from zero on every alert and suggest generic textbook steps.',
  },
  {
    icon: Clock,
    title: 'Downtime increases',
    desc: 'Every wasted troubleshooting loop extends MTTR and drains engineering focus during critical incidents.',
  },
];

const HOW_STEPS = [
  {
    id: 'recall',
    step: '01',
    verb: 'Recall',
    api: 'hindsight.recall()',
    color: 'emerald',
    title: 'Retrieve relevant production history',
    desc: 'When an alert arrives, DejaFix extracts the service and symptoms, then queries your team’s Hindsight memory bank using hybrid semantic, keyword, entity, and temporal retrieval.',
    detail: 'Matches prior incidents like INC-001 and INC-005 on checkout-api even when phrasing differs.',
  },
  {
    id: 'warn',
    step: '02',
    verb: 'Warn',
    api: 'failed_fix_warnings',
    color: 'coral',
    title: 'Block previously failed troubleshooting steps',
    desc: 'Before an engineer wastes 20 minutes restarting pods or scaling replicas, DejaFix inspects stored historical outcomes and surfaces an unmistakable coral warning backed by real incident IDs.',
    detail: 'Only emits warnings verified against actual stored failure records—never fabricated.',
  },
  {
    id: 'learn',
    step: '03',
    verb: 'Learn',
    api: 'retain() → reflect()',
    color: 'gold',
    title: 'Turn every engineer action into team memory',
    desc: 'One click on Worked or Failed updates the incident record, retains the outcome into Hindsight Cloud, and refines future reflections so the entire team gets smarter.',
    detail: 'What took 3 engineers to discover in Incident 1 guides Incident 20 in under 10 seconds.',
  },
];

const FEATURES = [
  {
    icon: Database,
    title: 'Incident memory',
    desc: 'One dedicated Hindsight memory bank per team captures alerts, root causes, and outcomes.',
  },
  {
    icon: Layers,
    title: 'Similar incident retrieval',
    desc: 'Surface relevant historical incidents with transparent relevance context and why each matched.',
  },
  {
    icon: ShieldAlert,
    title: 'Failed-fix detection',
    desc: 'Prominent coral warnings highlight actions that previously failed on similar outages.',
  },
  {
    icon: ListOrdered,
    title: 'Ranked recommendations',
    desc: 'Groq (openai/gpt-oss-120b) ranks fixes and separates historical evidence from general ideas.',
  },
  {
    icon: Sparkles,
    title: 'Feedback learning',
    desc: 'Worked and Failed buttons close the loop and immediately retain lessons via Hindsight.',
  },
  {
    icon: Users,
    title: 'Team knowledge retention',
    desc: 'Preserve hard-won operational wisdom across on-call rotations and new team hires.',
  },
];

const USE_CASES = [
  {
    icon: GitBranch,
    role: 'DevOps teams',
    desc: 'Catch deployment config mistakes, readiness probe mismatches, and rollback triggers immediately.',
  },
  {
    icon: Wrench,
    role: 'SRE engineers',
    desc: 'Prevent repeating ineffective restarts during connection pool exhaustion or memory leaks.',
  },
  {
    icon: Layers,
    role: 'SaaS companies',
    desc: 'Protect uptime and SLA budgets by accelerating triage for checkout, auth, and payment APIs.',
  },
  {
    icon: Users,
    role: 'IT support teams',
    desc: 'Empower Tier-1 responders with institutional memory from senior engineers on day one.',
  },
];

export function LandingPage() {
  const [activeStep, setActiveStep] = useState('recall');
  const [comparisonMode, setComparisonMode] = useState('on');

  const currentStep = HOW_STEPS.find((s) => s.id === activeStep) || HOW_STEPS[0];

  return (
    <div className="min-h-screen bg-ivoryBrand text-inkPrimary flex flex-col">
      <Navbar />

      <main className="flex-1">
        {/* HERO SECTION */}
        <section className="relative overflow-hidden border-b border-borderWarm/70">
          <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
            <div className="grid items-center gap-12 lg:grid-cols-12">
              <div className="lg:col-span-6 space-y-7">
                <div className="inline-flex items-center gap-2 rounded-full border border-emeraldBrand/25 bg-emeraldSoft/80 px-3.5 py-1.5 text-xs font-semibold text-emeraldBrand">
                  <Sparkles className="h-3.5 w-3.5" />
                  AI Agents That Learn Using Hindsight
                </div>

                <h1 className="text-4xl font-semibold tracking-tight text-inkPrimary sm:text-5xl lg:text-6xl leading-[1.08]">
                  Stop Repeating Failed Fixes.
                </h1>

                <p className="max-w-xl text-base sm:text-lg leading-relaxed text-inkSecondary">
                  DejaFix is the incident response agent that remembers every production outage,
                  recalls similar past incidents, warns engineers away from previously failed
                  fixes, and improves every recommendation through live feedback.
                </p>

                <div className="flex flex-wrap items-center gap-4 pt-1">
                  <Link
                    to="/demo"
                    className="inline-flex items-center gap-2 rounded-2xl bg-emeraldBrand px-6 py-3.5 text-sm font-semibold text-white shadow-editorial hover:bg-emeraldDark transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-emeraldBrand focus-visible:ring-offset-2"
                  >
                    Try Live Demo
                    <ArrowRight className="h-4 w-4" />
                  </Link>

                  <a
                    href="#how-it-works"
                    className="inline-flex items-center gap-2 rounded-2xl border border-borderWarm bg-ivoryCard px-6 py-3.5 text-sm font-semibold text-inkPrimary hover:border-emeraldBrand/40 hover:bg-emeraldSoft/30 transition-all"
                  >
                    Explore How It Works
                  </a>
                </div>

                <div className="flex flex-wrap items-center gap-6 pt-2 text-xs font-medium text-inkMuted">
                  <span className="flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-emeraldBrand" />
                    60-second interactive demo story
                  </span>
                  <span className="flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-emeraldBrand" />
                    Hindsight retain(), recall() &amp; reflect()
                  </span>
                  <span className="flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-emeraldBrand" />
                    Groq openai/gpt-oss-120b
                  </span>
                </div>
              </div>

              <div className="lg:col-span-6">
                <HeroIllustration />
              </div>
            </div>
          </div>
        </section>

        {/* PROBLEM SECTION */}
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
          <div className="max-w-2xl mb-10">
            <p className="text-xs font-semibold uppercase tracking-widest text-coralBrand mb-2">
              The Incident Groundhog Day
            </p>
            <h2 className="text-3xl font-semibold tracking-tight text-inkPrimary sm:text-4xl">
              Why production outages still take too long to resolve
            </h2>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {PROBLEMS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-2xl border border-borderWarm bg-ivoryCard p-6 shadow-editorial transition-transform duration-200 hover:-translate-y-0.5"
                >
                  <div className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-coralSoft text-coralBrand">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-base font-semibold text-inkPrimary mb-2">{item.title}</h3>
                  <p className="text-sm leading-relaxed text-inkSecondary">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* HOW DEJAFIX WORKS */}
        <section id="how-it-works" className="border-y border-borderWarm bg-ivoryCard py-16 sm:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mb-12">
              <p className="text-xs font-semibold uppercase tracking-widest text-emeraldBrand mb-2">
                How DejaFix Works
              </p>
              <h2 className="text-3xl font-semibold tracking-tight text-inkPrimary sm:text-4xl">
                Recall. Warn. Learn.
              </h2>
              <p className="mt-3 text-base text-inkSecondary">
                Every alert flows through a closed-loop memory architecture backed by Hindsight Cloud and Groq.
              </p>
            </div>

            <div className="grid gap-8 lg:grid-cols-12 items-start">
              {/* Interactive Step Buttons */}
              <div className="lg:col-span-5 space-y-3">
                {HOW_STEPS.map((step) => {
                  const isActive = step.id === activeStep;
                  return (
                    <button
                      key={step.id}
                      type="button"
                      onClick={() => setActiveStep(step.id)}
                      className={`w-full text-left rounded-2xl border p-5 transition-all ${
                        isActive
                          ? 'border-emeraldBrand bg-emeraldSoft/45 shadow-editorial'
                          : 'border-borderWarm bg-ivoryBrand hover:border-emeraldBrand/40'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1.5">
                        <div className="flex items-center gap-2.5">
                          <span className="font-mono text-xs font-bold text-inkMuted">
                            {step.step}
                          </span>
                          <span className="text-lg font-semibold text-inkPrimary">{step.verb}</span>
                        </div>
                        <span className="font-mono text-[11px] rounded-md bg-ivoryCard border border-borderWarm px-2 py-0.5 text-plumBrand">
                          {step.api}
                        </span>
                      </div>
                      <p className="text-sm text-inkSecondary">{step.title}</p>
                    </button>
                  );
                })}
              </div>

              {/* Active Step Visual Card */}
              <div className="lg:col-span-7 rounded-3xl border border-borderWarm bg-ivoryBrand p-7 sm:p-9 shadow-editorial">
                <div className="flex items-center justify-between border-b border-borderWarm pb-4 mb-6">
                  <span className="font-mono text-xs font-semibold uppercase tracking-wider text-emeraldBrand">
                    Step {currentStep.step} — {currentStep.verb}
                  </span>
                  <span className="rounded-full bg-plumSoft px-3 py-1 font-mono text-xs font-semibold text-plumBrand">
                    {currentStep.api}
                  </span>
                </div>

                <h3 className="text-2xl font-semibold text-inkPrimary mb-3 font-editorial">
                  {currentStep.title}
                </h3>
                <p className="text-base leading-relaxed text-inkSecondary mb-6">
                  {currentStep.desc}
                </p>

                <div className="rounded-2xl border border-borderWarm bg-ivoryCard p-5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-inkMuted mb-2">
                    In Action
                  </p>
                  <p className="text-sm font-medium text-inkPrimary leading-relaxed">
                    {currentStep.detail}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* MEMORY OFF VS MEMORY ON COMPARISON */}
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-widest text-plumBrand mb-2">
                Side-by-Side Proof
              </p>
              <h2 className="text-3xl font-semibold tracking-tight text-inkPrimary sm:text-4xl">
                Memory OFF vs. Memory ON
              </h2>
              <p className="mt-2 text-base text-inkSecondary">
                See how the exact same alert (&ldquo;Checkout API returning HTTP 500 errors. Database connection pool exhausted.&rdquo;) behaves with and without Hindsight memory.
              </p>
            </div>

            <div className="inline-flex rounded-xl border border-borderWarm bg-ivoryCard p-1 self-start">
              <button
                type="button"
                onClick={() => setComparisonMode('off')}
                className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
                  comparisonMode === 'off'
                    ? 'bg-coralBrand text-white'
                    : 'text-inkSecondary hover:text-inkPrimary'
                }`}
              >
                Memory OFF
              </button>
              <button
                type="button"
                onClick={() => setComparisonMode('on')}
                className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
                  comparisonMode === 'on'
                    ? 'bg-emeraldBrand text-white'
                    : 'text-inkSecondary hover:text-inkPrimary'
                }`}
              >
                Memory ON
              </button>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            {/* Memory OFF Card */}
            <div
              className={`rounded-3xl border p-7 transition-all ${
                comparisonMode === 'off'
                  ? 'border-coralBrand bg-ivoryCard shadow-elevated ring-2 ring-coralBrand/15'
                  : 'border-borderWarm bg-ivoryCard/70 opacity-85'
              }`}
            >
              <div className="flex items-center justify-between mb-5">
                <span className="inline-flex items-center gap-2 rounded-full bg-coralSoft px-3 py-1 text-xs font-semibold text-coralBrand">
                  <XCircle className="h-3.5 w-3.5" />
                  Memory OFF (Stateless Chatbot)
                </span>
                <span className="text-xs font-mono text-inkMuted">0 incidents recalled</span>
              </div>

              <div className="space-y-4 text-sm">
                <div className="rounded-xl border border-borderWarm bg-ivoryBrand p-4">
                  <p className="font-semibold text-inkPrimary mb-1">Generic #1 Suggestion</p>
                  <p className="text-inkSecondary">
                    &ldquo;Restart the checkout-api service pods and check service health.&rdquo;
                  </p>
                </div>
                <div className="rounded-xl border border-dashed border-coralBrand/40 bg-coralSoft/40 p-4 text-coralBrand text-xs font-medium">
                  No warning shown — engineer repeats a pod restart that already failed twice in INC-001 and INC-005.
                </div>
              </div>
            </div>

            {/* Memory ON Card */}
            <div
              className={`rounded-3xl border p-7 transition-all ${
                comparisonMode === 'on'
                  ? 'border-emeraldBrand bg-ivoryCard shadow-elevated ring-2 ring-emeraldBrand/15'
                  : 'border-borderWarm bg-ivoryCard/70 opacity-85'
              }`}
            >
              <div className="flex items-center justify-between mb-5">
                <span className="inline-flex items-center gap-2 rounded-full bg-emeraldSoft px-3 py-1 text-xs font-semibold text-emeraldBrand">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Memory ON (DejaFix + Hindsight)
                </span>
                <span className="text-xs font-mono text-emeraldBrand font-semibold">INC-001, INC-005 recalled</span>
              </div>

              <div className="space-y-4 text-sm">
                <div className="rounded-xl border border-coralBrand/40 bg-coralSoft p-4">
                  <div className="flex items-center gap-2 font-semibold text-coralBrand mb-1">
                    <AlertTriangle className="h-4 w-4 shrink-0" />
                    WARNING: Failed Fix Blocked
                  </div>
                  <p className="text-xs text-inkPrimary leading-relaxed">
                    Restarting the checkout service failed in two similar previous incidents (INC-001, INC-005). Investigate database connection pool exhaustion first.
                  </p>
                </div>

                <div className="rounded-xl border border-emeraldBrand/30 bg-emeraldSoft/45 p-4">
                  <p className="font-semibold text-inkPrimary mb-1">Evidence-Backed #1 Fix</p>
                  <p className="text-inkSecondary">
                    Route checkout-api through PgBouncer transaction pooling and terminate stuck idle-in-transaction PostgreSQL sessions.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* FEATURES SECTION */}
        <section id="features" className="border-t border-borderWarm bg-ivoryCard py-16 sm:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mb-12">
              <p className="text-xs font-semibold uppercase tracking-widest text-emeraldBrand mb-2">
                Core Capabilities
              </p>
              <h2 className="text-3xl font-semibold tracking-tight text-inkPrimary sm:text-4xl">
                Built for real incident response workflows
              </h2>
            </div>

            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map((feat) => {
                const Icon = feat.icon;
                return (
                  <div
                    key={feat.title}
                    className="rounded-2xl border border-borderWarm bg-ivoryBrand p-6 shadow-editorial"
                  >
                    <div className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-emeraldSoft text-emeraldBrand">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="text-base font-semibold text-inkPrimary mb-2">{feat.title}</h3>
                    <p className="text-sm leading-relaxed text-inkSecondary">{feat.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* USE CASES */}
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
          <div className="max-w-2xl mb-10">
            <p className="text-xs font-semibold uppercase tracking-widest text-plumBrand mb-2">
              Who Uses DejaFix
            </p>
            <h2 className="text-3xl font-semibold tracking-tight text-inkPrimary sm:text-4xl">
              Institutional memory for every operations team
            </h2>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {USE_CASES.map((uc) => {
              const Icon = uc.icon;
              return (
                <div
                  key={uc.role}
                  className="rounded-2xl border border-borderWarm bg-ivoryCard p-6 shadow-editorial"
                >
                  <div className="mb-3 inline-flex h-9 w-9 items-center justify-center rounded-xl bg-goldSoft text-[#9A6B12]">
                    <Icon className="h-4 w-4" />
                  </div>
                  <h3 className="text-base font-semibold text-inkPrimary mb-1.5">{uc.role}</h3>
                  <p className="text-sm text-inkSecondary leading-relaxed">{uc.desc}</p>
                </div>
              );
            })}
          </div>

          {/* Final CTA Banner */}
          <div className="mt-14 rounded-3xl border border-emeraldBrand/25 bg-emeraldBrand px-6 py-10 sm:px-10 text-white shadow-elevated flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div>
              <h3 className="text-2xl sm:text-3xl font-semibold font-editorial">
                See DejaFix learn from Incident 1 to Incident 20 in 60 seconds.
              </h3>
              <p className="mt-2 text-sm text-white/85 max-w-2xl">
                Launch the live interactive dashboard, toggle Memory ON vs OFF, paste production alerts, and submit real feedback.
              </p>
            </div>
            <Link
              to="/demo"
              className="inline-flex shrink-0 items-center gap-2 rounded-2xl bg-ivoryBrand px-6 py-3.5 text-sm font-semibold text-emeraldBrand hover:bg-white transition-colors"
            >
              Launch Live Demo
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
