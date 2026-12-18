"use client";

import { useState } from "react";
import {
  ArrowRight,
  Calculator,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  ShieldCheck,
  Sparkles,
  Zap,
} from "lucide-react";
import type { PortfolioCostReport, LineCostResult } from "@/lib/cost-engine";
import { TASK_TYPE_LABELS } from "@/lib/schemas";
import { LeverWaterfallChart } from "./LeverWaterfallChart";

interface ResultsViewProps {
  report: PortfolioCostReport;
  allowSpotCheck?: boolean;
  onScrollToSave?: () => void;
}

function fmtUsd(n: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: n >= 100 ? 0 : 2,
  }).format(n);
}

function fmtCompactInt(n: number): string {
  return new Intl.NumberFormat("en-US", { notation: "compact" }).format(n);
}

function SpotCheckPanel({ line }: { line: LineCostResult }) {
  const [prompt, setPrompt] = useState(
    "Classify this support ticket into billing, bug, or feature_request and reply in one sentence: 'My invoice charged twice after upgrading seats.'"
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [replies, setReplies] = useState<{
    currentReply: string;
    recommendedReply: string;
    note: string;
  } | null>(null);

  async function runSpotCheck() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/spot-check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt,
          currentModelId: line.currentModel.id,
          recommendedModelId: line.recommendedModel.id,
        }),
      });
      const data = await res.json();
      if (!data.ok) {
        setError(data.message || "Live spot-check unavailable right now.");
      } else {
        setReplies({
          currentReply: data.currentReply,
          recommendedReply: data.recommendedReply,
          note: data.note,
        });
      }
    } catch {
      setError("Network error while running live spot-check.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mt-4 rounded-xl border border-indigo-100 bg-indigo-50/50 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-semibold text-indigo-900">
          <Sparkles className="h-4 w-4 text-indigo-600" aria-hidden="true" />
          Bonus: Live Spot-Check ({line.currentModel.name} vs {line.recommendedModel.name})
        </div>
        <span className="text-[11px] text-indigo-700">Capped at 5 runs/hr</span>
      </div>
      <div className="mt-2.5 flex flex-col gap-2 sm:flex-row">
        <label className="sr-only" htmlFor={`spot-${line.lineId}`}>
          Sample prompt for {line.lineName}
        </label>
        <input
          id={`spot-${line.lineId}`}
          type="text"
          value={prompt}
          maxLength={800}
          onChange={(e) => setPrompt(e.target.value)}
          className="flex-1 rounded-lg border border-indigo-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none"
          placeholder="Paste one real prompt to compare quality side-by-side..."
        />
        <button
          type="button"
          onClick={runSpotCheck}
          disabled={loading || prompt.trim().length < 5}
          className="rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 transition-colors shrink-0"
        >
          {loading ? "Comparing..." : "Run Spot-Check"}
        </button>
      </div>
      {error && (
        <p className="mt-2 text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-md px-2.5 py-1.5">
          {error}
        </p>
      )}
      {replies && (
        <div className="mt-3 space-y-2">
          <div className="grid gap-3 md:grid-cols-2">
            <div className="rounded-lg border border-slate-200 bg-white p-3">
              <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                Current: {line.currentModel.name}
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-800 whitespace-pre-wrap">
                {replies.currentReply}
              </p>
            </div>
            <div className="rounded-lg border border-emerald-200 bg-white p-3">
              <div className="text-[11px] font-semibold uppercase tracking-wide text-emerald-700">
                Recommended: {line.recommendedModel.name}
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-800 whitespace-pre-wrap">
                {replies.recommendedReply}
              </p>
            </div>
          </div>
          <p className="text-[11px] text-slate-500">{replies.note}</p>
        </div>
      )}
    </div>
  );
}

export function ResultsView({
  report,
  allowSpotCheck = false,
  onScrollToSave,
}: ResultsViewProps) {
  const [openAudits, setOpenAudits] = useState<Record<string, boolean>>({});
  const { totals, lines, recommendationTier } = report;

  function toggleAudit(lineId: string) {
    setOpenAudits((prev) => ({ ...prev, [lineId]: !prev[lineId] }));
  }

  return (
    <div className="space-y-6">
      {/* Headline Numbers */}
      <section
        aria-label="Cost optimization headline summary"
        className="space-y-3"
      >
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Section 2 · Cost Audit Summary
          </span>
          <span className="text-xs text-slate-500">
            Verified Dec 2026 official rate cards
          </span>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Current Monthly Spend
            </p>
            <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900 font-mono tabular-nums">
              {fmtUsd(totals.currentMonthlySpend)}
              <span className="text-sm font-normal text-slate-500">/mo</span>
            </p>
            <p className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
              {fmtUsd(totals.currentMonthlySpend * 12)}/yr baseline
            </p>
          </div>

          <div className="rounded-3xl border border-emerald-200 bg-emerald-50/50 p-5 shadow-xs">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-emerald-800">
                Optimized Spend
              </p>
              <span className="rounded-full bg-lime-300/80 px-2 py-0.5 text-[11px] font-bold text-slate-900">
                -{totals.savingsPercent}%
              </span>
            </div>
            <p className="mt-2 text-3xl font-bold tracking-tight text-emerald-700 font-mono tabular-nums">
              {fmtUsd(totals.optimizedMonthlySpend)}
              <span className="text-sm font-normal text-emerald-600">/mo</span>
            </p>
            <p className="mt-1 text-xs text-emerald-700 font-medium">
              Self-serve optimizations
            </p>
          </div>

          <div className="rounded-3xl border border-slate-900 bg-slate-900 p-5 text-white shadow-xs">
            <p className="text-xs font-semibold uppercase tracking-wide text-lime-300">
              Annual Self-Serve Savings
            </p>
            <p className="mt-2 text-3xl font-bold tracking-tight font-mono tabular-nums">
              {fmtUsd(totals.annualSavings)}
              <span className="text-sm font-normal text-slate-300">/yr</span>
            </p>
            <p className="mt-1 text-xs text-slate-300 font-mono tabular-nums">
              {fmtUsd(totals.monthlySavings)}/mo saved immediately
            </p>
          </div>

          <div className="rounded-3xl border border-sky-200 bg-gradient-to-br from-sky-50 to-lime-50 p-5 shadow-xs">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-800">
              With Meterline (-20%)
            </p>
            <p className="mt-2 text-3xl font-bold tracking-tight text-slate-950 font-mono tabular-nums">
              {fmtUsd(totals.totalWithMeterlineAnnualSavings)}
              <span className="text-sm font-normal text-slate-600">/yr saved</span>
            </p>
            <p className="mt-1 text-xs text-slate-700 font-mono tabular-nums">
              Net bill: {fmtUsd(totals.withMeterlineMonthlySpend)}/mo
            </p>
          </div>
        </div>
      </section>

      {/* Tier-specific Honesty Banner */}
      {recommendationTier === "high_savings" && (
        <section className="rounded-2xl border border-indigo-200 bg-gradient-to-r from-indigo-950 via-slate-900 to-indigo-950 p-6 text-white shadow-sm">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/20 px-2.5 py-0.5 text-xs font-semibold text-indigo-200 border border-indigo-400/30">
                <Zap className="h-3.5 w-3.5" aria-hidden="true" />
                High-Savings Stack Detected (&gt;$1,000/mo)
              </div>
              <h3 className="text-lg font-bold">
                Capture an extra {fmtUsd(totals.levers.meterlineCommitted)}/mo with Meterline Committed Capacity + Automated Routing
              </h3>
              <p className="text-sm text-slate-300 max-w-2xl">
                At your volume, Meterline’s flat 20% committed-use discount plus automatic easy/hard prompt routing unlocks{" "}
                <strong className="text-white">
                  {fmtUsd(totals.totalWithMeterlineAnnualSavings)}/year
                </strong>{" "}
                in total savings without maintaining custom routing rules.
              </p>
            </div>
            {onScrollToSave && (
              <button
                type="button"
                onClick={onScrollToSave}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-semibold text-slate-950 hover:bg-emerald-400 transition-colors shrink-0"
              >
                Save Report &amp; Book Meterline Call
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </section>
      )}

      {recommendationTier === "already_lean" && (
        <section className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5 sm:p-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <CheckCircle2
                className="h-6 w-6 text-emerald-700 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Your stack is already lean (under $50/mo additional savings)
                </h3>
                <p className="mt-1 text-sm text-slate-700">
                  We don’t invent fake savings. Your current model selection leaves less than{" "}
                  <span className="font-mono font-semibold">
                    {fmtUsd(totals.monthlySavings)}/mo
                  </span>{" "}
                  on the table — not worth an engineering sprint right now.
                </p>
              </div>
            </div>
            {onScrollToSave && (
              <button
                type="button"
                onClick={onScrollToSave}
                className="rounded-xl border border-emerald-700 bg-white px-4 py-2.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 transition-colors shrink-0"
              >
                Tell me when prices drop for my stack
              </button>
            )}
          </div>
        </section>
      )}

      {/* Lever Waterfall Chart */}
      <LeverWaterfallChart
        currentMonthlySpend={totals.currentMonthlySpend}
        optimizedMonthlySpend={totals.optimizedMonthlySpend}
        withMeterlineMonthlySpend={totals.withMeterlineMonthlySpend}
        levers={totals.levers}
      />

      {/* Per-Line Breakdown */}
      <section aria-labelledby="line-breakdown-heading" className="space-y-4">
        <div className="flex items-center justify-between">
          <h3
            id="line-breakdown-heading"
            className="text-lg font-bold text-slate-900"
          >
            Workload-by-Workload Breakdown ({lines.length})
          </h3>
          <span className="text-xs text-slate-500">
            Deterministic math · Verified Dec 2026 pricing
          </span>
        </div>

        {lines.map((line) => {
          const auditOpen = Boolean(openAudits[line.lineId]);
          return (
            <article
              key={line.lineId}
              className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="text-base font-bold text-slate-900">
                      {line.lineName}
                    </h4>
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                      {TASK_TYPE_LABELS[line.taskType]}
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm text-slate-700">
                    <span className="font-medium text-slate-900">
                      {line.currentModel.name}
                    </span>{" "}
                    ({fmtUsd(line.currentMonthlyCost)}/mo)
                    <span className="mx-2 text-slate-400">→</span>
                    <span className="font-semibold text-emerald-700">
                      {line.recommendedModel.name}
                    </span>{" "}
                    ({fmtUsd(line.optimizedMonthlyCost)}/mo)
                  </p>
                  <p className="mt-1 text-sm text-slate-600">
                    {line.oneSentenceReason}
                  </p>
                </div>

                <div className="sm:text-right shrink-0">
                  <div className="text-xs uppercase tracking-wide text-slate-500">
                    Line Savings
                  </div>
                  <div className="text-2xl font-bold text-emerald-700 font-mono tabular-nums">
                    {fmtUsd(line.monthlySavings)}/mo
                  </div>
                  <div className="text-xs text-slate-500 font-mono tabular-nums">
                    {fmtUsd(line.annualSavings)}/yr
                  </div>
                </div>
              </div>

              {/* Top 3 Model Options Table */}
              <div className="mt-5 overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                    <tr>
                      <th className="px-3.5 py-2.5 font-semibold">
                        Top 3 Eligible Models
                      </th>
                      <th className="px-3.5 py-2.5 font-semibold">Quality Tier</th>
                      <th className="px-3.5 py-2.5 font-semibold">Est. Cost</th>
                      <th className="px-3.5 py-2.5 font-semibold">Trade-off</th>
                      <th className="px-3.5 py-2.5 font-semibold text-right">
                        Sources
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {line.topThreeOptions.map((opt, idx) => (
                      <tr
                        key={opt.modelId}
                        className={idx === 0 ? "bg-emerald-50/40" : "bg-white"}
                      >
                        <td className="px-3.5 py-2.5 font-medium text-slate-900">
                          <div className="flex items-center gap-1.5">
                            {idx === 0 && (
                              <span className="rounded bg-emerald-600 px-1.5 py-0.5 text-[10px] font-bold uppercase text-white">
                                Pick
                              </span>
                            )}
                            <span>{opt.modelName}</span>
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {opt.providerLabel}
                          </div>
                        </td>
                        <td className="px-3.5 py-2.5">
                          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 font-medium capitalize text-slate-800">
                            {opt.qualityTier} · {opt.capabilityScore}/100
                          </span>
                        </td>
                        <td className="px-3.5 py-2.5 font-mono tabular-nums font-semibold text-slate-900">
                          {fmtUsd(opt.monthlyCost)}/mo
                          {opt.savingsVsCurrent > 0 && (
                            <div className="text-[11px] font-normal text-emerald-700">
                              -{fmtUsd(opt.savingsVsCurrent)}
                            </div>
                          )}
                        </td>
                        <td className="px-3.5 py-2.5 text-slate-600 max-w-xs">
                          {opt.tradeOff}
                        </td>
                        <td className="px-3.5 py-2.5 text-right whitespace-nowrap">
                          <a
                            href={opt.pricingSourceUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-0.5 text-indigo-600 hover:underline mr-2"
                          >
                            Price
                            <ExternalLink className="h-3 w-3" aria-hidden="true" />
                          </a>
                          <a
                            href={opt.benchmarkSourceUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-0.5 text-slate-600 hover:underline"
                          >
                            Bench
                            <ExternalLink className="h-3 w-3" aria-hidden="true" />
                          </a>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Show the Math / Audit Trail Drawer */}
              <div className="mt-4">
                <button
                  type="button"
                  onClick={() => toggleAudit(line.lineId)}
                  aria-expanded={auditOpen}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 hover:text-slate-950"
                >
                  <Calculator className="h-3.5 w-3.5 text-indigo-600" aria-hidden="true" />
                  {auditOpen ? "Hide audit math" : "Show exact math & cache/batch assumptions"}
                  {auditOpen ? (
                    <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                </button>

                {auditOpen && (
                  <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-700 space-y-2">
                    <div className="grid gap-2 sm:grid-cols-3 font-mono tabular-nums">
                      <div>
                        <span className="text-slate-500">Monthly input: </span>
                        <strong>{fmtCompactInt(line.audit.monthlyInputTokens)} tok</strong>{" "}
                        ({fmtUsd(line.audit.baselineInputCost)})
                      </div>
                      <div>
                        <span className="text-slate-500">Monthly output: </span>
                        <strong>{fmtCompactInt(line.audit.monthlyOutputTokens)} tok</strong>{" "}
                        ({fmtUsd(line.audit.baselineOutputCost)})
                      </div>
                      <div>
                        <span className="text-slate-500">Repeated prefix: </span>
                        <strong>{line.audit.repeatedPrefixTokens.toLocaleString()} tok/req</strong>
                      </div>
                    </div>
                    <ul className="space-y-1 border-t border-slate-200 pt-2">
                      <li>
                        <strong>1. Downgrade:</strong> -{fmtUsd(line.levers.downgrade)}/mo
                      </li>
                      <li>
                        <strong>2. Caching:</strong> -{fmtUsd(line.levers.caching)}/mo —{" "}
                        {line.audit.cacheNote}
                      </li>
                      <li>
                        <strong>3. Batch:</strong> -{fmtUsd(line.levers.batch)}/mo —{" "}
                        {line.audit.batchNote}
                      </li>
                      <li>
                        <strong>4. Routing:</strong> -{fmtUsd(line.levers.routing)}/mo —{" "}
                        {line.audit.routingNote}
                      </li>
                      <li className="flex items-center gap-1 text-indigo-900">
                        <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>
                          <strong>5. Meterline (-20%):</strong> -
                          {fmtUsd(line.levers.meterlineCommitted)}/mo on top of optimized spend.
                        </span>
                      </li>
                    </ul>
                  </div>
                )}
              </div>

              {allowSpotCheck && <SpotCheckPanel line={line} />}
            </article>
          );
        })}
      </section>
    </div>
  );
}
