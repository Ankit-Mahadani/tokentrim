# Automated Test Suite

TokenTrim uses **Vitest** (`npm test`) covering deterministic cost math, lever non-overlap guarantees, catalog completeness, LLM intake JSON schema validation, and CSV import parsing.

## How to Run
```bash
npm test
```

## Test Inventory (11 Automated Tests)

### 1. [`src/lib/__tests__/cost-engine.test.ts`](src/lib/__tests__/cost-engine.test.ts) (7 tests)
1. **Baseline per-1M token calculation** — Verifies `calculateBaselineMonthlyCost` reproduces exact input and output dollar totals on `gpt-6.3-astra`.
2. **Zero double-counting invariant** — Verifies `downgrade + caching + batch + routing === currentMonthlyCost - optimizedMonthlyCost` and confirms prompt caching runs on the downgraded target model rather than the expensive replaced model.
3. **Quality lock guardrail (`must_stay_frontier`)** — Verifies only `frontier`-tier models are eligible and complexity routing to small models is disabled (`levers.routing === 0`).
4. **Cache minimum & TTL breakeven check** — Verifies prompt caching is skipped when `repeatedPrefixTokens < minCacheTokens` or when sparse monthly cadence (e.g., 100 req/mo on a 5-min TTL) causes 1.25x cache-write surcharges to exceed read savings.
5. **Context window guardrail** — Verifies models with `contextWindow < avgInputTokens` (e.g., 400k-token RAG payloads) are excluded from recommendations.
6. **Honest tier classification (`high_savings` vs `already_lean`)** — Verifies workloads saving <$50/mo trigger `already_lean` and >$1,000/mo trigger `high_savings`.
7. **Catalog completeness** — Verifies at least 6 providers are present and each core provider includes flagship, mid-tier, and small models.

### 2. [`src/lib/__tests__/intake.test.ts`](src/lib/__tests__/intake.test.ts) (4 tests)
8. **Markdown-fenced LLM JSON parsing** — Verifies `parseAndValidateIntakeResponse` strips ```json fences, validates with Zod, maps `provider`, and preserves `inferredFields`.
9. **Malformed JSON & unknown `modelId` rejection** — Verifies prose-only replies and fabricated model slugs fail cleanly so the UI falls back to the manual form.
10. **Out-of-range numeric rejection** — Verifies negative request counts and `repeatedPrefixShare > 0.95` fail Zod schema validation.
11. **Usage CSV importer** — Verifies `importUsageCsv` aggregates OpenAI/Anthropic style CSV rows into accurate per-request token averages and maps model aliases.
