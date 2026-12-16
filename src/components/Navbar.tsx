import Link from "next/link";

export function Navbar() {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
        <Link
          href="/"
          className="flex items-center gap-2.5 text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 rounded-md"
        >
          <span
            aria-hidden="true"
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-sm font-bold text-emerald-400 font-mono"
          >
            TT
          </span>
          <span className="flex items-baseline gap-1.5">
            <span className="text-lg font-bold tracking-tight">TokenTrim</span>
            <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-xs font-medium text-indigo-700">
              by Meterline
            </span>
          </span>
        </Link>

        <nav aria-label="Primary" className="flex items-center gap-4 sm:gap-6 text-sm">
          <Link
            href="/"
            className="font-medium text-slate-700 hover:text-slate-950 transition-colors"
          >
            Calculator
          </Link>
          <Link
            href="/methodology"
            className="font-medium text-slate-700 hover:text-slate-950 transition-colors"
          >
            Pricing &amp; Tiers
          </Link>
          <Link
            href="/embed"
            className="hidden sm:inline font-medium text-slate-700 hover:text-slate-950 transition-colors"
          >
            Embed Widget
          </Link>
          <a
            href="#calculator"
            className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 transition-colors"
          >
            Audit Spend
          </a>
        </nav>
      </div>
    </header>
  );
}
