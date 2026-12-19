import React from 'react';
import { Link } from 'react-router-dom';
import { BrandLogo } from './BrandLogo';

export function Footer() {
  return (
    <footer id="about" className="border-t border-borderWarm bg-ivoryCard">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-4">
          <div className="md:col-span-2 space-y-3">
            <BrandLogo subtitle="AI Agents That Learn Using Hindsight" />
            <p className="max-w-md text-sm leading-relaxed text-inkSecondary">
              DejaFix is an incident response agent that remembers production failures,
              recalls prior troubleshooting attempts via Hindsight Cloud, warns engineers
              away from previously failed fixes, and continuously learns from feedback.
            </p>
            <p className="text-xs text-inkMuted">
              Powered by Groq (<span className="font-mono">openai/gpt-oss-120b</span>) &amp; Hindsight Cloud by Vectorize.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-inkMuted mb-3">
              Application
            </h3>
            <ul className="space-y-2 text-sm text-inkSecondary">
              <li>
                <Link to="/" className="hover:text-emeraldBrand transition-colors">
                  Landing Page
                </Link>
              </li>
              <li>
                <Link to="/demo" className="hover:text-emeraldBrand transition-colors">
                  Live Demo Dashboard
                </Link>
              </li>
              <li>
                <Link to="/history" className="hover:text-emeraldBrand transition-colors">
                  Incident History
                </Link>
              </li>
              <li>
                <Link to="/insights" className="hover:text-emeraldBrand transition-colors">
                  Insights &amp; Analytics
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-inkMuted mb-3">
              Architecture
            </h3>
            <ul className="space-y-2 text-sm text-inkSecondary">
              <li>
                <a
                  href="https://hindsight.vectorize.io/"
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-emeraldBrand transition-colors"
                >
                  Hindsight Cloud Docs
                </a>
              </li>
              <li>
                <a
                  href="https://console.groq.com/"
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-emeraldBrand transition-colors"
                >
                  Groq Cloud Console
                </a>
              </li>
              <li className="text-xs text-inkMuted pt-1">
                Seed dataset includes 20 clearly labelled synthetic demonstration incidents.
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-borderWarm pt-6 text-xs text-inkMuted">
          <span>DejaFix — The incident response agent that never repeats a failed fix.</span>
          <span>Built with React, FastAPI, SQLite, Groq &amp; Hindsight</span>
        </div>
      </div>
    </footer>
  );
}
