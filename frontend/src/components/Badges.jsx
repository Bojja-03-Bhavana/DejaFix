import React from 'react';

export function SeverityBadge({ severity }) {
  const styles = {
    critical: 'bg-coralSoft text-coralBrand border-coralBrand/30',
    high: 'bg-goldSoft text-[#9A6B12] border-goldBrand/40',
    medium: 'bg-plumSoft text-plumBrand border-plumBrand/25',
    low: 'bg-emeraldSoft text-emeraldBrand border-emeraldBrand/25',
  };

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${
        styles[severity] || styles.medium
      }`}
    >
      {severity}
    </span>
  );
}

export function StatusBadge({ status }) {
  const styles = {
    active: 'bg-coralSoft text-coralBrand',
    investigating: 'bg-goldSoft text-[#9A6B12]',
    resolved: 'bg-emeraldSoft text-emeraldBrand',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
        styles[status] || 'bg-borderWarm/60 text-inkSecondary'
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          status === 'active'
            ? 'bg-coralBrand animate-pulse'
            : status === 'investigating'
              ? 'bg-goldBrand'
              : 'bg-emeraldBrand'
        }`}
      />
      {status}
    </span>
  );
}

export function SyntheticBadge() {
  return (
    <span
      title="Synthetic demonstration record"
      className="inline-flex items-center rounded-md border border-plumBrand/25 bg-plumSoft px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-plumBrand"
    >
      Synthetic Demo
    </span>
  );
}
