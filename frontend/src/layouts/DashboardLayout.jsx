import React, { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  Brain,
  History,
  LayoutDashboard,
  Menu,
  MessageSquareCode,
  Settings,
  X,
} from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { useAppContext } from '../hooks/useAppContext';

const NAV_ITEMS = [
  { label: 'Overview', to: '/demo?view=overview', matchView: 'overview', icon: LayoutDashboard },
  { label: 'Live Assistant', to: '/demo', matchPath: '/demo', icon: MessageSquareCode },
  { label: 'Incident History', to: '/history', matchPath: '/history', icon: History },
  { label: 'Insights', to: '/insights', matchPath: '/insights', icon: BarChart3 },
  { label: 'Settings', to: '/settings', matchPath: '/settings', icon: Settings },
];

export function DashboardLayout({ children, activeSection }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { memoryEnabled, setMemoryEnabled, systemStatus, statusError } = useAppContext();

  const teamName = systemStatus?.team_name || 'Core Infrastructure SRE';
  const backendHealthy = systemStatus?.database_connected && !statusError;
  const hindsightActive = systemStatus?.hindsight_configured && systemStatus?.hindsight_reachable;

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between p-4">
      <div>
        <div className="mb-6 flex items-center justify-between px-2">
          <Link to="/" className="focus:outline-none">
            <BrandLogo subtitle="Live Workspace" />
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden rounded-lg p-1.5 text-inkSecondary hover:bg-borderWarm/50"
            aria-label="Close sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="space-y-1.5" aria-label="Dashboard navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isExplicitActive = activeSection && activeSection === item.label.toLowerCase();
            return (
              <NavLink
                key={item.label}
                to={item.to}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) => {
                  const active = activeSection ? isExplicitActive : isActive;
                  return `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all ${
                    active
                      ? 'bg-emeraldBrand text-white shadow-sm'
                      : 'text-inkSecondary hover:bg-borderWarm/40 hover:text-inkPrimary'
                  }`;
                }}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>

      {/* Memory status & back to landing */}
      <div className="space-y-3 border-t border-borderWarm pt-4">
        <div className="rounded-2xl border border-borderWarm bg-ivoryBrand p-3.5 text-xs">
          <div className="flex items-center justify-between font-semibold text-inkPrimary mb-1">
            <span>Memory Layer</span>
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                !memoryEnabled
                  ? 'bg-borderWarm text-inkSecondary'
                  : hindsightActive
                    ? 'bg-emeraldSoft text-emeraldBrand'
                    : 'bg-goldSoft text-[#9A6B12]'
              }`}
            >
              {!memoryEnabled ? 'OFF' : hindsightActive ? 'Hindsight Cloud' : 'Local Fallback'}
            </span>
          </div>
          <p className="text-[11px] text-inkMuted leading-snug">
            Bank: <span className="font-mono text-inkSecondary">{systemStatus?.memory_bank_id || 'dejafix-core-infra-sre'}</span>
          </p>
        </div>

        <Link
          to="/"
          className="block rounded-xl border border-borderWarm px-3.5 py-2 text-center text-xs font-semibold text-inkSecondary hover:bg-borderWarm/40 hover:text-inkPrimary transition-colors"
        >
          ← Back to Landing Page
        </Link>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-ivoryBrand text-inkPrimary flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-r border-borderWarm bg-ivoryCard">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-inkPrimary/30 backdrop-blur-xs"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 w-64 bg-ivoryCard border-r border-borderWarm h-full">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Dashboard Header */}
        <header className="sticky top-0 z-30 border-b border-borderWarm bg-ivoryCard/90 backdrop-blur-md">
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                className="lg:hidden rounded-lg p-2 text-inkSecondary hover:bg-borderWarm/40"
                aria-label="Open sidebar"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-inkPrimary">{teamName}</span>
                  <span className="hidden sm:inline-block text-inkMuted">•</span>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                      backendHealthy
                        ? 'bg-emeraldSoft text-emeraldBrand'
                        : 'bg-coralSoft text-coralBrand'
                    }`}
                  >
                    <Activity className="h-3.5 w-3.5" />
                    {backendHealthy ? 'System Online' : 'Backend Disconnected'}
                  </span>
                </div>
                <p className="text-[11px] text-inkMuted hidden sm:block">
                  AI Model: <span className="font-mono">{systemStatus?.groq_model || 'openai/gpt-oss-120b'}</span>{' '}
                  ({systemStatus?.groq_configured ? 'Groq Connected' : 'Local Fallback Mode'})
                </p>
              </div>
            </div>

            {/* Prominent Memory ON / OFF Switch */}
            <div className="flex items-center gap-3">
              <button
                type="button"
                role="switch"
                aria-checked={memoryEnabled}
                onClick={() => setMemoryEnabled(!memoryEnabled)}
                className={`group inline-flex items-center gap-2.5 rounded-2xl border px-3.5 py-2 text-xs font-semibold transition-all shadow-xs ${
                  memoryEnabled
                    ? 'border-emeraldBrand/40 bg-emeraldSoft text-emeraldBrand'
                    : 'border-coralBrand/35 bg-coralSoft text-coralBrand'
                }`}
              >
                <Brain className="h-4 w-4" />
                <span>Memory: {memoryEnabled ? 'ON' : 'OFF'}</span>
                <span
                  className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
                    memoryEnabled ? 'bg-emeraldBrand' : 'bg-coralBrand/70'
                  }`}
                >
                  <span
                    className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                      memoryEnabled ? 'translate-x-4' : 'translate-x-1'
                    }`}
                  />
                </span>
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
