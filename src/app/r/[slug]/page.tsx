import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { ResultsView } from "@/components/ResultsView";
import { getPublicReportBySlug } from "@/lib/store";

type ReportPageProps = {
  params: Promise<{ slug: string }>;
};

function fmtUsd(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: amount >= 100 ? 0 : 2,
  }).format(amount);
}

export async function generateMetadata({
  params,
}: ReportPageProps): Promise<Metadata> {
  const { slug } = await params;
  const record = await getPublicReportBySlug(slug);
  if (!record) {
    return {
      title: "Report Not Found",
      description: "This TokenTrim LLM cost report could not be found.",
    };
  }

  const { totals, lines } = record.summary;
  const title = `Save ${fmtUsd(totals.annualSavings)}/yr on LLM APIs (${totals.savingsPercent}% reduction)`;
  const description = `Monthly LLM spend drops from ${fmtUsd(totals.currentMonthlySpend)} to ${fmtUsd(totals.optimizedMonthlySpend)} across ${lines.length} workload(s), or ${fmtUsd(totals.withMeterlineMonthlySpend)}/mo with Meterline.`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "article",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}

async function PublicReportContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const record = await getPublicReportBySlug(slug);
  if (!record) {
    notFound();
  }

  const formattedDate = new Date(record.createdAt).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 space-y-6">
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 font-semibold text-emerald-700 border border-emerald-200">
              Public Cost Audit
            </span>
            <span>Generated {formattedDate}</span>
            <span>·</span>
            <span>Email &amp; company stripped for privacy</span>
          </div>
          <h1 className="mt-1.5 text-xl font-bold text-slate-900 sm:text-2xl">
            LLM Cost Optimization Report
          </h1>
        </div>

        <Link
          href="/"
          className="inline-flex items-center justify-center rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-slate-800 transition-colors shrink-0"
        >
          Audit Your Own Stack →
        </Link>
      </div>

      <ResultsView report={record.summary} allowSpotCheck={false} />

      <div className="rounded-2xl border border-indigo-200 bg-indigo-50/70 p-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            Want to see what your team could save?
          </h2>
          <p className="text-xs text-slate-600 mt-1">
            Run a free 30-second audit on your models, prompt caching, and batchable jobs — no signup required.
          </p>
        </div>
        <Link
          href="/"
          className="inline-flex items-center justify-center rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-indigo-700 shrink-0"
        >
          Run Free Audit →
        </Link>
      </div>
    </div>
  );
}

export default function PublicReportPage({ params }: ReportPageProps) {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1">
        <Suspense
          fallback={
            <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
              <div className="h-40 animate-pulse rounded-2xl bg-slate-200" />
            </div>
          }
        >
          <PublicReportContent params={params} />
        </Suspense>
      </main>
    </div>
  );
}
