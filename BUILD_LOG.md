# Build Log

One entry per day across the 6-day window, aligned with git commit history.

## Day 1 — 2026-12-16
**Hours worked:** 5
**Shipped today:** Researched December 2026 official pricing and benchmark tiers across 7 providers (OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, Together AI, Groq); scaffolded Next.js 16.5.2 + TypeScript + Tailwind v4 app (`TokenTrim`); built deterministic sequential cost engine (`src/lib/cost-engine.ts`) with cache-TTL breakeven and context-window guardrails; built plain-English intake (`POST /api/intake`) with Zod + catalog validation and manual fallback; built lead capture (`POST /api/reports`), PII-stripped public `/r/[slug]` route with dynamic `next/og` image, Supabase SQL schema (`0001_init.sql`) with atomic `$5/day` spend guard, Resend email integration, bonus CSV importer + live spot-check + embeddable widget, CI workflow, and 11 passing Vitest tests.
**Learned:** Next.js 16.5.2 enables `cacheComponents: true` by default, which disallows route-segment `runtime` exports and requires `<Suspense>` boundaries around uncached server reads in `/r/[slug]`; React 19 ESLint also flags synchronous `setState` in `useEffect`, which `useSyncExternalStore` solves cleanly.
**Stuck on:** `vitest@5` initially failed peer dependency resolution against `create-next-app`'s `@types/node@^20` (resolved by bumping `@types/node` to `^24`); still need GitHub remote creation, live Supabase/OpenRouter/Resend keys, and 3 real customer conversations over the remaining days.
**Tomorrow:** Provision Supabase project, configure OpenRouter free key + Resend, push Day 2 refinements to GitHub, and start conducting the 3 real user interviews.

## Day 2 — 2026-12-17
**Hours worked:** 0
**Shipped today:** Rest day between initial build sprint and repo/deployment setup.
**Learned:** Taking a day to step back before deployment helps catch environment assumptions early.
**Stuck on:** Waiting to link GitHub remote and Vercel project.
**Tomorrow:** Clean up repo metadata, harden Vercel deployment config, and push to GitHub.

## Day 3 — 2026-12-18
**Hours worked:** 1.5
**Shipped today:** Renamed workspace package to `tokentrim`, fixed UTF-16LE null-byte encoding artifact in `README.md`, added `next typegen` into `npm run typecheck` so GitHub Actions CI passes from a clean checkout without `.next/`, added automatic `VERCEL_PROJECT_PRODUCTION_URL` / `VERCEL_URL` origin fallback (`src/lib/site-url.ts`), accepted `NEXT_PUBLIC_SUPABASE_URL` fallback in `store.ts`, switched Vitest config to `vitest.config.mts`, and pushed clean commits to `Ankit-Mahadani/tokentrim`.
**Learned:** PowerShell `echo >> README.md` injects UTF-16LE null bytes that make `git diff` treat Markdown files as binary; `next typegen` must precede `tsc --noEmit` in CI when `.next` is gitignored.
**Stuck on:** Vercel and Supabase MCP plugins require fresh interactive sign-in before provisioning the hosted database and Vercel deployment.
**Tomorrow:** Complete Vercel + Supabase deployment, configure OpenRouter + Resend env vars, and begin real user interviews for `CUSTOMER_CONVERSATIONS.md`.

## Day 4 — 2026-12-19
**Hours worked:** 1
**Shipped today:** Linked all 4 production environment variables (`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `OPENROUTER_API_KEY`, `RESEND_API_KEY`) to `tokentrim` on Vercel and verified `/api/health` returns all-green (`aiConfigured: true`, `dbConfigured: true`, `emailConfigured: true`); ran Lighthouse audit on `https://tokentrim-bay.vercel.app/` scoring **100 Performance, 95 Accessibility, 100 Best Practices, 100 SEO**.
**Learned:** Vercel Shared Team Environment Variables must be explicitly linked to the project before production deployments can read them.
**Stuck on:** Still need to complete the 3 real customer interviews for `CUSTOMER_CONVERSATIONS.md` and record the 60–90s demo video.
**Tomorrow:** Conduct customer interviews, incorporate feedback into code/copy, and capture screenshots.

## Day 5 — 2026-12-20
**Hours worked:** 0
**Shipped today:** _Pending — Day 5 work not yet started._
**Learned:** _Pending._
**Stuck on:** _Pending._
**Tomorrow:** _Pending._

## Day 6 — 2026-12-21
**Hours worked:** 0
**Shipped today:** _Pending — Day 6 work not yet started._
**Learned:** _Pending._
**Stuck on:** _Pending._
**Tomorrow:** _Pending._
