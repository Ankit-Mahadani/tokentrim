import {
  MODEL_CATALOG,
  getModelById,
  meetsQualityRequirement,
  type ModelSpec,
} from "./models";
import type { TaskType, WorkloadLine } from "./schemas";

/**
 * Conservative share of requests within a workload that are structurally
 * "easy" (boilerplate, greeting, single-hop lookup, simple label) and safe
 * to route to a small model when quality is not locked to "must_stay_frontier".
 */
export const TASK_ROUTING_SPLITS: Record<
  TaskType,
  { split: number; rationale: string }
> = {
  classification_extraction: {
    split: 0.7,
    rationale: "70% of classification/extraction inputs match unambiguous patterns.",
  },
  chat: {
    split: 0.55,
    rationale: "55% of chat turns are greetings, clarifications, or short FAQ replies.",
  },
  rag_qa: {
    split: 0.5,
    rationale: "50% of RAG queries are single-chunk direct fact lookups.",
  },
  summarisation: {
    split: 0.45,
    rationale: "45% of documents are short and low-complexity to summarise.",
  },
  code_generation: {
    split: 0.35,
    rationale: "35% of coding prompts are boilerplate, types, or test scaffolding.",
  },
  agentic_multistep: {
    split: 0.25,
    rationale: "25% of agentic turns are schema formatting or status checks.",
  },
};

export const METERLINE_COMMITTED_DISCOUNT = 0.2;

export interface LeverBreakdown {
  downgrade: number;
  caching: number;
  batch: number;
  routing: number;
  meterlineCommitted: number;
}

export interface ModelOptionComparison {
  modelId: string;
  modelName: string;
  providerLabel: string;
  qualityTier: "frontier" | "strong" | "economy";
  capabilityScore: number;
  monthlyCost: number;
  savingsVsCurrent: number;
  tradeOff: string;
  pricingSourceUrl: string;
  benchmarkSourceUrl: string;
}

export interface LineAuditTrail {
  baselineInputCost: number;
  baselineOutputCost: number;
  monthlyInputTokens: number;
  monthlyOutputTokens: number;
  repeatedPrefixTokens: number;
  cacheApplied: boolean;
  cacheNote: string;
  batchApplied: boolean;
  batchNote: string;
  routingApplied: boolean;
  routingTargetModelId: string | null;
  routingTargetModelName: string | null;
  routingSplit: number;
  routingNote: string;
}

export interface LineCostResult {
  lineId: string;
  lineName: string;
  taskType: TaskType;
  currentModel: {
    id: string;
    name: string;
    providerLabel: string;
  };
  recommendedModel: {
    id: string;
    name: string;
    providerLabel: string;
  };
  currentMonthlyCost: number;
  optimizedMonthlyCost: number; // After downgrade + caching + batch + routing
  withMeterlineMonthlyCost: number; // After additional 20% Meterline committed capacity
  monthlySavings: number; // Self-serve savings
  annualSavings: number;
  totalWithMeterlineMonthlySavings: number;
  totalWithMeterlineAnnualSavings: number;
  levers: LeverBreakdown;
  oneSentenceReason: string;
  topThreeOptions: ModelOptionComparison[];
  audit: LineAuditTrail;
}

export interface PortfolioCostReport {
  lines: LineCostResult[];
  totals: {
    currentMonthlySpend: number;
    optimizedMonthlySpend: number;
    withMeterlineMonthlySpend: number;
    monthlySavings: number;
    annualSavings: number;
    totalWithMeterlineMonthlySavings: number;
    totalWithMeterlineAnnualSavings: number;
    savingsPercent: number;
    levers: LeverBreakdown;
  };
  recommendationTier: "high_savings" | "moderate_savings" | "already_lean";
}

function roundCents(value: number): number {
  return Math.round(value * 100) / 100;
}

export function calculateBaselineMonthlyCost(
  model: ModelSpec,
  requestsPerMonth: number,
  avgInputTokens: number,
  avgOutputTokens: number
): { inputCost: number; outputCost: number; total: number } {
  const inputTokensM = (requestsPerMonth * avgInputTokens) / 1_000_000;
  const outputTokensM = (requestsPerMonth * avgOutputTokens) / 1_000_000;
  const inputCost = inputTokensM * model.inputPer1M;
  const outputCost = outputTokensM * model.outputPer1M;
  return {
    inputCost,
    outputCost,
    total: inputCost + outputCost,
  };
}

function computeCachingSavings(
  model: ModelSpec,
  requestsPerMonth: number,
  avgInputTokens: number,
  repeatedPrefixShare: number
): { savings: number; applied: boolean; note: string } {
  const repeatedPrefixTokens = avgInputTokens * repeatedPrefixShare;
  if (repeatedPrefixShare <= 0) {
    return {
      savings: 0,
      applied: false,
      note: "No repeated system/context prefix specified.",
    };
  }
  if (!model.supportsPromptCaching) {
    return {
      savings: 0,
      applied: false,
      note: `${model.name} does not offer serverless prompt caching.`,
    };
  }
  if (repeatedPrefixTokens < model.minCacheTokens) {
    return {
      savings: 0,
      applied: false,
      note: `Repeated prefix (${Math.round(repeatedPrefixTokens)} tokens) is below ${model.name}'s ${model.minCacheTokens.toLocaleString()}-token minimum cache threshold.`,
    };
  }

  // Approximate steady-state cache misses over a 30-day month (43,200 minutes)
  const ttlWindowsPerMonth = Math.max(
    1,
    Math.floor(43_200 / Math.max(1, model.cacheTtlMinutes))
  );
  const expectedWrites = Math.min(requestsPerMonth, ttlWindowsPerMonth);
  const expectedReads = Math.max(0, requestsPerMonth - expectedWrites);

  const prefixMPerReq = repeatedPrefixTokens / 1_000_000;
  const uncachedCost = requestsPerMonth * prefixMPerReq * model.inputPer1M;
  const writeCost =
    expectedWrites * prefixMPerReq * model.inputPer1M * model.cacheWriteMultiplier;
  const readCost = expectedReads * prefixMPerReq * model.cacheReadPer1M;
  const netSavings = uncachedCost - (writeCost + readCost);

  if (netSavings <= 0.01) {
    return {
      savings: 0,
      applied: false,
      note: `Traffic cadence (${requestsPerMonth.toLocaleString()}/mo) is too sparse for a ${model.cacheTtlMinutes}-min TTL; write surcharges offset read discounts.`,
    };
  }

  const hitRatePct = Math.round((expectedReads / requestsPerMonth) * 100);
  return {
    savings: netSavings,
    applied: true,
    note: `Caches ${Math.round(repeatedPrefixTokens).toLocaleString()} prefix tokens (~${hitRatePct}% est. cache hit rate on ${model.cacheTtlMinutes}-min TTL).`,
  };
}

function buildTradeOffText(
  option: ModelSpec,
  currentModel: ModelSpec,
  taskType: TaskType
): string {
  if (option.id === currentModel.id) {
    return `Current baseline (${option.latencyLabel}; ${option.capabilityScore[taskType]}/100 task score).`;
  }
  const scoreDelta =
    option.capabilityScore[taskType] - currentModel.capabilityScore[taskType];
  const scorePhrase =
    scoreDelta >= 0
      ? `+${scoreDelta} benchmark points`
      : `${scoreDelta} benchmark points`;
  return `${option.qualityByTask[taskType]} tier, ${scorePhrase}, ${option.latencyLabel.toLowerCase()}.`;
}

export function evaluateWorkloadLine(line: WorkloadLine): LineCostResult {
  const currentModel = getModelById(line.modelId) ?? MODEL_CATALOG[0];
  const baseline = calculateBaselineMonthlyCost(
    currentModel,
    line.requestsPerMonth,
    line.avgInputTokens,
    line.avgOutputTokens
  );
  const currentMonthlyCost = baseline.total;

  // 1. Eligible models for task quality + context window
  const eligibleModels = MODEL_CATALOG.filter(
    (m) =>
      meetsQualityRequirement(
        m.qualityByTask[line.taskType],
        line.qualityRequirement
      ) && m.contextWindow >= line.avgInputTokens
  );

  const rankedEligible = [...(eligibleModels.length > 0 ? eligibleModels : [currentModel])].sort(
    (a, b) => {
      const costA = calculateBaselineMonthlyCost(
        a,
        line.requestsPerMonth,
        line.avgInputTokens,
        line.avgOutputTokens
      ).total;
      const costB = calculateBaselineMonthlyCost(
        b,
        line.requestsPerMonth,
        line.avgInputTokens,
        line.avgOutputTokens
      ).total;
      if (Math.abs(costA - costB) > 0.0001) return costA - costB;
      return b.capabilityScore[line.taskType] - a.capabilityScore[line.taskType];
    }
  );

  const cheapestEligible = rankedEligible[0];
  const cheapestEligibleCost = calculateBaselineMonthlyCost(
    cheapestEligible,
    line.requestsPerMonth,
    line.avgInputTokens,
    line.avgOutputTokens
  ).total;

  // Only downgrade if strictly cheaper than current model
  const targetModel =
    cheapestEligibleCost < currentMonthlyCost ? cheapestEligible : currentModel;
  const afterDowngradeCost =
    targetModel.id === currentModel.id ? currentMonthlyCost : cheapestEligibleCost;
  const downgradeSavings = Math.max(0, currentMonthlyCost - afterDowngradeCost);

  // 2. Prompt Caching on targetModel (never on replaced model)
  const caching = computeCachingSavings(
    targetModel,
    line.requestsPerMonth,
    line.avgInputTokens,
    line.repeatedPrefixShare
  );
  const cachingSavings = Math.min(afterDowngradeCost, Math.max(0, caching.savings));
  const afterCachingCost = afterDowngradeCost - cachingSavings;

  // 3. Batch API on targetModel's post-caching cost
  let batchSavings = 0;
  let batchApplied = false;
  let batchNote = "No async 24h batch-eligible traffic specified.";
  if (line.batchableShare > 0) {
    if (targetModel.supportsBatch && targetModel.batchDiscount > 0) {
      batchSavings =
        afterCachingCost * line.batchableShare * targetModel.batchDiscount;
      batchApplied = batchSavings > 0.01;
      batchNote = `${Math.round(line.batchableShare * 100)}% of traffic shifted to ${targetModel.providerLabel} Batch API (${Math.round(targetModel.batchDiscount * 100)}% off).`;
    } else {
      batchNote = `${targetModel.name} does not expose a 50% Batch API discount.`;
    }
  }
  const afterBatchCost = afterCachingCost - batchSavings;

  // 4. Smart Complexity Routing on remaining post-batch spend
  let routingSavings = 0;
  let routingApplied = false;
  let routingTarget: ModelSpec | null = null;
  let routingNote = "Already on the lowest-cost model class.";
  const routingConfig = TASK_ROUTING_SPLITS[line.taskType];

  if (line.qualityRequirement === "must_stay_frontier") {
    routingNote =
      "Disabled because quality requirement is locked to 'Must stay frontier'.";
  } else {
    const smallCandidates = MODEL_CATALOG.filter(
      (m) => m.contextWindow >= line.avgInputTokens
    ).sort((a, b) => {
      const costA = calculateBaselineMonthlyCost(
        a,
        line.requestsPerMonth,
        line.avgInputTokens,
        line.avgOutputTokens
      ).total;
      const costB = calculateBaselineMonthlyCost(
        b,
        line.requestsPerMonth,
        line.avgInputTokens,
        line.avgOutputTokens
      ).total;
      return costA - costB;
    });

    const cheapestSmall = smallCandidates[0];
    if (cheapestSmall && cheapestSmall.id !== targetModel.id) {
      const smallBaseline = calculateBaselineMonthlyCost(
        cheapestSmall,
        line.requestsPerMonth,
        line.avgInputTokens,
        line.avgOutputTokens
      ).total;
      const smallCache = computeCachingSavings(
        cheapestSmall,
        line.requestsPerMonth,
        line.avgInputTokens,
        line.repeatedPrefixShare
      ).savings;
      const smallAfterCache = Math.max(0, smallBaseline - smallCache);
      const smallAfterBatch =
        cheapestSmall.supportsBatch && line.batchableShare > 0
          ? smallAfterCache *
            (1 - line.batchableShare * cheapestSmall.batchDiscount)
          : smallAfterCache;

      if (smallAfterBatch < afterBatchCost) {
        routingTarget = cheapestSmall;
        routingSavings =
          (afterBatchCost - smallAfterBatch) * routingConfig.split;
        routingApplied = routingSavings > 0.01;
        routingNote = `${Math.round(routingConfig.split * 100)}% easy requests routed to ${cheapestSmall.name}. ${routingConfig.rationale}`;
      }
    }
  }

  const optimizedMonthlyCost = Math.max(0, afterBatchCost - routingSavings);
  const meterlineSavings = optimizedMonthlyCost * METERLINE_COMMITTED_DISCOUNT;
  const withMeterlineMonthlyCost = Math.max(
    0,
    optimizedMonthlyCost - meterlineSavings
  );

  const monthlySavings = Math.max(0, currentMonthlyCost - optimizedMonthlyCost);
  const totalWithMeterlineMonthlySavings = Math.max(
    0,
    currentMonthlyCost - withMeterlineMonthlyCost
  );

  // Top 3 model options comparison
  const topThreeModels = rankedEligible.slice(0, 3);
  const topThreeOptions: ModelOptionComparison[] = topThreeModels.map((opt) => {
    const optCost = calculateBaselineMonthlyCost(
      opt,
      line.requestsPerMonth,
      line.avgInputTokens,
      line.avgOutputTokens
    ).total;
    return {
      modelId: opt.id,
      modelName: opt.name,
      providerLabel: opt.providerLabel,
      qualityTier: opt.qualityByTask[line.taskType],
      capabilityScore: opt.capabilityScore[line.taskType],
      monthlyCost: roundCents(optCost),
      savingsVsCurrent: roundCents(Math.max(0, currentMonthlyCost - optCost)),
      tradeOff: buildTradeOffText(opt, currentModel, line.taskType),
      pricingSourceUrl: opt.pricingSourceUrl,
      benchmarkSourceUrl: opt.benchmarkSourceUrl,
    };
  });

  // Concise one-sentence explanation
  let oneSentenceReason: string;
  if (monthlySavings < 1) {
    oneSentenceReason = `${currentModel.name} is already cost-optimal for your quality bar and traffic shape.`;
  } else if (targetModel.id !== currentModel.id) {
    const extras: string[] = [];
    if (cachingSavings > 0.5) extras.push("prompt caching");
    if (batchSavings > 0.5) extras.push("24h batch pricing");
    if (routingSavings > 0.5 && routingTarget)
      extras.push(`routing ${Math.round(routingConfig.split * 100)}% easy traffic to ${routingTarget.name}`);
    const extraSuffix =
      extras.length > 0 ? `, plus ${extras.join(" and ")}` : "";
    oneSentenceReason = `Switch from ${currentModel.name} to ${targetModel.name} (meets '${line.qualityRequirement.replaceAll("_", " ")}' for ${line.taskType.replaceAll("_", " ")})${extraSuffix}.`;
  } else {
    const activeLevers: string[] = [];
    if (cachingSavings > 0.5) activeLevers.push("prompt caching");
    if (batchSavings > 0.5) activeLevers.push("24h batch pricing");
    if (routingSavings > 0.5 && routingTarget)
      activeLevers.push(`routing ${Math.round(routingConfig.split * 100)}% easy turns to ${routingTarget.name}`);
    oneSentenceReason = `Keep ${currentModel.name} and capture ${activeLevers.join(" + ")}.`;
  }

  return {
    lineId: line.id,
    lineName: line.name,
    taskType: line.taskType,
    currentModel: {
      id: currentModel.id,
      name: currentModel.name,
      providerLabel: currentModel.providerLabel,
    },
    recommendedModel: {
      id: targetModel.id,
      name: targetModel.name,
      providerLabel: targetModel.providerLabel,
    },
    currentMonthlyCost: roundCents(currentMonthlyCost),
    optimizedMonthlyCost: roundCents(optimizedMonthlyCost),
    withMeterlineMonthlyCost: roundCents(withMeterlineMonthlyCost),
    monthlySavings: roundCents(monthlySavings),
    annualSavings: roundCents(monthlySavings * 12),
    totalWithMeterlineMonthlySavings: roundCents(totalWithMeterlineMonthlySavings),
    totalWithMeterlineAnnualSavings: roundCents(totalWithMeterlineMonthlySavings * 12),
    levers: {
      downgrade: roundCents(downgradeSavings),
      caching: roundCents(cachingSavings),
      batch: roundCents(batchSavings),
      routing: roundCents(routingSavings),
      meterlineCommitted: roundCents(meterlineSavings),
    },
    oneSentenceReason,
    topThreeOptions,
    audit: {
      baselineInputCost: roundCents(baseline.inputCost),
      baselineOutputCost: roundCents(baseline.outputCost),
      monthlyInputTokens: line.requestsPerMonth * line.avgInputTokens,
      monthlyOutputTokens: line.requestsPerMonth * line.avgOutputTokens,
      repeatedPrefixTokens: Math.round(
        line.avgInputTokens * line.repeatedPrefixShare
      ),
      cacheApplied: caching.applied,
      cacheNote: caching.note,
      batchApplied,
      batchNote,
      routingApplied,
      routingTargetModelId: routingTarget?.id ?? null,
      routingTargetModelName: routingTarget?.name ?? null,
      routingSplit: routingApplied ? routingConfig.split : 0,
      routingNote,
    },
  };
}

export function evaluatePortfolio(lines: WorkloadLine[]): PortfolioCostReport {
  const results = lines.map(evaluateWorkloadLine);

  const sum = (fn: (r: LineCostResult) => number) =>
    roundCents(results.reduce((acc, r) => acc + fn(r), 0));

  const currentMonthlySpend = sum((r) => r.currentMonthlyCost);
  const optimizedMonthlySpend = sum((r) => r.optimizedMonthlyCost);
  const withMeterlineMonthlySpend = sum((r) => r.withMeterlineMonthlyCost);
  const monthlySavings = roundCents(
    Math.max(0, currentMonthlySpend - optimizedMonthlySpend)
  );
  const totalWithMeterlineMonthlySavings = roundCents(
    Math.max(0, currentMonthlySpend - withMeterlineMonthlySpend)
  );

  const levers: LeverBreakdown = {
    downgrade: sum((r) => r.levers.downgrade),
    caching: sum((r) => r.levers.caching),
    batch: sum((r) => r.levers.batch),
    routing: sum((r) => r.levers.routing),
    meterlineCommitted: sum((r) => r.levers.meterlineCommitted),
  };

  const savingsPercent =
    currentMonthlySpend > 0
      ? Math.round((monthlySavings / currentMonthlySpend) * 100)
      : 0;

  let recommendationTier: PortfolioCostReport["recommendationTier"] =
    "moderate_savings";
  if (monthlySavings >= 1000) {
    recommendationTier = "high_savings";
  } else if (monthlySavings < 50) {
    recommendationTier = "already_lean";
  }

  return {
    lines: results,
    totals: {
      currentMonthlySpend,
      optimizedMonthlySpend,
      withMeterlineMonthlySpend,
      monthlySavings,
      annualSavings: roundCents(monthlySavings * 12),
      totalWithMeterlineMonthlySavings,
      totalWithMeterlineAnnualSavings: roundCents(
        totalWithMeterlineMonthlySavings * 12
      ),
      savingsPercent,
      levers,
    },
    recommendationTier,
  };
}
