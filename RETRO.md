# Retrospective (`RETRO.md`)

*(Note: Drafted after Day 1 build; update Q1–Q5 before final submission if Days 2–6 surface bigger bugs or interview-driven pivots.)*

## 1. The hardest bug you hit, and how you found it
The trickiest issue on Day 1 was a two-part React 19 + Next.js 16 state/lint failure when implementing `localStorage` persistence for the workload builder. I initially wrote a standard `useEffect` that read `window.localStorage.getItem(...)` on mount and called `setWorkloads`, `setPlainText`, and `setActiveTab` to avoid SSR hydration mismatches. Running `npm run lint` threw `react-hooks/set-state-in-effect` ("Calling setState synchronously within an effect can trigger cascading renders"). Meanwhile, reading `localStorage` directly inside `useState(() => ...)` breaks Next.js SSR hydration when saved data exists. I tested `useSyncExternalStore` with a string snapshot (`getWorkspaceSnapshot` returning the raw JSON string and `getWorkspaceServerSnapshot` returning `null`), dispatching a custom `tokentrim-workspace-change` event on writes. Because the snapshot is a primitive string, React keeps referential stability across renders, ESLint passes cleanly, SSR matches the default state, and cross-tab updates work automatically.

## 2. A decision you reversed during the week, and what changed your mind
I originally planned to store rate limits and the `$5/day` LLM spend cap in an in-memory `Map` for simplicity, reserving Supabase only for saved `/r/[slug]` reports. While designing the Vercel deployment architecture (`ARCHITECTURE.md`), I realized Vercel Fluid Compute / serverless functions scale across isolated instances and cold starts—meaning an abusive visitor or burst of concurrent requests could reset an in-memory counter and blow past the `$5/day` hard limit. I reversed that choice and moved both IP rate limiting (`increment_rate_limit`) and the `$5/day` spend cap (`reserve_daily_llm_spend` with `SELECT ... FOR UPDATE`) into atomic Postgres RPC functions in `supabase/migrations/0001_init.sql`, keeping the in-memory `Map` strictly as a local-dev fallback when Supabase env vars aren't configured.

## 3. How your intake prompt evolved
Early versions of the plain-English intake prompt failed on classic inputs like:
> `"We run a support bot on GPT-4-class models, about 40k chats a month, long system prompt, and a nightly job that tags 200k tickets."`

Two failure modes showed up in testing: (a) the LLM returned legacy slugs like `"gpt-4o"` or `"gpt-4"` that didn't exist in our December 2026 catalog (`MODEL_BY_ID`), causing validation rejection; and (b) it omitted which fields were guessed vs stated. I fixed both by embedding an explicit legacy-to-2026 alias table directly inside `INTAKE_SYSTEM_PROMPT` (`"GPT-4" -> "gpt-6.3-astra"`), adding heuristic rules for `"long system prompt"` and `"nightly"`, and requiring an `inferredFields: string[]` array per line—verified via `parseAndValidateIntakeResponse` and unit-tested in `src/lib/__tests__/intake.test.ts`.

## 4. How you used AI coding tools
I used Antigravity (Gemini) as an implementation partner for scaffolding Next.js App Router boilerplate, generating Tailwind layouts, drafting unit test cases, and checking Next.js 16.5.2 bundled documentation (`node_modules/next/dist/docs/`). I did **not** trust AI memory for two things: (1) December 2026 LLM pricing and model tiers (verified via live web search and recorded in `PRICING_SOURCES.md`), and (2) cost-engine math invariants (verified independently with Vitest assertions checking zero double-counting and cache breakeven edge cases). One specific catch: Next.js 16.5.2 scaffolded `next.config.ts` with `cacheComponents: true` enabled by default—an older AI pattern would have exported `export const runtime = 'edge'` on `opengraph-image.tsx` or dynamic routes, which fails under `cacheComponents: true`. Reading the local `cacheComponents.md` doc caught that before writing route handlers.

## 5. Self-rating (1 to 10)
- **Discipline (7/10):** Shipped the complete core product, tests, CI, and documentation cleanly on Day 1, though remaining days still require real customer interviews and incremental commits.
- **Code quality (9/10):** Strict TypeScript, clean separation between deterministic engine, schema validation, and LLM/DB adapters, with zero `eslint` errors.
- **Design sense (8/10):** Clean tabular-nums financial hierarchy, zero-bloat SVG waterfall chart, and clear inferred-field review badges without template fluff.
- **Problem-solving (9/10):** Caught real-world subtleties like cache TTL write-surcharge breakeven math, context-window filtering, and atomic DB spend locking.
- **Product thinking (8/10):** Presets, post-result lead capture, honest `<$50/mo` handling, and PII-stripped `/r/[slug]` OG cards align tightly with Meterline's GTM funnel, pending real user interview validation.
