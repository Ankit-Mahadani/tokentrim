# Landing Page Copy (`TokenTrim by Meterline`)

## Hero Headline (7 words — limit <= 10)
**Stop paying frontier prices for classifier prompts.**

## Subheadline (21 words — limit <= 25)
Audit your LLM API spend in 30 seconds across 7 providers—uncover model downgrades, caching, batching, and routing savings with zero login.

## Primary CTA Copy
**Audit My LLM Spend →**

## Social Proof Block *(Mocked pre-launch — explicitly labeled)*
> *Note: Sample pre-launch testimonials mocked for layout/copy validation.*

- **"We thought our bill was high because of chat volume. TokenTrim showed 62% of spend was a nightly ticket tagger running on GPT-6.3 Astra."** — *VP Engineering, Series A B2B SaaS (Mocked)*
- **"The cache TTL warning stopped us from enabling 5-min caching on a low-frequency cron that would have cost more in write premiums."** — *Staff ML Engineer, Fintech (Mocked)*
- **"Shared the public `/r/` link with our CFO in Slack—no login wall, clean waterfall chart, zero leaked email info."** — *Co-founder, DevTools Startup (Mocked)*

## FAQ (5 Real Questions)

### 1. Is my data stored?
Calculator inputs stay in your browser's `localStorage` until you click **Save Report**. When you save a report, your email and optional company name are stored privately in Postgres to send your link and are **physically stripped** from the public `/r/[slug]` URL and Open Graph image. Plain-English intake text is sent only for structured JSON extraction and is not stored in the reports table.

### 2. How accurate is this?
Every token rate, cache-write multiplier, and 50% Batch API discount traces directly to official provider pricing pages checked in December 2026 (see `PRICING_SOURCES.md`). All calculations run in deterministic TypeScript with sequential lever ordering—so we never double-count caching savings on a model we just recommended replacing, and we check cache TTL breakeven before claiming caching savings.

### 3. Why shouldn't I just ask ChatGPT/Claude to estimate my savings?
LLMs routinely hallucinate outdated token prices and add overlapping discounts together (`50% batch + 90% cache + 80% downgrade = impossible savings`). TokenTrim uses an LLM solely to turn messy English into editable JSON fields, and keeps 100% of the math in unit-tested deterministic code.

### 4. What happens if my setup is already cost-efficient?
If your potential savings are under **$50/month**, TokenTrim tells you honestly not to waste engineering hours chasing pennies—and offers a simple **"Tell me when prices drop for my stack"** email alert instead.

### 5. How does Meterline's 20% committed discount work?
TokenTrim shows two numbers clearly: your **self-serve optimization savings** (downgrade, caching, batching, routing) and what adding **Meterline's flat 20% committed-capacity discount** saves on top of that post-optimization bill.
