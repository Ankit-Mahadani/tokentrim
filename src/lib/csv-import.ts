import { MODEL_CATALOG, getModelById } from "./models";
import type { TaskType, WorkloadLine } from "./schemas";

export interface CsvImportResult {
  lines: WorkloadLine[];
  warnings: string[];
  rowsProcessed: number;
}

/**
 * Lightweight RFC-4180 CSV parser (handles quoted commas and escaped quotes).
 */
export function parseCsvRows(csvText: string): string[][] {
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentField = "";
  let inQuotes = false;

  const normalized = csvText.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  for (let i = 0; i < normalized.length; i++) {
    const ch = normalized[i];
    if (inQuotes) {
      if (ch === '"' && normalized[i + 1] === '"') {
        currentField += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        currentField += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      currentRow.push(currentField.trim());
      currentField = "";
    } else if (ch === "\n") {
      currentRow.push(currentField.trim());
      if (currentRow.some((cell) => cell.length > 0)) {
        rows.push(currentRow);
      }
      currentRow = [];
      currentField = "";
    } else {
      currentField += ch;
    }
  }

  currentRow.push(currentField.trim());
  if (currentRow.some((cell) => cell.length > 0)) {
    rows.push(currentRow);
  }
  return rows;
}

function matchModelFromCsvName(rawModel: string): string {
  const clean = rawModel.toLowerCase().trim();
  const exact = getModelById(clean);
  if (exact) return exact.id;

  const aliases: Array<[RegExp, string]> = [
    [/gpt-?6\.3|astra|gpt-?4o(?!-mini)|gpt-?4\.5|gpt-?5/i, "gpt-6.3-astra"],
    [/gpt-?6\.2|sol|gpt-?4\.1/i, "gpt-6.2-sol"],
    [/luna|mini|nano|gpt-?3\.5/i, "gpt-6-luna"],
    [/fable/i, "claude-fable-5.2"],
    [/opus/i, "claude-opus-5.5"],
    [/sonnet/i, "claude-sonnet-5.5"],
    [/haiku/i, "claude-haiku-5.5"],
    [/carbon/i, "gemini-4-carbon"],
    [/neon/i, "gemini-4-neon"],
    [/hydrogen|gemini.*pro/i, "gemini-4-hydrogen"],
    [/flash-?lite|flash/i, "gemini-3.1-flash-lite"],
    [/mistral.*large.*4/i, "mistral-large-4"],
    [/mistral.*large/i, "mistral-large-3"],
    [/mistral.*small|ministral/i, "mistral-small-4"],
    [/deepseek.*pro|reasoner|r1/i, "deepseek-v4-pro"],
    [/deepseek/i, "deepseek-v4.1-flash"],
    [/405b/i, "llama-3.1-405b"],
    [/70b/i, "llama-3.3-70b"],
    [/8b/i, "llama-3.1-8b-turbo"],
    [/qwen/i, "qwen-3.8-27b-groq"],
    [/120b/i, "gpt-oss-120b-groq"],
    [/20b/i, "gpt-oss-20b-groq"],
  ];

  for (const [pattern, targetId] of aliases) {
    if (pattern.test(clean)) return targetId;
  }

  const byName = MODEL_CATALOG.find((m) =>
    m.name.toLowerCase().includes(clean)
  );
  return byName?.id ?? "gpt-6.2-sol";
}

function guessTaskFromModelAndTokens(
  avgInput: number,
  avgOutput: number
): TaskType {
  if (avgOutput <= 120) return "classification_extraction";
  if (avgInput >= 6000 && avgOutput <= 1000) return "rag_qa";
  return "chat";
}

/**
 * Parses OpenAI, Anthropic, or generic usage export CSVs client-side into WorkloadLines.
 * Expected headers (flexible matching): model, requests/num_requests/count, input_tokens/context_tokens, output_tokens/generated_tokens.
 */
export function importUsageCsv(csvText: string): CsvImportResult {
  const rows = parseCsvRows(csvText);
  if (rows.length < 2) {
    return {
      lines: [],
      warnings: ["CSV must include a header row and at least one data row."],
      rowsProcessed: 0,
    };
  }

  const headers = rows[0].map((h) => h.toLowerCase().replace(/\s+/g, "_"));
  const findCol = (candidates: string[]) =>
    headers.findIndex((h) => candidates.some((c) => h.includes(c)));

  const modelCol = findCol(["model"]);
  const reqCol = findCol(["request", "count", "calls", "n_requests"]);
  const inCol = findCol(["input_token", "context_token", "prompt_token", "input"]);
  const outCol = findCol([
    "output_token",
    "generated_token",
    "completion_token",
    "output",
  ]);
  const cachedCol = findCol(["cached", "cache_read"]);

  if (modelCol === -1 || inCol === -1) {
    return {
      lines: [],
      warnings: [
        "Could not find required 'model' and 'input_tokens' columns in CSV header.",
      ],
      rowsProcessed: 0,
    };
  }

  const grouped = new Map<
    string,
    {
      rawModel: string;
      requests: number;
      inputTokens: number;
      outputTokens: number;
      cachedTokens: number;
    }
  >();

  const warnings: string[] = [];
  let rowsProcessed = 0;

  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    const rawModel = row[modelCol] || "";
    if (!rawModel) continue;

    const requests =
      reqCol !== -1 ? Math.max(1, Number(row[reqCol]) || 1) : 1000;
    const inputTokens = Math.max(0, Number(row[inCol]) || 0);
    const outputTokens =
      outCol !== -1 ? Math.max(0, Number(row[outCol]) || 0) : 0;
    const cachedTokens =
      cachedCol !== -1 ? Math.max(0, Number(row[cachedCol]) || 0) : 0;

    if (inputTokens === 0 && outputTokens === 0) continue;

    rowsProcessed++;
    const mappedId = matchModelFromCsvName(rawModel);
    const existing = grouped.get(mappedId) ?? {
      rawModel,
      requests: 0,
      inputTokens: 0,
      outputTokens: 0,
      cachedTokens: 0,
    };
    existing.requests += requests;
    existing.inputTokens += inputTokens;
    existing.outputTokens += outputTokens;
    existing.cachedTokens += cachedTokens;
    grouped.set(mappedId, existing);
  }

  if (grouped.size === 0) {
    return {
      lines: [],
      warnings: ["No non-zero token usage rows found in CSV."],
      rowsProcessed: 0,
    };
  }

  const lines: WorkloadLine[] = [];
  let idx = 1;
  for (const [modelId, agg] of grouped.entries()) {
    const model = getModelById(modelId);
    if (!model) continue;

    const avgIn = Math.max(1, Math.round(agg.inputTokens / agg.requests));
    const avgOut = Math.max(0, Math.round(agg.outputTokens / agg.requests));
    const cachedRatio =
      agg.inputTokens > 0
        ? Math.min(0.9, Math.round((agg.cachedTokens / agg.inputTokens) * 100) / 100)
        : 0.25;

    if (agg.rawModel.toLowerCase() !== model.id) {
      warnings.push(
        `Mapped CSV model "${agg.rawModel}" to catalog model "${model.name}".`
      );
    }

    lines.push({
      id: `csv-${idx++}-${model.id}`,
      name: `${model.name} Usage (CSV)`,
      provider: model.provider,
      modelId: model.id,
      requestsPerMonth: Math.max(1, Math.round(agg.requests)),
      avgInputTokens: avgIn,
      avgOutputTokens: avgOut,
      taskType: guessTaskFromModelAndTokens(avgIn, avgOut),
      qualityRequirement: "good_enough",
      repeatedPrefixShare: cachedRatio,
      batchableShare: 0,
      inferredFields: ["taskType", "qualityRequirement", "batchableShare"],
    });
  }

  return { lines, warnings, rowsProcessed };
}

export const SAMPLE_USAGE_CSV = `date,model,num_requests,input_tokens,output_tokens,cached_tokens
2026-12-01,gpt-6.3-astra,45000,135000000,18000000,40000000
2026-12-02,claude-opus-5.5,120000,144000000,10800000,0`;
