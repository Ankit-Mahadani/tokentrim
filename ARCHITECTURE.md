# Architecture

## System Diagram

```mermaid
flowchart LR
  U["Visitor Browser (No Login)"] -->|"1. Plain-English / Manual / CSV"| UI["Next.js App Router UI (localStorage persistence)"]
  UI -->|"2. POST /api/intake (max 1,500 chars)"| RL1["Supabase RPC: IP Rate Limit (10/hr) + $5/day Spend Guard"]
  RL1 -->|"Within cap"| LLM["LLM Adapter (OpenRouter / AI Gateway / Gemini / OpenAI, 10s timeout)"]
  RL1 -->|"Capped / Offline"| FB["Manual Form Fallback"]
  LLM -->|"Strict Zod + MODEL_BY_ID check"| UI
  UI -->|"3. User Reviews & Confirms"| CE["Deterministic Cost Engine (src/lib/cost-engine.ts)"]
  CE -->|"4. Instant Results + Waterfall Chart"| UI
  UI -->|"5. POST /api/reports (Email + Optional Lead Fields)"| RL2["Supabase RPC: IP Rate Limit (15/hr)"]
  RL2 -->|"Server Recompute + Insert"| DB["Supabase Postgres (reports)"]
  RL2 -->|"Send Report Link"| MAIL["Resend Transactional Email"]
  DB -->|"6. Public Projection (No PII)"| PUB["/r/[slug] + /r/[slug]/opengraph-image (next/og)"]
```

## Data Flow: Plain-English Input to Final Shareable Report
1. **Intake (`POST /api/intake`):** Visitor enters a natural-language description (10–1,500 characters). The server checks IP rate limits (10/hr) and atomically reserves worst-case cost against the `$5.00/day` global cap in Supabase (`reserve_daily_llm_spend`).
2. **Schema Validation & Review Gate:** The LLM returns structured JSON constrained to valid `modelId`s and explicit `inferredFields[]`. `parseAndValidateIntakeResponse` strips optional markdown fences, validates via `IntakeLLMOutputSchema` (`zod`), and checks every `modelId` against `MODEL_BY_ID`. The UI opens an editable review banner **before** any cost is calculated. If the LLM is unconfigured, times out (10s), fails schema validation, or hits the cap, the UI falls back cleanly to the manual form.
3. **Deterministic Cost Engine (`evaluatePortfolio`):** Runs zero-AI TypeScript arithmetic sequentially (`Downgrade → Prompt Caching → Batch API → Complexity Routing → Meterline 20%`). Every lever acts only on post-previous-lever spend, preventing double-counting.
4. **Lead Capture & Persistence (`POST /api/reports`):** After viewing results, the user optionally saves the report by entering an email. The server **recomputes** the full cost breakdown (never trusting client dollar totals), generates a random hex slug (`tt_...`), inserts into Supabase `reports`, and triggers a Resend email with the public URL.
5. **Public Share Route (`/r/[slug]` + Dynamic OG):** Queries Supabase using a strict public column projection (`slug, workload_json, summary_json, created_at`), physically omitting `lead_email`, `company_name`, `role`, and `spend_band`. `opengraph-image.tsx` renders a 1200×630 PNG card via `next/og` `ImageResponse`.

## Why This Stack
- **Next.js 16 (App Router) + TypeScript:** Gives us server-side API routes (keeping LLM/DB/Resend keys off the client), React Server Components for `/r/[slug]`, and built-in `next/og` `ImageResponse` without maintaining a separate backend service or Puppeteer worker for OG cards.
- **Tailwind CSS + Custom SVG/HTML Waterfall Chart:** Avoids heavy client charting bundles (`recharts`/`chart.js`), keeping mobile Lighthouse Performance and Accessibility high.
- **Supabase Postgres (with RPC rate-limit & spend guard):** Serverless functions are stateless across cold starts, so in-memory rate limits reset on new instances. Atomic Postgres row locks (`FOR UPDATE` in `reserve_daily_llm_spend`) guarantee the `$5.00/day` cap holds under concurrent traffic.
- **OpenRouter (`openrouter/free`) / Vercel AI Gateway / Gemini / OpenAI adapter:** Keeps the intake prompt provider-agnostic and cost-free by default while supporting failover.

## Keeping LLM Cost and Latency Bounded
1. **Cost safety (`<= $5/day`):** `reserve_daily_llm_spend` atomically reserves estimated cost in Postgres before calling the provider and reconciles actual tokens afterward; requests >$5/day return `429` with graceful fallback to manual mode.
2. **Input & output caps:** Intake text is capped at 1,500 chars; Spot-Check prompt at 800 chars; `max_tokens` is capped at 900 (intake) and 240 (spot-check).
3. **IP rate limits:** 10/hr on `/api/intake`, 5/hr on `/api/spot-check`, 15/hr on `/api/reports`.
4. **Latency bound:** 10-second `AbortController` timeout on all upstream LLM requests, and **zero** LLM calls during cost calculation, CSV import, or `/r/[slug]` rendering.

## Scaling to 10,000 Reports a Day
At 10,000 reports/day (~7 req/min average, ~50–100 req/min burst):
1. **Move rate-limiting & daily spend guard to Upstash Redis:** Replace Postgres RPC rate-limit writes with Redis `INCR` + `EXPIRE` sliding windows to cut DB write IOPS by ~80%.
2. **Cache `/r/[slug]` and `/r/[slug]/opengraph-image` at the CDN:** Saved reports are immutable snapshots — adding `use cache` / `Cache-Control: public, s-maxage=86400, stale-while-revalidate` serves viral Twitter/HN spikes straight from Vercel Edge Network without touching Postgres.
3. **Queue transactional emails & add Turnstile/BotID:** Offload Resend calls to Vercel Queues so `/api/reports` returns in <50ms, and add Vercel BotID on `/api/intake` and `/api/reports` to block headless scrapers before they consume LLM quota.
4. **Separate read replica / archival:** Partition or archive `reports` older than 180 days and move pricing catalog updates into a versioned JSON snapshot so historical shared reports keep accurate point-in-time numbers.
