import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { PortfolioCostReport } from "./cost-engine";
import type { WorkloadLine } from "./schemas";

export const DAILY_LLM_SPEND_CAP_USD = 5.0;

export interface PublicReportRecord {
  slug: string;
  workloads: WorkloadLine[];
  summary: PortfolioCostReport;
  createdAt: string;
}

export interface SaveReportPayload {
  slug: string;
  workloads: WorkloadLine[];
  summary: PortfolioCostReport;
  email: string;
  companyName?: string;
  role?: string;
  spendBand?: string;
  alertOnly?: boolean;
}

// Local in-memory fallback used ONLY when Supabase env vars are absent in local dev/CI.
const devMemory = globalThis as unknown as {
  __tokentrimReports?: Map<string, PublicReportRecord>;
  __tokentrimRateLimits?: Map<string, { count: number; resetAt: number }>;
  __tokentrimDailySpend?: Map<string, number>;
};

const localReports = (devMemory.__tokentrimReports ??= new Map());
const localRates = (devMemory.__tokentrimRateLimits ??= new Map());
const localSpend = (devMemory.__tokentrimDailySpend ??= new Map());

let cachedClient: SupabaseClient | null = null;

function getSupabaseUrl(): string | undefined {
  return process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
}

export function isSupabaseConfigured(): boolean {
  return Boolean(getSupabaseUrl() && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

function getSupabaseAdmin(): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null;
  if (!cachedClient) {
    cachedClient = createClient(
      getSupabaseUrl()!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      { auth: { persistSession: false, autoRefreshToken: false } }
    );
  }
  return cachedClient;
}

export async function checkRateLimit(
  bucketKey: string,
  limit: number,
  windowSeconds: number
): Promise<{ allowed: boolean; remaining: number; resetAt: string }> {
  const client = getSupabaseAdmin();
  if (client) {
    const { data, error } = await client.rpc("increment_rate_limit", {
      p_bucket_key: bucketKey,
      p_limit: limit,
      p_window_seconds: windowSeconds,
    });
    if (!error && Array.isArray(data) && data[0]) {
      return {
        allowed: Boolean(data[0].allowed),
        remaining: Number(data[0].remaining ?? 0),
        resetAt: String(data[0].reset_at),
      };
    }
  }

  const now = Date.now();
  const existing = localRates.get(bucketKey);
  if (!existing || existing.resetAt <= now) {
    const resetAt = now + windowSeconds * 1000;
    localRates.set(bucketKey, { count: 1, resetAt });
    return {
      allowed: true,
      remaining: Math.max(0, limit - 1),
      resetAt: new Date(resetAt).toISOString(),
    };
  }

  existing.count += 1;
  return {
    allowed: existing.count <= limit,
    remaining: Math.max(0, limit - existing.count),
    resetAt: new Date(existing.resetAt).toISOString(),
  };
}

function todayUtcKey(): string {
  return new Date().toISOString().slice(0, 10);
}

export async function reserveDailyLlmSpend(
  estimatedUsd: number
): Promise<{ allowed: boolean; currentSpendUsd: number }> {
  const day = todayUtcKey();
  const client = getSupabaseAdmin();

  if (client) {
    const { data, error } = await client.rpc("reserve_daily_llm_spend", {
      p_day: day,
      p_estimated_usd: estimatedUsd,
      p_hard_cap_usd: DAILY_LLM_SPEND_CAP_USD,
    });
    if (!error && Array.isArray(data) && data[0]) {
      return {
        allowed: Boolean(data[0].allowed),
        currentSpendUsd: Number(data[0].current_spend_usd ?? 0),
      };
    }
  }

  const current = localSpend.get(day) ?? 0;
  if (current + estimatedUsd > DAILY_LLM_SPEND_CAP_USD) {
    return { allowed: false, currentSpendUsd: current };
  }
  const next = current + estimatedUsd;
  localSpend.set(day, next);
  return { allowed: true, currentSpendUsd: next };
}

export async function reconcileDailyLlmSpend(deltaUsd: number): Promise<void> {
  if (Math.abs(deltaUsd) < 0.000001) return;
  const day = todayUtcKey();
  const client = getSupabaseAdmin();

  if (client) {
    await client.rpc("reconcile_daily_llm_spend", {
      p_day: day,
      p_delta_usd: deltaUsd,
    });
    return;
  }

  const current = localSpend.get(day) ?? 0;
  localSpend.set(day, Math.max(0, current + deltaUsd));
}

export async function saveAuditReport(
  payload: SaveReportPayload
): Promise<{ ok: true; storage: "supabase" | "memory" } | { ok: false; error: string }> {
  const client = getSupabaseAdmin();
  if (client) {
    const { error } = await client.from("reports").insert({
      slug: payload.slug,
      workload_json: payload.workloads,
      summary_json: payload.summary,
      lead_email: payload.email,
      company_name: payload.companyName || null,
      role: payload.role || null,
      spend_band: payload.spendBand || null,
      alert_only: Boolean(payload.alertOnly),
    });
    if (error) {
      return { ok: false, error: error.message };
    }
    return { ok: true, storage: "supabase" };
  }

  // Fallback for local testing before Supabase credentials are added
  localReports.set(payload.slug, {
    slug: payload.slug,
    workloads: payload.workloads,
    summary: payload.summary,
    createdAt: new Date().toISOString(),
  });
  return { ok: true, storage: "memory" };
}

/**
 * Public read projection: explicitly omits lead_email, company_name, role, and spend_band.
 */
export async function getPublicReportBySlug(
  slug: string
): Promise<PublicReportRecord | null> {
  const client = getSupabaseAdmin();
  if (client) {
    const { data, error } = await client
      .from("reports")
      .select("slug, workload_json, summary_json, created_at")
      .eq("slug", slug)
      .maybeSingle();

    if (error || !data) return null;
    return {
      slug: String(data.slug),
      workloads: data.workload_json as WorkloadLine[],
      summary: data.summary_json as PortfolioCostReport,
      createdAt: String(data.created_at),
    };
  }

  return localReports.get(slug) ?? null;
}
