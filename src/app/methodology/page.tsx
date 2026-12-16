import type { Metadata } from "next";
import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { MODEL_CATALOG } from "@/lib/models";
import { TASK_TYPES, TASK_TYPE_LABELS } from "@/lib/schemas";

export const metadata: Metadata = {
  title: "Pricing & Quality Tiers Methodology",
  description:
    "Every token price, prompt-caching multiplier, batch discount, and benchmark quality tier used in TokenTrim's deterministic cost engine.",
};

export default function MethodologyPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 mx-auto max-w-6xl w-full px-4 py-10 sm:px-6 space-y-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
              Verified Pricing &amp; Quality Tiers (Dec 2026)
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Every recommendation in TokenTrim runs on deterministic code using these published rate cards and task-specific quality tiers.
            </p>
          </div>
          <Link
            href="/"
            className="rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-slate-800 shrink-0"
          >
            ← Back to Calculator
          </Link>
        </div>

        <section className="rounded-2xl border border-slate-200 bg-white overflow-x-auto shadow-xs">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="px-4 py-3 font-semibold">Provider &amp; Model</th>
                <th className="px-4 py-3 font-semibold">Tier</th>
                <th className="px-4 py-3 font-semibold">Input / 1M</th>
                <th className="px-4 py-3 font-semibold">Output / 1M</th>
                <th className="px-4 py-3 font-semibold">Cache Read / 1M</th>
                <th className="px-4 py-3 font-semibold">Batch API</th>
                <th className="px-4 py-3 font-semibold">Context</th>
                <th className="px-4 py-3 font-semibold text-right">Sources</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {MODEL_CATALOG.map((m) => (
                <tr key={m.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3">
                    <div className="font-semibold text-slate-900">{m.name}</div>
                    <div className="text-slate-500">{m.providerLabel}</div>
                  </td>
                  <td className="px-4 py-3 capitalize font-medium text-slate-700">
                    {m.tierCategory}
                  </td>
                  <td className="px-4 py-3 font-mono tabular-nums">
                    ${m.inputPer1M.toFixed(3).replace(/\.?0+$/, "")}
                  </td>
                  <td className="px-4 py-3 font-mono tabular-nums">
                    ${m.outputPer1M.toFixed(3).replace(/\.?0+$/, "")}
                  </td>
                  <td className="px-4 py-3 font-mono tabular-nums">
                    {m.supportsPromptCaching
                      ? `$${m.cacheReadPer1M} (${m.cacheWriteMultiplier}x write)`
                      : "—"}
                  </td>
                  <td className="px-4 py-3">
                    {m.supportsBatch ? `${Math.round(m.batchDiscount * 100)}% off` : "—"}
                  </td>
                  <td className="px-4 py-3 font-mono tabular-nums">
                    {(m.contextWindow / 1000).toFixed(0)}k
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <a
                      href={m.pricingSourceUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-0.5 text-indigo-600 hover:underline mr-2"
                    >
                      Pricing
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                    <a
                      href={m.benchmarkSourceUrl}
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
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white overflow-x-auto shadow-xs">
          <div className="px-5 py-4 border-b border-slate-200">
            <h2 className="text-base font-bold text-slate-900">
              Task-Specific Quality Tier Matrix
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              A model can be &ldquo;strong&rdquo; for classification/extraction while remaining &ldquo;economy&rdquo; for multi-step agentic tool use.
            </p>
          </div>
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="px-4 py-3 font-semibold">Model</th>
                {TASK_TYPES.map((t) => (
                  <th key={t} className="px-3 py-3 font-semibold">
                    {TASK_TYPE_LABELS[t]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {MODEL_CATALOG.map((m) => (
                <tr key={m.id}>
                  <td className="px-4 py-2.5 font-semibold text-slate-900">
                    {m.name}
                  </td>
                  {TASK_TYPES.map((t) => (
                    <td key={t} className="px-3 py-2.5 capitalize">
                      <span
                        className={`inline-block rounded-full px-2 py-0.5 text-[11px] font-medium ${
                          m.qualityByTask[t] === "frontier"
                            ? "bg-indigo-100 text-indigo-800"
                            : m.qualityByTask[t] === "strong"
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {m.qualityByTask[t]} ({m.capabilityScore[t]})
                      </span>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </main>
    </div>
  );
}
