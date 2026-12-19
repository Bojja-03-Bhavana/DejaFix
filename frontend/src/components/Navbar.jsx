import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowRight, Menu, X } from 'lucide-react';
import { BrandLogo } from './BrandLogo';

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const isLanding = location.pathname === '/';

  const scrollToSection = (id) => {
    setMobileOpen(false);
    if (!isLanding) return;
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <header className="sticky top-0 z-40 border-b border-borderWarm/80 bg-ivoryBrand/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
        <Link to="/" className="focus:outline-none focus-visible:ring-2 focus-visible:ring-emeraldBrand rounded-lg">
          <BrandLogo subtitle="Incident Memory" />
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-inkSecondary">
          <Link
            to="/"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="hover:text-emeraldBrand transition-colors"
          >
            Home
          </Link>
          {isLanding ? (
            <>
              <button
                type="button"
                onClick={() => scrollToSection('features')}
                className="hover:text-emeraldBrand transition-colors"
              >
                Features
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('how-it-works')}
                className="hover:text-emeraldBrand transition-colors"
              >
                How it works
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('about')}
                className="hover:text-emeraldBrand transition-colors"
              >
                About
              </button>
            </>
          ) : (
            <>
              <Link to="/#features" className="hover:text-emeraldBrand transition-colors">
                Features
              </Link>
              <Link to="/#how-it-works" className="hover:text-emeraldBrand transition-colors">
                How it works
              </Link>
              <Link to="/#about" className="hover:text-emeraldBrand transition-colors">
                About
              </Link>
            </>
          )}
        </nav>

        <div className="hidden md:flex items-center gap-3">
          <Link
            to="/history"
            className="rounded-lg px-3.5 py-2 text-sm font-medium text-inkSecondary hover:text-inkPrimary hover:bg-borderWarm/40 transition-colors"
          >
            Incident History
          </Link>
          <Link
            to="/demo"
            className="inline-flex items-center gap-2 rounded-xl bg-emeraldBrand px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emeraldDark transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-emeraldBrand focus-visible:ring-offset-2"
          >
            Try Live Demo
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {/* Mobile menu toggle */}
        <button
          type="button"
          onClick={() => setMobileOpen(!mobileOpen)}
          className="md:hidden rounded-lg p-2 text-inkPrimary hover:bg-borderWarm/40"
          aria-label="Toggle navigation menu"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Dropdown */}
      {mobileOpen && (
        <div className="md:hidden border-t border-borderWarm bg-ivoryCard px-4 py-4 space-y-3">
          <Link
            to="/"
            onClick={() => setMobileOpen(false)}
            className="block py-1.5 text-sm font-medium text-inkPrimary"
          >
            Home
          </Link>
          <button
            type="button"
            onClick={() => scrollToSection('features')}
            className="block w-full text-left py-1.5 text-sm font-medium text-inkSecondary"
          >
            Features
          </button>
          <button
            type="button"
            onClick={() => scrollToSection('how-it-works')}
            className="block w-full text-left py-1.5 text-sm font-medium text-inkSecondary"
          >
            How it works
          </button>
          <button
            type="button"
            onClick={() => scrollToSection('about')}
            className="block w-full text-left py-1.5 text-sm font-medium text-inkSecondary"
          >
            About
          </button>
          <Link
            to="/demo"
            onClick={() => setMobileOpen(false)}
            className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emeraldBrand px-4 py-2.5 text-sm font-semibold text-white"
          >
            Try Live Demo
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      )}
    </header>
  );
}
