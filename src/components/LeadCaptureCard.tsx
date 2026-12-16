"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, Copy, Lock, Mail, Share2 } from "lucide-react";
import { SPEND_BANDS, type WorkloadLine } from "@/lib/schemas";
import type { PortfolioCostReport } from "@/lib/cost-engine";

interface LeadCaptureCardProps {
  workloads: WorkloadLine[];
  report: PortfolioCostReport;
}

export function LeadCaptureCard({ workloads, report }: LeadCaptureCardProps) {
  const isAlertOnly = report.recommendationTier === "already_lean";
  const isHighSavings = report.recommendationTier === "high_savings";

  const [email, setEmail] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [role, setRole] = useState("");
  const [spendBand, setSpendBand] = useState<(typeof SPEND_BANDS)[number]>(
    report.totals.currentMonthlySpend >= 10_000
      ? "$10,000-$50,000/mo"
      : report.totals.currentMonthlySpend >= 2_000
        ? "$2,000-$10,000/mo"
        : report.totals.currentMonthlySpend >= 500
          ? "$500-$2,000/mo"
          : "<$500/mo"
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedResult, setSavedResult] = useState<{
    reportPath: string;
    reportUrl: string;
    emailStatus: string;
    emailReason?: string;
    storage: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workloads,
          email,
          companyName,
          role,
          spendBand,
          alertOnly: isAlertOnly,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.message || "Could not save your report. Check your inputs.");
      } else {
        setSavedResult({
          reportPath: data.reportPath,
          reportUrl: data.reportUrl,
          emailStatus: data.emailStatus,
          emailReason: data.emailReason,
          storage: data.storage,
        });
      }
    } catch {
      setError("Network error saving report. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  async function copyShareUrl() {
    if (!savedResult) return;
    try {
      await navigator.clipboard.writeText(savedResult.reportUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors in restricted environments
    }
  }

  return (
    <section
      id="save-report"
      aria-labelledby="save-report-heading"
      className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-indigo-700">
            <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
            Save &amp; Share Report
          </span>
          <h3
            id="save-report-heading"
            className="mt-1 text-lg font-bold text-slate-900"
          >
            {isAlertOnly
              ? "Tell me when LLM prices drop for my stack"
              : isHighSavings
                ? "Save your report + unlock a Meterline capacity & routing review"
                : "Email yourself this breakdown + get a shareable public link"}
          </h3>
          <p className="mt-1 text-sm text-slate-600">
            Creates a unique public URL with a rich preview card. Your email and company name are{" "}
            <strong className="text-slate-900">never displayed</strong> on the public page.
          </p>
        </div>
        <div className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5 text-xs text-slate-600 shrink-0">
          <Lock className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
          PII stripped on public URL
        </div>
      </div>

      {savedResult ? (
        <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-emerald-900">
            <Mail className="h-4 w-4 text-emerald-700" aria-hidden="true" />
            {savedResult.emailStatus === "sent"
              ? "Report saved and emailed to your inbox!"
              : "Report saved and public link generated!"}
          </div>

          {savedResult.emailStatus !== "sent" && (
            <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-md px-3 py-2">
              Email delivery note:{" "}
              {savedResult.emailReason ||
                "Transactional email provider key not configured yet — your shareable link is live below."}
            </p>
          )}

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <input
              type="text"
              readOnly
              aria-label="Shareable public report URL"
              value={savedResult.reportUrl}
              className="flex-1 rounded-lg border border-emerald-300 bg-white px-3 py-2 text-xs font-mono text-slate-800"
            />
            <button
              type="button"
              onClick={copyShareUrl}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  Copy URL
                </>
              )}
            </button>
            <Link
              href={savedResult.reportPath}
              className="inline-flex items-center justify-center rounded-lg border border-emerald-700 bg-white px-3.5 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-50"
            >
              Open Public Report →
            </Link>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label
                htmlFor="lead-email"
                className="block text-xs font-semibold text-slate-700"
              >
                Email address <span className="text-rose-600">*</span>
              </label>
              <input
                id="lead-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="alex@company.com"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="lead-company"
                className="block text-xs font-semibold text-slate-700"
              >
                Company (optional)
              </label>
              <input
                id="lead-company"
                type="text"
                maxLength={100}
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="Acme AI"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="lead-role"
                className="block text-xs font-semibold text-slate-700"
              >
                Role (optional)
              </label>
              <input
                id="lead-role"
                type="text"
                maxLength={80}
                value={role}
                onChange={(e) => setRole(e.target.value)}
                placeholder="CTO / Staff Eng"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="lead-spend-band"
                className="block text-xs font-semibold text-slate-700"
              >
                Monthly LLM spend band
              </label>
              <select
                id="lead-spend-band"
                value={spendBand}
                onChange={(e) =>
                  setSpendBand(e.target.value as (typeof SPEND_BANDS)[number])
                }
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
              >
                {SPEND_BANDS.map((band) => (
                  <option key={band} value={band}>
                    {band}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800"
            >
              {error}
            </p>
          )}

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50 transition-colors"
            >
              {submitting
                ? "Saving & generating link..."
                : isAlertOnly
                  ? "Save & Subscribe to Price Alerts"
                  : isHighSavings
                    ? "Save Report & Request Meterline Review"
                    : "Email & Create Shareable Report"}
            </button>
            <span className="text-xs text-slate-500">
              No account created · Rate-limited to prevent spam
            </span>
          </div>
        </form>
      )}
    </section>
  );
}
