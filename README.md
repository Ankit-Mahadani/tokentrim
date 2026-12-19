# TokenTrim (by Meterline)

**TokenTrim** is a free, zero-login LLM API cost audit web app built for engineering leads and startup founders who picked a flagship model at launch and never revisited their bill. Visitors describe their workloads in plain English (or via manual editor / usage CSV import) and receive a deterministic breakdown of savings from model downgrades, prompt caching, 24h batch pricing, smart complexity routing, and Meterline's 20% committed-use discount—complete with a PII-stripped shareable `/r/[slug]` report and dynamic Open Graph card.

**Live Deployed URL:** https://tokentrim-bay.vercel.app

## Screenshots & Demo Video
- **Demo video (60–90s walkthrough):** _Pending recording after final deploy_
- **Screenshots:** _Will be added under `docs/screenshots/` after live deployment_


## Quick Start

### 1. Install & Run Locally
```bash
npm install
cp .env.example .env.local
npm run dev
```
Open http://localhost:3000. The deterministic cost engine, manual form, presets, and CSV importer run locally with zero external keys required.

### 2. Run Lint, Typecheck, Tests & Production Build
```bash
npm run lint
npm run typecheck
npm test
npm run build
```

### 3. Environment Variables
| Variable | Purpose | Required? |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Canonical origin for `/r/[slug]` links and OG tags | Recommended (falls back to `VERCEL_PROJECT_PRODUCTION_URL` / `VERCEL_URL`) |
| `SUPABASE_URL` | Supabase project URL for persistent reports, rate limits, and spend guard | Prod required |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only Supabase key (never exposed to browser) | Prod required |
| `OPENROUTER_API_KEY` | Plain-English AI intake (defaults to `openrouter/free`) | Optional (falls back to manual form) |
| `AI_GATEWAY_API_KEY` / `GEMINI_API_KEY` / `OPENAI_API_KEY` | Optional alternative LLM intake providers | Optional |
| `RESEND_API_KEY` | Transactional email with public report link | Optional (report still saves without it) |
| `RESEND_FROM_EMAIL` | Sender identity for Resend emails | Optional |

### 4. Database Setup & Deploy to Vercel
1. Run [`supabase/migrations/0001_init.sql`](supabase/migrations/0001_init.sql) in your Supabase SQL Editor.
2. Push to `main` on GitHub (triggers `.github/workflows/ci.yml`).
3. Import the repo into Vercel, add the environment variables above, and deploy.

## Decisions (5 Trade-offs & Why)

1. **Sequential lever ordering instead of additive percentages:**
   Many calculators sum `% downgrade + % caching + % batch` independently, creating fake >90% savings. TokenTrim enforces `Downgrade → Prompt Caching → Batch API → Complexity Routing → Meterline 20%`, running caching and batching strictly on the *recommended* model rather than the expensive replaced one. Trade-off: headline numbers look slightly more conservative, but engineers can verify every penny in the "Show exact math" drawer.
2. **LLM strictly quarantined to intake JSON extraction:**
   Cost math, benchmark filtering, and cache-TTL breakeven checks are 100% deterministic TypeScript (`src/lib/cost-engine.ts`). Using an LLM for math would introduce pricing hallucinations and latency. Trade-off: adding a new model requires updating `src/lib/models.ts` and `PRICING_SOURCES.md`, which keeps every rate card auditable.
3. **Postgres RPCs (`FOR UPDATE`) for rate limiting and $5/day spend guard:**
   In-memory Maps reset across Vercel serverless cold starts. Implementing `increment_rate_limit` and `reserve_daily_llm_spend` in Supabase Postgres guarantees the $5/day hard spend cap holds under concurrent requests without adding a second Redis dependency at MVP scale. Trade-off: adds ~15ms DB round-trip per `/api/intake` call, easily replaceable with Upstash Redis at 10k reports/day.
4. **No charting library bundle (`LeverWaterfallChart` in pure SVG/HTML):**
   Skipping `recharts` or `chart.js` shaved ~100KB+ gzipped JS from the client bundle and avoids SSR hydration quirks, keeping mobile Lighthouse Performance and Accessibility scores high. Trade-off: less animated tooltip chrome, compensated by clear stacked bars and tabular-nums breakdowns.
5. **`useSyncExternalStore` for `localStorage` persistence instead of `useEffect` `setState`:**
   React 19's `react-hooks/set-state-in-effect` rule flags synchronous `setState` inside `useEffect`. Subscribing to `localStorage` with `useSyncExternalStore` keeps form state persistent across reloads and tabs with zero hydration mismatches or cascading renders.
