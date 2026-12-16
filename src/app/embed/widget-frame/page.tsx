"use client";

import { useMemo, useState } from "react";
import { evaluateWorkloadLine } from "@/lib/cost-engine";
import { MODEL_CATALOG } from "@/lib/models";
import type { TaskType } from "@/lib/schemas";

export default function WidgetFramePage() {
  const [modelId, setModelId] = useState("gpt-6.3-astra");
  const [requests, setRequests] = useState(50_000);
  const [taskType, setTaskType] = useState<TaskType>("classification_extraction");

  const result = useMemo(
    () =>
      evaluateWorkloadLine({
        id: "widget-line",
        name: "Embedded Estimate",
        provider: "openai",
        modelId,
        requestsPerMonth: requests,
        avgInputTokens: 2000,
        avgOutputTokens: 250,
        taskType,
        qualityRequirement: "good_enough",
        repeatedPrefixShare: 0.4,
        batchableShare: 0.2,
      }),
    [modelId, requests, taskType]
  );

  return (
    <div className="p-5 bg-white text-slate-900 space-y-4">
      <div className="flex items-center justify-between">
        <span className="text-sm font-bold">TokenTrim Quick Estimator</span>
        <a
          href="/"
          target="_blank"
          rel="noreferrer"
          className="text-xs font-semibold text-indigo-600 hover:underline"
        >
          Full Audit →
        </a>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div>
          <label className="block text-[11px] font-semibold text-slate-600">
            Current Model
          </label>
          <select
            value={modelId}
            onChange={(e) => setModelId(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
          >
            {MODEL_CATALOG.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-[11px] font-semibold text-slate-600">
            Requests / month
          </label>
          <input
            type="number"
            min={100}
            value={requests}
            onChange={(e) => setRequests(Math.max(100, Number(e.target.value) || 100))}
            className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-mono"
          />
        </div>
        <div>
          <label className="block text-[11px] font-semibold text-slate-600">
            Task
          </label>
          <select
            value={taskType}
            onChange={(e) => setTaskType(e.target.value as TaskType)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
          >
            <option value="classification_extraction">Classification / Tagging</option>
            <option value="chat">Chat Assistant</option>
            <option value="rag_qa">RAG / Q&amp;A</option>
            <option value="summarisation">Summarisation</option>
            <option value="code_generation">Code Generation</option>
          </select>
        </div>
      </div>

      <div className="rounded-xl bg-slate-900 p-4 text-white flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-[11px] text-emerald-300 uppercase font-semibold">
            Estimated Annual Savings
          </div>
          <div className="text-2xl font-bold font-mono">
            ${Math.round(result.annualSavings).toLocaleString()}/yr
          </div>
        </div>
        <div className="text-xs text-slate-300">
          Recommended: <strong className="text-white">{result.recommendedModel.name}</strong>
        </div>
      </div>
    </div>
  );
}
