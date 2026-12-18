# Launch Post Drafts (Bonus #5)

## Option A: Show HN Post
**Title:** `Show HN: TokenTrim – Deterministic LLM API cost audit across 7 providers (no login)`

**Body:**
Hey HN,

Most teams pick a frontier model when launching an AI feature and never revisit it. Months later, their API bill is $8k/mo and 60% of it is ticket tagging or simple extraction running on flagship reasoning models without caching or batch pricing.

I built **TokenTrim** (https://tokentrim-bay.vercel.app) — a free, no-login audit calculator across OpenAI, Anthropic, Gemini, Mistral, DeepSeek, Together (Llama), and Groq.

A few engineering choices we cared about:
1. **AI only for intake, never for math:** You can describe your workload in plain English ("40k support chats + 200k nightly ticket tags"), review every inferred token count, and then deterministic TypeScript computes the bill.
2. **No double-counted levers:** Levers apply strictly in order (`Downgrade -> Prompt Caching -> 24h Batch -> Complexity Routing`). Caching is evaluated on the *target* model, not the replaced expensive one.
3. **Cache TTL breakeven check:** If your traffic is sparse (say 100 req/mo on a 5-min TTL), a 1.25x cache write surcharge actually *costs* more than uncached tokens. TokenTrim flags that and sets caching savings to $0 instead of inflating the number.
4. **Honesty under $50/mo:** If your setup is already cheap, it tells you not to waste an engineering sprint.

Would love feedback on the pricing/tier assumptions (`/methodology`) and where your real production workloads behave differently!

---

## Option B: X / Twitter Launch Thread
1/ Most startups spend 3–10x more on LLM APIs than they need to—not because of chat volume, but because nobody ever downgrades the classifier cron from launch week.

We built **TokenTrim**: describe your workload in plain English (or drop an OpenAI/Anthropic CSV) and get an exact savings waterfall in 30 seconds. No login. 🧵👇

2/ Why not just ask an LLM to calculate it?
Because LLMs hallucinate pricing tables and double-count discounts.
TokenTrim uses AI *only* to extract structured JSON for you to review—then 100% deterministic TypeScript runs the math across 7 providers (OpenAI, Anthropic, Gemini, Mistral, DeepSeek, Together, Groq).

3/ Three details engineers notice immediately:
- **Zero double-counting:** Caching runs on the *recommended* model, never the one you're leaving.
- **Cache TTL breakeven:** Sparse traffic on 5-min TTLs can lose money on 1.25x writes—we catch it.
- **Shareable `/r/` links:** Strip email/company, generate a crisp OG savings card for your CTO/CFO.

4/ Try it free (or load a 1-click preset in 3 seconds): https://tokentrim-bay.vercel.app
