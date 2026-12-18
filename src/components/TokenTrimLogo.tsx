export function TokenTrimLogo({
  size = 32,
  showWordmark = true,
}: {
  size?: number;
  showWordmark?: boolean;
}) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <svg
        width={size}
        height={size}
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="36" height="36" rx="10" fill="#111827" />
        {/* Trimmed token bars */}
        <rect x="8" y="9" width="20" height="4" rx="2" fill="#A3E635" />
        <rect x="8" y="16" width="14" height="4" rx="2" fill="#F8FAFC" />
        <rect x="8" y="23" width="9" height="4" rx="2" fill="#34D399" />
        {/* Cut/trim diagonal accent */}
        <path
          d="M23 16L28 21M28 16L23 21"
          stroke="#A3E635"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      </svg>
      {showWordmark && (
        <span className="flex items-baseline gap-2">
          <span className="text-lg font-bold tracking-tight text-slate-950">
            TokenTrim
          </span>
          <span className="rounded-full bg-lime-200/70 px-2 py-0.5 text-[11px] font-semibold text-slate-900">
            by Meterline
          </span>
        </span>
      )}
    </span>
  );
}
