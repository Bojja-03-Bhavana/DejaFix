import React from 'react';

export function BrandLogo({ size = 34, showText = true, subtitle = '' }) {
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <svg
        width={size}
        height={size}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="40" height="40" rx="11" fill="#0F6B5C" />
        {/* Memory loop + spark */}
        <path
          d="M12.5 21.5C12.5 16.8056 16.3056 13 21 13C24.5137 13 27.5305 15.1319 28.8229 18.1726"
          stroke="#FAF6EE"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <path
          d="M27.5 18.5C27.5 23.1944 23.6944 27 19 27C15.4863 27 12.4695 24.8681 11.1771 21.8274"
          stroke="#E8B04B"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <circle cx="20" cy="20" r="3" fill="#FAF6EE" />
        <circle cx="28.5" cy="12" r="2.5" fill="#C8553D" />
      </svg>
      {showText && (
        <div className="flex flex-col leading-tight">
          <span className="font-semibold tracking-tight text-inkPrimary text-lg">
            Deja<span className="text-emeraldBrand">Fix</span>
          </span>
          {subtitle ? (
            <span className="text-[11px] font-medium text-inkMuted tracking-wide uppercase">
              {subtitle}
            </span>
          ) : null}
        </div>
      )}
    </div>
  );
}
