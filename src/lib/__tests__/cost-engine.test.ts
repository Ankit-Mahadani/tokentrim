import { describe, expect, it } from "vitest";
import {
  evaluatePortfolio,
  evaluateWorkloadLine,
  calculateBaselineMonthlyCost,
} from "../cost-engine";
import { getModelById, MODEL_CATALOG } from "../models";
import type { WorkloadLine } from "../schemas";

describe("cost-engine", () => {
  it("calculates exact baseline monthly spend from per-1M token rates", () => {
    const astra = getModelById("gpt-6.3-astra")!;
    // 100k requests * 2000 input tokens = 200M input -> 200 * $8 = $1,600
    // 100k requests * 500 output tokens = 50M output -> 50 * $40 = $2,000
    const cost = calculateBaselineMonthlyCost(astra, 100_000, 2_000, 500);
    expect(cost.inputCost).toBeCloseTo(1600, 4);
    expect(cost.outputCost).toBeCloseTo(2000, 4);
    expect(cost.total).toBeCloseTo(3600, 4);
  });

  it("never double-counts levers: sum of lever savings equals total reduction", () => {
    const line: WorkloadLine = {
      id: "no-double-count",
      name: "Support Chat",
      provider: "openai",
      modelId: "gpt-6.3-astra",
      requestsPerMonth: 100_000,
      avgInputTokens: 3_000,
      avgOutputTokens: 400,
      taskType: "chat",
      qualityRequirement: "good_enough",
      repeatedPrefixShare: 0.7,
      batchableShare: 0.5,
    };

    const result = evaluateWorkloadLine(line);
    const leverSum =
      result.levers.downgrade +
      result.levers.caching +
      result.levers.batch +
      result.levers.routing;

    expect(result.currentMonthlyCost).toBeGreaterThan(result.optimizedMonthlyCost);
    expect(leverSum).toBeCloseTo(
      result.currentMonthlyCost - result.optimizedMonthlyCost,
      1
    );
    // Caching must run on the downgraded model, not the expensive replaced model
    expect(result.recommendedModel.id).not.toBe("gpt-6.3-astra");
    expect(result.levers.caching).toBeLessThan(result.currentMonthlyCost * 0.2);
  });

  it("respects 'must_stay_frontier' quality lock and disables small-model routing", () => {
    const line: WorkloadLine = {
      id: "frontier-lock",
      name: "Complex Agent",
      provider: "anthropic",
      modelId: "claude-fable-5.2",
      requestsPerMonth: 25_000,
      avgInputTokens: 4_000,
      avgOutputTokens: 800,
      taskType: "agentic_multistep",
      qualityRequirement: "must_stay_frontier",
      repeatedPrefixShare: 0.5,
      batchableShare: 0,
    };

    const result = evaluateWorkloadLine(line);
    const rec = getModelById(result.recommendedModel.id)!;
    expect(rec.qualityByTask.agentic_multistep).toBe("frontier");
    expect(result.levers.routing).toBe(0);
    expect(result.audit.routingApplied).toBe(false);
    expect(result.audit.routingNote).toContain("Must stay frontier");
  });

  it("skips prompt caching when prefix is below provider minimum or cadence is too sparse", () => {
    const shortPrefixLine: WorkloadLine = {
      id: "short-prefix",
      name: "Short Prefix",
      provider: "anthropic",
      modelId: "claude-sonnet-5.5",
      requestsPerMonth: 50_000,
      avgInputTokens: 1_000,
      avgOutputTokens: 200,
      taskType: "chat",
      qualityRequirement: "must_stay_frontier",
      repeatedPrefixShare: 0.5, // 500 tokens < 1024 minCacheTokens
      batchableShare: 0,
    };
    const shortRes = evaluateWorkloadLine(shortPrefixLine);
    expect(shortRes.levers.caching).toBe(0);
    expect(shortRes.audit.cacheApplied).toBe(false);

    const sparseTrafficLine: WorkloadLine = {
      id: "sparse-traffic",
      name: "Sparse Cron",
      provider: "anthropic",
      modelId: "claude-sonnet-5.5",
      requestsPerMonth: 100, // ~3/day on a 5-min TTL -> every call is a 1.25x cache write
      avgInputTokens: 5_000,
      avgOutputTokens: 500,
      taskType: "chat",
      qualityRequirement: "must_stay_frontier",
      repeatedPrefixShare: 0.8,
      batchableShare: 0,
    };
    const sparseRes = evaluateWorkloadLine(sparseTrafficLine);
    expect(sparseRes.levers.caching).toBe(0);
    expect(sparseRes.audit.cacheApplied).toBe(false);
  });

  it("filters out models whose contextWindow is smaller than avgInputTokens", () => {
    const hugeContextLine: WorkloadLine = {
      id: "huge-ctx",
      name: "Long Legal Context",
      provider: "anthropic",
      modelId: "claude-fable-5.2",
      requestsPerMonth: 5_000,
      avgInputTokens: 400_000, // Exceeds 128k/200k/272k models
      avgOutputTokens: 1_000,
      taskType: "rag_qa",
      qualityRequirement: "cheapest_that_works",
      repeatedPrefixShare: 0.5,
      batchableShare: 0,
    };

    const result = evaluateWorkloadLine(hugeContextLine);
    const rec = getModelById(result.recommendedModel.id)!;
    expect(rec.contextWindow).toBeGreaterThanOrEqual(400_000);
  });

  it("classifies portfolios into high_savings (>$1k/mo) and already_lean (<$50/mo)", () => {
    const leanPortfolio = evaluatePortfolio([
      {
        id: "lean",
        name: "Tiny Classifier",
        provider: "groq",
        modelId: "gpt-oss-20b-groq",
        requestsPerMonth: 50_000,
        avgInputTokens: 500,
        avgOutputTokens: 40,
        taskType: "classification_extraction",
        qualityRequirement: "cheapest_that_works",
        repeatedPrefixShare: 0,
        batchableShare: 0,
      },
    ]);
    expect(leanPortfolio.recommendationTier).toBe("already_lean");
    expect(leanPortfolio.totals.monthlySavings).toBeLessThan(50);

    const highPortfolio = evaluatePortfolio([
      {
        id: "high",
        name: "Overkill Astra",
        provider: "openai",
        modelId: "gpt-6.3-astra",
        requestsPerMonth: 100_000,
        avgInputTokens: 3_000,
        avgOutputTokens: 400,
        taskType: "classification_extraction",
        qualityRequirement: "cheapest_that_works",
        repeatedPrefixShare: 0.5,
        batchableShare: 0.5,
      },
    ]);
    expect(highPortfolio.recommendationTier).toBe("high_savings");
    expect(highPortfolio.totals.monthlySavings).toBeGreaterThanOrEqual(1000);
  });

  it("includes at least 6 providers with flagship, mid, and small tiers", () => {
    const providers = new Set(MODEL_CATALOG.map((m) => m.provider));
    expect(providers.size).toBeGreaterThanOrEqual(6);
    for (const provider of ["openai", "anthropic", "google", "mistral", "together", "groq"]) {
      const tiers = new Set(
        MODEL_CATALOG.filter((m) => m.provider === provider).map(
          (m) => m.tierCategory
        )
      );
      expect(tiers.has("flagship")).toBe(true);
      expect(tiers.has("mid")).toBe(true);
      expect(tiers.has("small")).toBe(true);
    }
  });
});
