import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { TokenTrimApp } from "@/components/TokenTrimApp";

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1">
        <TokenTrimApp />
      </main>
      <footer className="border-t border-slate-200 bg-white py-6 text-xs text-slate-500">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>
            TokenTrim by Meterline (fictional company created for Round 1 take-home). Pricing verified Dec 2026.
          </p>
          <div className="flex items-center gap-4">
            <Link href="/methodology" className="hover:text-slate-900">
              Pricing &amp; Quality Tiers
            </Link>
            <Link href="/embed" className="hover:text-slate-900">
              Embed Widget
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
