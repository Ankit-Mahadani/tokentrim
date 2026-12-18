"use client";

import { Suspense } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { TokenTrimLogo } from "./TokenTrimLogo";

const NAV_ITEMS = [
  { href: "/", label: "Calculator" },
  { href: "/methodology", label: "Pricing & Tiers" },
  { href: "/embed", label: "Embed Widget" },
];

function NavLinks() {
  const pathname = usePathname();
  return (
    <>
      {NAV_ITEMS.map((item) => {
        const active = pathname === item.href;
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`rounded-full px-4 py-1.5 font-semibold transition-all ${
              active
                ? "bg-slate-900 text-white shadow-xs"
                : "text-slate-600 hover:text-slate-950"
            }`}
          >
            {item.label}
          </Link>
        );
      })}
    </>
  );
}

export function Navbar() {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link
          href="/"
          className="rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900"
        >
          <TokenTrimLogo />
        </Link>

        <nav
          aria-label="Primary"
          className="hidden md:flex items-center gap-1 rounded-full border border-slate-200 bg-slate-100/80 p-1 text-xs"
        >
          <Suspense
            fallback={NAV_ITEMS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-full px-4 py-1.5 font-semibold text-slate-600"
              >
                {item.label}
              </Link>
            ))}
          >
            <NavLinks />
          </Suspense>
        </nav>

        <div className="flex items-center gap-2">
          <Link
            href="/methodology"
            className="md:hidden rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700"
          >
            Tiers
          </Link>
          <a
            href="#calculator"
            className="rounded-full bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 transition-colors"
          >
            Audit Spend
          </a>
        </div>
      </div>
    </header>
  );
}
