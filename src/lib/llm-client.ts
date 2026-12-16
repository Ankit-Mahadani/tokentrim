import { INTAKE_SYSTEM_PROMPT, parseAndValidateIntakeResponse } from "./intake";
import type { WorkloadLine } from "./schemas";
import { reconcileDailyLlmSpend, reserveDailyLlmSpend } from "./store";

export type LlmProviderChoice =
  | "openrouter"
  | "vercel_ai_gateway"
  | "gemini"
  | "openai";

export interface LlmConfig {
  provider: LlmProviderChoice;
  apiKey: string;
  model: string;
  estimatedMaxCostUsd: number;
}

export function detectLlmConfig(): LlmConfig | null {
  if (process.env.OPENROUTER_API_KEY) {
    return {
      provider: "openrouter",
      apiKey: process.env.OPENROUTER_API_KEY,
      model: process.env.OPENROUTER_MODEL || "openrouter/free",
      // Free endpoints cost $0, but reserve a nominal $0.002 ceiling if user swaps to paid OpenRouter model
      estimatedMaxCostUsd:
        (process.env.OPENROUTER_MODEL || "openrouter/free").endsWith(":free") ||
        (process.env.OPENROUTER_MODEL || "openrouter/free") === "openrouter/free"
          ? 0.0001
          : 0.015,
    };
  }
  if (process.env.AI_GATEWAY_API_KEY) {
    return {
      provider: "vercel_ai_gateway",
      apiKey: process.env.AI_GATEWAY_API_KEY,
      model: process.env.AI_GATEWAY_MODEL || "google/gemini-3.1-flash-lite",
      estimatedMaxCostUsd: 0.01,
    };
  }
  if (process.env.GEMINI_API_KEY) {
    return {
      provider: "gemini",
      apiKey: process.env.GEMINI_API_KEY,
      model: process.env.GEMINI_MODEL || "gemini-2.5-flash",
      estimatedMaxCostUsd: 0.005,
    };
  }
  if (process.env.OPENAI_API_KEY) {
    return {
      provider: "openai",
      apiKey: process.env.OPENAI_API_KEY,
      model: process.env.OPENAI_MODEL || "gpt-4o-mini",
      estimatedMaxCostUsd: 0.01,
    };
  }
  return null;
}

async function callOpenAiCompatible(params: {
  url: string;
  apiKey: string;
  model: string;
  systemPrompt: string;
  userPrompt: string;
  maxTokens: number;
  extraHeaders?: Record<string, string>;
  timeoutMs?: number;
}): Promise<{ text: string; totalTokens: number }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), params.timeoutMs ?? 10_000);

  try {
    const res = await fetch(params.url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${params.apiKey}`,
        ...(params.extraHeaders ?? {}),
      },
      body: JSON.stringify({
        model: params.model,
        temperature: 0.1,
        max_tokens: params.maxTokens,
        messages: [
          { role: "system", content: params.systemPrompt },
          { role: "user", content: params.userPrompt },
        ],
      }),
      signal: controller.signal,
    });

    if (!res.ok) {
      const errBody = await res.text().catch(() => "");
      throw new Error(`LLM HTTP ${res.status}: ${errBody.slice(0, 180)}`);
    }

    const json = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
      usage?: { total_tokens?: number };
    };
    const text = json.choices?.[0]?.message?.content ?? "";
    const totalTokens = Number(json.usage?.total_tokens ?? 800);
    return { text, totalTokens };
  } finally {
    clearTimeout(timer);
  }
}

async function callGeminiDirect(params: {
  apiKey: string;
  model: string;
  systemPrompt: string;
  userPrompt: string;
  maxTokens: number;
  timeoutMs?: number;
}): Promise<{ text: string; totalTokens: number }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), params.timeoutMs ?? 10_000);
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    params.model
  )}:generateContent?key=${encodeURIComponent(params.apiKey)}`;

  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: params.systemPrompt }] },
        contents: [{ role: "user", parts: [{ text: params.userPrompt }] }],
        generationConfig: {
          temperature: 0.1,
          maxOutputTokens: params.maxTokens,
          responseMimeType: "application/json",
        },
      }),
      signal: controller.signal,
    });

    if (!res.ok) {
      const errBody = await res.text().catch(() => "");
      throw new Error(`Gemini HTTP ${res.status}: ${errBody.slice(0, 180)}`);
    }

    const json = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      usageMetadata?: { totalTokenCount?: number };
    };
    const text = json.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
    const totalTokens = Number(json.usageMetadata?.totalTokenCount ?? 800);
    return { text, totalTokens };
  } finally {
    clearTimeout(timer);
  }
}

async function executeWithConfiguredProvider(
  config: LlmConfig,
  systemPrompt: string,
  userPrompt: string,
  maxTokens: number
): Promise<{ text: string; totalTokens: number }> {
  if (config.provider === "openrouter") {
    return callOpenAiCompatible({
      url: "https://openrouter.ai/api/v1/chat/completions",
      apiKey: config.apiKey,
      model: config.model,
      systemPrompt,
      userPrompt,
      maxTokens,
      extraHeaders: {
        "HTTP-Referer": process.env.NEXT_PUBLIC_SITE_URL || "https://tokentrim.vercel.app",
        "X-Title": "TokenTrim by Meterline",
      },
    });
  }

  if (config.provider === "vercel_ai_gateway") {
    return callOpenAiCompatible({
      url: "https://ai-gateway.vercel.sh/v1/chat/completions",
      apiKey: config.apiKey,
      model: config.model,
      systemPrompt,
      userPrompt,
      maxTokens,
    });
  }

  if (config.provider === "openai") {
    return callOpenAiCompatible({
      url: "https://api.openai.com/v1/chat/completions",
      apiKey: config.apiKey,
      model: config.model,
      systemPrompt,
      userPrompt,
      maxTokens,
    });
  }

  return callGeminiDirect({
    apiKey: config.apiKey,
    model: config.model,
    systemPrompt,
    userPrompt,
    maxTokens,
  });
}

export type IntakeOutcome =
  | {
      ok: true;
      workloadLines: WorkloadLine[];
      assumptionsNote?: string;
      providerUsed: string;
    }
  | {
      ok: false;
      fallbackRequired: true;
      reason:
        | "ai_disabled"
        | "daily_cap_reached"
        | "timeout_or_error"
        | "invalid_schema";
      message: string;
    };

export async function runPlainEnglishIntake(
  description: string
): Promise<IntakeOutcome> {
  const config = detectLlmConfig();
  if (!config) {
    return {
      ok: false,
      fallbackRequired: true,
      reason: "ai_disabled",
      message:
        "AI intake is currently offline (no LLM API key configured). Enter your workload manually below.",
    };
  }

  const budget = await reserveDailyLlmSpend(config.estimatedMaxCostUsd);
  if (!budget.allowed) {
    return {
      ok: false,
      fallbackRequired: true,
      reason: "daily_cap_reached",
      message:
        "Daily AI intake spend cap ($5.00/day) has been reached. Please use the manual form below.",
    };
  }

  try {
    const response = await executeWithConfiguredProvider(
      config,
      INTAKE_SYSTEM_PROMPT,
      description,
      900
    );
    const actualApproxUsd =
      config.provider === "openrouter" && config.estimatedMaxCostUsd <= 0.0001
        ? 0.0001
        : (response.totalTokens / 1_000_000) * 5.0;
    await reconcileDailyLlmSpend(actualApproxUsd - config.estimatedMaxCostUsd);

    const validated = parseAndValidateIntakeResponse(response.text);
    if (!validated.ok) {
      return {
        ok: false,
        fallbackRequired: true,
        reason: "invalid_schema",
        message: `AI output could not be verified (${validated.error}). Please enter or review your workload manually.`,
      };
    }

    return {
      ok: true,
      workloadLines: validated.workloadLines,
      assumptionsNote: validated.data.assumptionsNote,
      providerUsed: `${config.provider}:${config.model}`,
    };
  } catch (err) {
    await reconcileDailyLlmSpend(-config.estimatedMaxCostUsd * 0.5);
    const message =
      err instanceof Error && err.name === "AbortError"
        ? "AI intake timed out after 10 seconds. Falling back to manual input."
        : "AI intake encountered a temporary error. Falling back to manual input.";
    return {
      ok: false,
      fallbackRequired: true,
      reason: "timeout_or_error",
      message,
    };
  }
}

export async function runLiveSpotCheck(params: {
  prompt: string;
  currentModelLabel: string;
  recommendedModelLabel: string;
}): Promise<
  | { ok: true; currentReply: string; recommendedReply: string; note: string }
  | { ok: false; message: string }
> {
  const config = detectLlmConfig();
  if (!config) {
    return {
      ok: false,
      message:
        "Live spot-check requires an active LLM API key (OPENROUTER_API_KEY, AI_GATEWAY_API_KEY, GEMINI_API_KEY, or OPENAI_API_KEY).",
    };
  }

  const budget = await reserveDailyLlmSpend(config.estimatedMaxCostUsd * 2);
  if (!budget.allowed) {
    return {
      ok: false,
      message:
        "Daily LLM safety cap ($5.00/day) has been reached. Try again tomorrow.",
    };
  }

  try {
    const [resA, resB] = await Promise.all([
      executeWithConfiguredProvider(
        config,
        `Respond concisely (<=120 words) simulating the style and thoroughness of ${params.currentModelLabel}.`,
        params.prompt,
        240
      ),
      executeWithConfiguredProvider(
        config,
        `Respond concisely (<=120 words) simulating a fast production tier (${params.recommendedModelLabel}) focused on direct accuracy.`,
        params.prompt,
        240
      ),
    ]);

    return {
      ok: true,
      currentReply: resA.text.trim(),
      recommendedReply: resB.text.trim(),
      note: `Executed safely under $5/day cap via ${config.provider} (${config.model}).`,
    };
  } catch {
    return {
      ok: false,
      message: "Live spot-check timed out or failed upstream.",
    };
  }
}
