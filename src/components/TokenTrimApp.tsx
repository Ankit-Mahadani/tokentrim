"use client";

import { useMemo, useRef, useState, useSyncExternalStore } from "react";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  CopyPlus,
  FileSpreadsheet,
  Plus,
  RotateCcw,
  Sliders,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import { evaluatePortfolio } from "@/lib/cost-engine";
import { importUsageCsv, SAMPLE_USAGE_CSV } from "@/lib/csv-import";
import {
  MODEL_CATALOG,
  PROVIDER_META,
  getModelById,
  getModelsByProvider,
  type ProviderId,
} from "@/lib/models";
import { EXAMPLE_PLAIN_ENGLISH, WORKLOAD_PRESETS } from "@/lib/presets";
import {
  QUALITY_REQUIREMENTS,
  QUALITY_REQUIREMENT_LABELS,
  TASK_TYPES,
  TASK_TYPE_LABELS,
  type QualityRequirement,
  type TaskType,
  type WorkloadLine,
} from "@/lib/schemas";
import { LeadCaptureCard } from "./LeadCaptureCard";
import { ResultsView } from "./ResultsView";

const STORAGE_KEY = "tokentrim_workspace_v1";
const STORAGE_EVENT = "tokentrim-workspace-change";

const DEFAULT_LINE: WorkloadLine = {
  id: "line-default-1",
  name: "Primary Assistant",
  provider: "openai",
  modelId: "gpt-6.3-astra",
  requestsPerMonth: 60_000,
  avgInputTokens: 2_800,
  avgOutputTokens: 380,
  taskType: "chat",
  qualityRequirement: "good_enough",
  repeatedPrefixShare: 0.6,
  batchableShare: 0,
};

type IntakeTab = "ai" | "manual" | "csv";

interface PersistedWorkspace {
  activeTab: IntakeTab;
  plainText: string;
  workloads: WorkloadLine[];
  reviewRequired: boolean;
  assumptionsNote: string | null;
  hasCalculated: boolean;
}

const DEFAULT_WORKSPACE: PersistedWorkspace = {
  activeTab: "ai",
  plainText: EXAMPLE_PLAIN_ENGLISH,
  workloads: [DEFAULT_LINE],
  reviewRequired: false,
  assumptionsNote: null,
  hasCalculated: false,
};

function subscribeWorkspace(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const handler = () => callback();
  window.addEventListener("storage", handler);
  window.addEventListener(STORAGE_EVENT, handler);
  return () => {
    window.removeEventListener("storage", handler);
    window.removeEventListener(STORAGE_EVENT, handler);
  };
}

function getWorkspaceSnapshot(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

function getWorkspaceServerSnapshot(): string | null {
  return null;
}

function saveWorkspaceSnapshot(next: PersistedWorkspace) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event(STORAGE_EVENT));
  } catch {
    // ignore storage quota errors
  }
}

export function TokenTrimApp() {
  const rawWorkspace = useSyncExternalStore(
    subscribeWorkspace,
    getWorkspaceSnapshot,
    getWorkspaceServerSnapshot
  );

  const workspace = useMemo<PersistedWorkspace>(() => {
    if (!rawWorkspace) return DEFAULT_WORKSPACE;
    try {
      const parsed = JSON.parse(rawWorkspace) as Partial<PersistedWorkspace>;
      return {
        activeTab: parsed.activeTab ?? DEFAULT_WORKSPACE.activeTab,
        plainText:
          typeof parsed.plainText === "string"
            ? parsed.plainText
            : DEFAULT_WORKSPACE.plainText,
        workloads:
          Array.isArray(parsed.workloads) && parsed.workloads.length > 0
            ? parsed.workloads
            : DEFAULT_WORKSPACE.workloads,
        reviewRequired: Boolean(parsed.reviewRequired),
        assumptionsNote: parsed.assumptionsNote ?? null,
        hasCalculated: Boolean(parsed.hasCalculated),
      };
    } catch {
      return DEFAULT_WORKSPACE;
    }
  }, [rawWorkspace]);

  const {
    activeTab,
    plainText,
    workloads,
    reviewRequired,
    assumptionsNote,
    hasCalculated,
  } = workspace;

  const [aiLoading, setAiLoading] = useState(false);
  const [aiBanner, setAiBanner] = useState<{
    tone: "warning" | "info";
    text: string;
  } | null>(null);

  const [csvText, setCsvText] = useState("");
  const [csvWarnings, setCsvWarnings] = useState<string[]>([]);

  const resultsRef = useRef<HTMLDivElement | null>(null);
  const saveRef = useRef<HTMLDivElement | null>(null);

  function patchWorkspace(patch: Partial<PersistedWorkspace>) {
    saveWorkspaceSnapshot({ ...workspace, ...patch });
  }

  function setActiveTab(tab: IntakeTab) {
    patchWorkspace({ activeTab: tab });
  }

  function setPlainText(text: string) {
    patchWorkspace({ plainText: text });
  }

  const report = useMemo(() => {
    if (!hasCalculated || reviewRequired || workloads.length === 0) return null;
    return evaluatePortfolio(workloads);
  }, [hasCalculated, reviewRequired, workloads]);

  function applyPreset(presetLines: WorkloadLine[]) {
    setAiBanner(null);
    patchWorkspace({
      workloads: presetLines.map((l) => ({ ...l })),
      reviewRequired: false,
      assumptionsNote: null,
      hasCalculated: true,
      activeTab: "manual",
    });
    setTimeout(() => {
      resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 60);
  }

  async function handlePlainEnglishSubmit(e: React.FormEvent) {
    e.preventDefault();
    setAiLoading(true);
    setAiBanner(null);
    try {
      const res = await fetch("/api/intake", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description: plainText }),
      });
      const data = await res.json();

      if (!data.ok) {
        setAiBanner({
          tone: "warning",
          text:
            data.message ||
            "AI intake could not parse your text. Switched to manual editor below.",
        });
        setActiveTab("manual");
        return;
      }

      // Require explicit user review & edit before cost calculation
      patchWorkspace({
        workloads: data.workloadLines,
        assumptionsNote: data.assumptionsNote || null,
        reviewRequired: true,
        hasCalculated: false,
        activeTab: "manual",
      });
      setAiBanner({
        tone: "info",
        text: `Extracted ${data.workloadLines.length} workload line(s) via ${data.providerUsed}. Review highlighted inferred fields below before calculating.`,
      });
    } catch {
      setAiBanner({
        tone: "warning",
        text: "Network error calling AI intake. Switched to manual workload form below.",
      });
      setActiveTab("manual");
    } finally {
      setAiLoading(false);
    }
  }

  function handleCsvImport(textToParse: string) {
    const result = importUsageCsv(textToParse);
    setCsvWarnings(result.warnings);
    if (result.lines.length > 0) {
      patchWorkspace({
        workloads: result.lines,
        reviewRequired: true,
        assumptionsNote: `Imported ${result.rowsProcessed} usage CSV rows into ${result.lines.length} workload line(s). Review inferred task types before calculating.`,
        hasCalculated: false,
        activeTab: "manual",
      });
    }
  }

  function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = String(reader.result ?? "");
      setCsvText(content);
      handleCsvImport(content);
    };
    reader.readAsText(file);
  }

  function updateLine(index: number, patch: Partial<WorkloadLine>) {
    const nextLines = workloads.map((line, i) => {
      if (i !== index) return line;
      const next = { ...line, ...patch };
      if (patch.inferredFields === undefined && line.inferredFields?.length) {
        const editedKeys = Object.keys(patch);
        next.inferredFields = line.inferredFields.filter(
          (f) => !editedKeys.includes(f)
        );
      }
      return next;
    });
    patchWorkspace({ workloads: nextLines });
  }

  function addLine() {
    patchWorkspace({
      workloads: [
        ...workloads,
        {
          ...DEFAULT_LINE,
          id: `line-${Date.now()}-${workloads.length + 1}`,
          name: `Workload #${workloads.length + 1}`,
        },
      ],
    });
  }

  function duplicateLine(index: number) {
    const source = workloads[index];
    if (!source) return;
    patchWorkspace({
      workloads: [
        ...workloads,
        {
          ...source,
          id: `line-${Date.now()}-copy`,
          name: `${source.name} (Copy)`,
        },
      ],
    });
  }

  function removeLine(index: number) {
    if (workloads.length <= 1) return;
    patchWorkspace({
      workloads: workloads.filter((_, i) => i !== index),
    });
  }

  function confirmAndCalculate() {
    patchWorkspace({ reviewRequired: false, hasCalculated: true });
    setTimeout(() => {
      resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 60);
  }

  function resetAll() {
    setAiBanner(null);
    if (typeof window !== "undefined") {
      try {
        window.localStorage.removeItem(STORAGE_KEY);
        window.dispatchEvent(new Event(STORAGE_EVENT));
      } catch {
        // ignore
      }
    }
  }

  const providerList = Object.entries(PROVIDER_META) as Array<
    [ProviderId, (typeof PROVIDER_META)[ProviderId]]
  >;

  return (
    <div className="space-y-12 pb-16">
      {/* Hero Section */}
      <section className="mx-auto max-w-6xl px-4 pt-8 sm:px-6">
        <div className="rounded-3xl border border-slate-200/80 bg-white p-6 sm:p-10 shadow-xs">
          <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-lime-300 bg-lime-100/80 px-3 py-1 text-xs font-semibold text-slate-900">
                <span className="h-2 w-2 rounded-full bg-emerald-600" aria-hidden="true" />
                Free · Zero login · Deterministic pricing across 7 providers
              </div>
              <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-5xl">
                Stop paying frontier prices for classifier prompts.
              </h1>
              <p className="mt-4 text-base sm:text-lg text-slate-600 leading-relaxed">
                Audit your LLM API spend in 30 seconds across 7 providers — uncover model downgrades, caching, batching, and routing savings with zero login.
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <a
                  href="#calculator"
                  className="inline-flex items-center gap-2 rounded-full bg-slate-900 px-6 py-3 text-sm font-semibold text-white hover:bg-slate-800 transition-colors"
                >
                  Audit My LLM Spend
                  <ArrowRight className="h-4 w-4 text-lime-300" aria-hidden="true" />
                </a>
                <a
                  href="#presets"
                  className="rounded-full border border-slate-200 bg-slate-50 px-4 py-3 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
                >
                  Try a 1-Click Preset
                </a>
              </div>
            </div>

            {/* Visual 3-Step Flow Card */}
            <div className="lg:col-span-5 rounded-2xl border border-sky-100 bg-gradient-to-br from-sky-50 via-white to-lime-50/70 p-5 space-y-3">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                How TokenTrim Works
              </div>
              <div className="space-y-2.5">
                <div className="flex items-start gap-3 rounded-xl border border-slate-200/80 bg-white p-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-900 text-xs font-bold text-lime-300">
                    1
                  </span>
                  <div>
                    <div className="text-xs font-bold text-slate-900">Describe or Import</div>
                    <div className="text-[11px] text-slate-600">Plain English, manual form, or OpenAI/Anthropic CSV.</div>
                  </div>
                </div>
                <div className="flex items-start gap-3 rounded-xl border border-slate-200/80 bg-white p-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-900 text-xs font-bold text-lime-300">
                    2
                  </span>
                  <div>
                    <div className="text-xs font-bold text-slate-900">Review Inferred Tokens</div>
                    <div className="text-[11px] text-slate-600">Edit any AI-estimated counts before math runs.</div>
                  </div>
                </div>
                <div className="flex items-start gap-3 rounded-xl border border-lime-300 bg-lime-100/60 p-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-700 text-xs font-bold text-white">
                    3
                  </span>
                  <div>
                    <div className="text-xs font-bold text-slate-900">Deterministic Savings</div>
                    <div className="text-[11px] text-slate-700">Zero double-counting + shareable `/r/` report card.</div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 1-Click Presets */}
          <div id="presets" className="mt-8 border-t border-slate-100 pt-6">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Section 0 · Instant 1-Click Presets
              </span>
              <span className="text-xs text-slate-500">Load real-world workloads in 1 click</span>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              {WORKLOAD_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyPreset(preset.lines)}
                  className="group rounded-2xl border border-slate-200 bg-slate-50/70 p-4 text-left hover:border-lime-400 hover:bg-lime-50/40 transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-white border border-slate-200 px-2.5 py-0.5 text-[11px] font-semibold text-slate-800">
                      {preset.badge}
                    </span>
                    <span className="text-xs font-semibold text-slate-500 group-hover:text-slate-950">
                      Load →
                    </span>
                  </div>
                  <div className="mt-2 text-sm font-bold text-slate-900">
                    {preset.title}
                  </div>
                  <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                    {preset.subtitle}
                  </p>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Main Calculator Workbench */}
      <section
        id="calculator"
        aria-label="LLM Workload Audit Calculator"
        className="mx-auto max-w-6xl px-4 sm:px-6 space-y-8"
      >
        <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
          {/* Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-4 py-3 sm:px-6">
            <div role="tablist" aria-label="Workload intake methods" className="flex flex-wrap gap-2">
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "ai"}
                onClick={() => setActiveTab("ai")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                  activeTab === "ai"
                    ? "bg-slate-900 text-white"
                    : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-100"
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                1. Describe in Plain English (AI)
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "manual"}
                onClick={() => setActiveTab("manual")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                  activeTab === "manual"
                    ? "bg-slate-900 text-white"
                    : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-100"
                }`}
              >
                <Sliders className="h-3.5 w-3.5" aria-hidden="true" />
                2. Workload Form ({workloads.length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "csv"}
                onClick={() => setActiveTab("csv")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                  activeTab === "csv"
                    ? "bg-slate-900 text-white"
                    : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-100"
                }`}
              >
                <FileSpreadsheet className="h-3.5 w-3.5" aria-hidden="true" />
                3. Import Usage CSV
              </button>
            </div>

            <button
              type="button"
              onClick={resetAll}
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset
            </button>
          </div>

          <div className="p-5 sm:p-6">
            {aiBanner && (
              <div
                role="status"
                className={`mb-5 flex items-start gap-2.5 rounded-xl border px-4 py-3 text-xs ${
                  aiBanner.tone === "warning"
                    ? "border-amber-200 bg-amber-50 text-amber-900"
                    : "border-indigo-200 bg-indigo-50 text-indigo-900"
                }`}
              >
                {aiBanner.tone === "warning" ? (
                  <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-700" aria-hidden="true" />
                ) : (
                  <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-indigo-700" aria-hidden="true" />
                )}
                <span>{aiBanner.text}</span>
              </div>
            )}

            {/* TAB 1: PLAIN ENGLISH AI INTAKE */}
            {activeTab === "ai" && (
              <form onSubmit={handlePlainEnglishSubmit} className="space-y-4">
                <div>
                  <label
                    htmlFor="plain-english-input"
                    className="block text-sm font-semibold text-slate-900"
                  >
                    Describe your LLM workloads in plain English
                  </label>
                  <p className="mt-1 text-xs text-slate-600">
                    No need to guess exact token counts — our AI extractor maps your note into structured fields for you to review before any cost is calculated.
                  </p>
                  <textarea
                    id="plain-english-input"
                    rows={4}
                    maxLength={1500}
                    value={plainText}
                    onChange={(e) => setPlainText(e.target.value)}
                    placeholder={EXAMPLE_PLAIN_ENGLISH}
                    className="mt-2.5 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                  />
                  <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-500">
                    <span>
                      Protected by IP rate limiting + $5/day global spend cap
                    </span>
                    <span className="font-mono">{plainText.length}/1500</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="submit"
                    disabled={aiLoading || plainText.trim().length < 10}
                    className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 transition-colors"
                  >
                    <Sparkles className="h-4 w-4" aria-hidden="true" />
                    {aiLoading
                      ? "Extracting structured lines..."
                      : "Extract Workloads for Review →"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab("manual")}
                    className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Skip AI &amp; Fill Manually
                  </button>
                </div>
              </form>
            )}

            {/* TAB 2: MANUAL WORKLOAD EDITOR + REVIEW GATE */}
            {activeTab === "manual" && (
              <div className="space-y-5">
                {reviewRequired && (
                  <div className="rounded-xl border-2 border-amber-300 bg-amber-50 p-4">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <h2 className="text-sm font-bold text-amber-950">
                          Review extracted fields before calculating
                        </h2>
                        <p className="mt-0.5 text-xs text-amber-900">
                          {assumptionsNote ||
                            "Fields tagged with 'Inferred' were estimated from your description. Edit anything below, then confirm."}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={confirmAndCalculate}
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-slate-800 shrink-0"
                      >
                        Confirm &amp; Calculate Savings
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                )}

                {workloads.map((line, idx) => {
                  const providerModels = getModelsByProvider(
                    line.provider as ProviderId
                  );
                  const inferred = new Set(line.inferredFields ?? []);
                  const badge = (field: string) =>
                    inferred.has(field) ? (
                      <span className="ml-1.5 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                        Inferred
                      </span>
                    ) : null;

                  return (
                    <div
                      key={line.id}
                      className="rounded-2xl border border-slate-200 bg-slate-50/50 p-4 sm:p-5 space-y-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex-1 min-w-[200px]">
                          <label
                            htmlFor={`name-${line.id}`}
                            className="sr-only"
                          >
                            Workload name
                          </label>
                          <input
                            id={`name-${line.id}`}
                            type="text"
                            value={line.name}
                            maxLength={100}
                            onChange={(e) =>
                              updateLine(idx, { name: e.target.value })
                            }
                            className="w-full max-w-sm rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-bold text-slate-900 focus:border-indigo-500 focus:outline-none"
                          />
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => duplicateLine(idx)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                          >
                            <CopyPlus className="h-3.5 w-3.5" aria-hidden="true" />
                            Duplicate
                          </button>
                          {workloads.length > 1 && (
                            <button
                              type="button"
                              onClick={() => removeLine(idx)}
                              aria-label={`Remove ${line.name}`}
                              className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-50"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              Remove
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        <div>
                          <label
                            htmlFor={`prov-${line.id}`}
                            className="block text-xs font-semibold text-slate-700"
                          >
                            Provider
                          </label>
                          <select
                            id={`prov-${line.id}`}
                            value={line.provider}
                            onChange={(e) => {
                              const nextProvider = e.target.value as ProviderId;
                              const firstModel =
                                getModelsByProvider(nextProvider)[0] ??
                                MODEL_CATALOG[0];
                              updateLine(idx, {
                                provider: nextProvider,
                                modelId: firstModel.id,
                              });
                            }}
                            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-900"
                          >
                            {providerList.map(([id, meta]) => (
                              <option key={id} value={id}>
                                {meta.label}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label
                            htmlFor={`model-${line.id}`}
                            className="block text-xs font-semibold text-slate-700"
                          >
                            Current Model {badge("modelId")}
                          </label>
                          <select
                            id={`model-${line.id}`}
                            value={line.modelId}
                            onChange={(e) => {
                              const m = getModelById(e.target.value);
                              updateLine(idx, {
                                modelId: e.target.value,
                                provider: m?.provider ?? line.provider,
                              });
                            }}
                            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-900"
                          >
                            {(providerModels.length > 0
                              ? providerModels
                              : MODEL_CATALOG
                            ).map((m) => (
                              <option key={m.id} value={m.id}>
                                {m.name} (${m.inputPer1M}/${m.outputPer1M} per 1M)
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label
                            htmlFor={`req-${line.id}`}
                            className="block text-xs font-semibold text-slate-700"
                          >
                            Requests / month {badge("requestsPerMonth")}
                          </label>
                          <input
                            id={`req-${line.id}`}
                            type="number"
                            min={1}
                            max={1_000_000_000}
                            value={line.requestsPerMonth}
                            onChange={(e) =>
                              updateLine(idx, {
                                requestsPerMonth: Math.max(
                                  1,
                                  Number(e.target.value) || 1
                                ),
                              })
                            }
                            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-mono text-slate-900"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor={`task-${line.id}`}
                            className="block text-xs font-semibold text-slate-700"
                          >
                            Task type {badge("taskType")}
                          </label>
                          <select
                            id={`task-${line.id}`}
                            value={line.taskType}
                            onChange={(e) =>
                              updateLine(idx, {
                                taskType: e.target.value as TaskType,
                              })
                            }
                            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-900"
                          >
                            {TASK_TYPES.map((t) => (
                              <option key={t} value={t}>
                                {TASK_TYPE_LABELS[t]}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label
                            htmlFor={`in-${line.id}`}
                            className="block text-xs font-semibold text-slate-700"
                          >
                            Avg input tokens / req {badge("avgInputTokens")}
                          </label>
                          <input
                            id={`in-${line.id}`}
                            type="number"
                            min={1}
                            max={2_000_000}
                            value={line.avgInputTokens}
                            onChange={(e) =>
                              updateLine(idx, {
                                avgInputTokens: Math.max(
                                  1,
                                  Number(e.target.value) || 1
                                ),
                              })
                            }
                            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-mono text-slate-900"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor={`out-${line.id}`}
                            className="block text-xs font-semibold text-slate-700"
                          >
                            Avg output tokens / req {badge("avgOutputTokens")}
                          </label>
                          <input
                            id={`out-${line.id}`}
                            type="number"
                            min={0}
                            max={500_000}
                            value={line.avgOutputTokens}
                            onChange={(e) =>
                              updateLine(idx, {
                                avgOutputTokens: Math.max(
                                  0,
                                  Number(e.target.value) || 0
                                ),
                              })
                            }
                            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-mono text-slate-900"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor={`qual-${line.id}`}
                            className="block text-xs font-semibold text-slate-700"
                          >
                            Quality requirement {badge("qualityRequirement")}
                          </label>
                          <select
                            id={`qual-${line.id}`}
                            value={line.qualityRequirement}
                            onChange={(e) =>
                              updateLine(idx, {
                                qualityRequirement: e.target
                                  .value as QualityRequirement,
                              })
                            }
                            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-900"
                          >
                            {QUALITY_REQUIREMENTS.map((q) => (
                              <option key={q} value={q}>
                                {QUALITY_REQUIREMENT_LABELS[q].label}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label
                              htmlFor={`pref-${line.id}`}
                              className="block text-[11px] font-semibold text-slate-700"
                            >
                              Repeated prefix % {badge("repeatedPrefixShare")}
                            </label>
                            <input
                              id={`pref-${line.id}`}
                              type="number"
                              min={0}
                              max={95}
                              value={Math.round(line.repeatedPrefixShare * 100)}
                              onChange={(e) =>
                                updateLine(idx, {
                                  repeatedPrefixShare: Math.min(
                                    0.95,
                                    Math.max(0, Number(e.target.value) / 100)
                                  ),
                                })
                              }
                              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-mono text-slate-900"
                            />
                          </div>
                          <div>
                            <label
                              htmlFor={`batch-${line.id}`}
                              className="block text-[11px] font-semibold text-slate-700"
                            >
                              24h Batchable % {badge("batchableShare")}
                            </label>
                            <input
                              id={`batch-${line.id}`}
                              type="number"
                              min={0}
                              max={100}
                              value={Math.round(line.batchableShare * 100)}
                              onChange={(e) =>
                                updateLine(idx, {
                                  batchableShare: Math.min(
                                    1,
                                    Math.max(0, Number(e.target.value) / 100)
                                  ),
                                })
                              }
                              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-mono text-slate-900"
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <button
                    type="button"
                    onClick={addLine}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    Add Another Workload Line
                  </button>

                  <button
                    type="button"
                    onClick={confirmAndCalculate}
                    className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 text-sm font-semibold text-white hover:bg-emerald-700 transition-colors"
                  >
                    {reviewRequired
                      ? "Confirm & Calculate Savings"
                      : "Calculate Cost Breakdown"}
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}

            {/* TAB 3: CLIENT-SIDE USAGE CSV IMPORT */}
            {activeTab === "csv" && (
              <div className="space-y-4">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h2 className="text-sm font-bold text-slate-900">
                      Import OpenAI or Anthropic Usage CSV (100% in-browser)
                    </h2>
                    <p className="text-xs text-slate-600">
                      Upload your console usage export CSV or paste CSV rows below. Raw logs never leave your browser.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setCsvText(SAMPLE_USAGE_CSV);
                      handleCsvImport(SAMPLE_USAGE_CSV);
                    }}
                    className="rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 shrink-0"
                  >
                    Load Sample Usage CSV
                  </button>
                </div>

                <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-6 text-xs font-medium text-slate-600 hover:border-indigo-400 hover:bg-indigo-50/30">
                  <Upload className="h-4 w-4 text-slate-500" aria-hidden="true" />
                  <span>Choose a `.csv` export file from your computer</span>
                  <input
                    type="file"
                    accept=".csv,text/csv"
                    onChange={handleFileUpload}
                    className="sr-only"
                  />
                </label>

                <textarea
                  rows={4}
                  value={csvText}
                  onChange={(e) => setCsvText(e.target.value)}
                  placeholder="date,model,num_requests,input_tokens,output_tokens,cached_tokens..."
                  aria-label="Paste usage CSV text"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-slate-900"
                />

                {csvWarnings.length > 0 && (
                  <ul className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 space-y-1">
                    {csvWarnings.map((w, i) => (
                      <li key={i}>• {w}</li>
                    ))}
                  </ul>
                )}

                <button
                  type="button"
                  onClick={() => handleCsvImport(csvText)}
                  disabled={csvText.trim().length < 10}
                  className="rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
                >
                  Parse CSV into Workload Lines →
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Results + Post-Result Lead Capture */}
        {report && (
          <div ref={resultsRef} className="space-y-8 pt-2">
            <ResultsView
              report={report}
              allowSpotCheck
              onScrollToSave={() =>
                saveRef.current?.scrollIntoView({
                  behavior: "smooth",
                  block: "start",
                })
              }
            />
            <div ref={saveRef}>
              <LeadCaptureCard workloads={workloads} report={report} />
            </div>
          </div>
        )}
      </section>

      {/* Social Proof (Explicitly labeled mocked) + FAQ */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6 space-y-10 pt-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold text-slate-900">
              How engineering teams use TokenTrim
            </h2>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
              Sample social proof (mocked pre-launch)
            </span>
          </div>
          <div className="mt-4 grid gap-4 md:grid-cols-3">
            <blockquote className="rounded-xl border border-slate-100 bg-slate-50 p-4 text-xs text-slate-700">
              “We thought our bill was high because of chat volume. TokenTrim showed 62% of spend was a nightly ticket tagger running on GPT-6.3 Astra.”
              <footer className="mt-2 font-semibold text-slate-900">
                — VP Eng, Series A B2B SaaS (Mocked)
              </footer>
            </blockquote>
            <blockquote className="rounded-xl border border-slate-100 bg-slate-50 p-4 text-xs text-slate-700">
              “The cache TTL warning stopped us from enabling 5-min caching on a low-frequency cron that would have cost more in write premiums.”
              <footer className="mt-2 font-semibold text-slate-900">
                — Staff ML Engineer, Fintech (Mocked)
              </footer>
            </blockquote>
            <blockquote className="rounded-xl border border-slate-100 bg-slate-50 p-4 text-xs text-slate-700">
              “Shared the public `/r/` link with our CFO in Slack—no login wall, clean waterfall chart, zero leaked email info.”
              <footer className="mt-2 font-semibold text-slate-900">
                — Co-founder, DevTools Startup (Mocked)
              </footer>
            </blockquote>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="text-lg font-bold text-slate-900">
            Frequently Asked Questions
          </h2>
          <dl className="mt-4 grid gap-5 sm:grid-cols-2 text-sm">
            <div>
              <dt className="font-semibold text-slate-900">Is my data stored?</dt>
              <dd className="mt-1 text-xs text-slate-600 leading-relaxed">
                Calculator inputs stay in your browser’s local storage until you click Save Report. When saved, your email and company name are stored privately for delivery and stripped from the public shareable URL.
              </dd>
            </div>
            <div>
              <dt className="font-semibold text-slate-900">How accurate is this?</dt>
              <dd className="mt-1 text-xs text-slate-600 leading-relaxed">
                Every token price traces to official provider rate cards checked December 2026. All savings math is 100% deterministic code—levers are applied sequentially without double-counting, and cache TTL write premiums are explicitly modeled.
              </dd>
            </div>
            <div>
              <dt className="font-semibold text-slate-900">
                Why shouldn’t I just use an LLM to estimate my savings?
              </dt>
              <dd className="mt-1 text-xs text-slate-600 leading-relaxed">
                LLMs hallucinate pricing tables and double-count overlapping discounts. We use AI solely to parse plain-English descriptions into structured JSON for your review—never for financial math.
              </dd>
            </div>
            <div>
              <dt className="font-semibold text-slate-900">
                What happens if I’m already using the cheapest model?
              </dt>
              <dd className="mt-1 text-xs text-slate-600 leading-relaxed">
                If your savings are under $50/month, TokenTrim tells you honestly not to waste engineering cycles and lets you opt into price-drop alerts instead.
              </dd>
            </div>
            <div>
              <dt className="font-semibold text-slate-900">
                How does Meterline’s 20% committed discount stack?
              </dt>
              <dd className="mt-1 text-xs text-slate-600 leading-relaxed">
                Self-serve optimizations (downgrade, caching, batch, routing) run first; Meterline’s 20% committed-use discount is shown separately on top of your post-optimization spend.
              </dd>
            </div>
          </dl>
        </div>
      </section>
    </div>
  );
}
