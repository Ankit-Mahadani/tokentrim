import { MODEL_CATALOG, getModelById } from "./models";
import {
  IntakeLLMOutputSchema,
  type IntakeLLMOutput,
  type WorkloadLine,
} from "./schemas";

export const INTAKE_SYSTEM_PROMPT = `You are a structured workload extraction parser for TokenTrim, an LLM cost audit tool.
Your ONLY job is to translate a user's plain-English description of their LLM API workloads into strict JSON matching the schema below.
Do NOT invent pricing or calculate costs. Do NOT output markdown prose outside the JSON object.

Valid modelId values (pick the closest current match for the user's description):
${MODEL_CATALOG.map(
  (m) => `- "${m.id}" (${m.name}, provider: ${m.providerLabel}, tier: ${m.tierCategory})`
).join("\n")}

Model mapping rules when user gives legacy or generic names:
- "GPT-4", "GPT-4o", "GPT-5", "flagship OpenAI" -> "gpt-6.3-astra"
- "GPT-4o-mini", "GPT-3.5", "small OpenAI" -> "gpt-6-luna"
- "Claude Opus", "Claude flagship" -> "claude-opus-5.5"
- "Claude Sonnet", "Claude mid-tier" -> "claude-sonnet-5.5"
- "Claude Haiku" -> "claude-haiku-5.5"
- "Gemini Pro", "Gemini flagship" -> "gemini-4-carbon"
- "Gemini Flash" -> "gemini-4-hydrogen"
- "Llama 70B" -> "llama-3.3-70b"
- "Llama 8B" -> "llama-3.1-8b-turbo"

Task types: "chat" | "classification_extraction" | "summarisation" | "code_generation" | "rag_qa" | "agentic_multistep"
Quality requirements: "must_stay_frontier" | "good_enough" | "cheapest_that_works"

Estimation heuristics when user omits exact numbers:
- "short prompt" -> avgInputTokens: 400; "long system prompt" / "RAG docs" -> avgInputTokens: 3500; "huge context" -> avgInputTokens: 15000
- classification/tagging -> avgOutputTokens: 60; chat -> avgOutputTokens: 350; summarisation -> avgOutputTokens: 500; code -> avgOutputTokens: 650
- "long system prompt" or "shared context" -> repeatedPrefixShare: 0.65; otherwise 0.25
- "nightly", "offline", "batch", "async", "cron" -> batchableShare: 1.0; live user-facing chat -> batchableShare: 0.0

CRITICAL: For every workload line, populate "inferredFields" with the exact field names that you had to estimate or assume (any subset of: "modelId", "requestsPerMonth", "avgInputTokens", "avgOutputTokens", "taskType", "qualityRequirement", "repeatedPrefixShare", "batchableShare").

Return ONLY a single JSON object matching:
{
  "lines": [
    {
      "name": "string",
      "modelId": "string (must be one of the valid modelId values above)",
      "requestsPerMonth": integer,
      "avgInputTokens": integer,
      "avgOutputTokens": integer,
      "taskType": "chat | classification_extraction | summarisation | code_generation | rag_qa | agentic_multistep",
      "qualityRequirement": "must_stay_frontier | good_enough | cheapest_that_works",
      "repeatedPrefixShare": number between 0 and 0.95,
      "batchableShare": number between 0 and 1,
      "inferredFields": ["string"]
    }
  ],
  "assumptionsNote": "1 short sentence summarizing what was inferred"
}`;

export type ParseValidationResult =
  | {
      ok: true;
      data: IntakeLLMOutput;
      workloadLines: WorkloadLine[];
    }
  | {
      ok: false;
      error: string;
    };

/**
 * Extracts and strictly validates LLM JSON output against IntakeLLMOutputSchema
 * and verifies every modelId exists in our verified MODEL_CATALOG.
 */
export function parseAndValidateIntakeResponse(
  rawText: string
): ParseValidationResult {
  if (!rawText || typeof rawText !== "string") {
    return { ok: false, error: "Empty response from LLM." };
  }

  let cleaned = rawText.trim();
  const fenceMatch = cleaned.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch && fenceMatch[1]) {
    cleaned = fenceMatch[1].trim();
  } else {
    const firstBrace = cleaned.indexOf("{");
    const lastBrace = cleaned.lastIndexOf("}");
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      cleaned = cleaned.slice(firstBrace, lastBrace + 1);
    }
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(cleaned);
  } catch {
    return { ok: false, error: "LLM output was not valid JSON." };
  }

  const zodResult = IntakeLLMOutputSchema.safeParse(parsedJson);
  if (!zodResult.success) {
    return {
      ok: false,
      error: `LLM JSON failed schema validation: ${zodResult.error.issues[0]?.message ?? "invalid shape"}`,
    };
  }

  for (const line of zodResult.data.lines) {
    if (!getModelById(line.modelId)) {
      return {
        ok: false,
        error: `LLM returned unsupported modelId "${line.modelId}".`,
      };
    }
  }

  const workloadLines: WorkloadLine[] = zodResult.data.lines.map((line, idx) => {
    const model = getModelById(line.modelId)!;
    return {
      id: `intake-${Date.now()}-${idx + 1}`,
      name: line.name,
      provider: model.provider,
      modelId: model.id,
      requestsPerMonth: line.requestsPerMonth,
      avgInputTokens: line.avgInputTokens,
      avgOutputTokens: line.avgOutputTokens,
      taskType: line.taskType,
      qualityRequirement: line.qualityRequirement,
      repeatedPrefixShare: line.repeatedPrefixShare,
      batchableShare: line.batchableShare,
      inferredFields: line.inferredFields,
    };
  });

  return {
    ok: true,
    data: zodResult.data,
    workloadLines,
  };
}
