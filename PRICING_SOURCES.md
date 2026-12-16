# Pricing Sources

All prices below are in USD per 1 million tokens (1M tokens) and were checked on **2026-12-16** against official provider pricing documentation. Every dollar figure in [`src/lib/models.ts`](src/lib/models.ts) traces directly to an entry below.

## OpenAI
- GPT-6.3 Astra: input $8.00 / output $40.00 per 1M tokens — https://openai.com/api/pricing — checked 2026-12-16
- Prompt caching (GPT-6.3 Astra): write (30m TTL) $10.00 (1.25x) / read $0.40 per 1M tokens — https://openai.com/api/pricing — checked 2026-12-16
- GPT-6.2 Sol: input $2.00 / output $10.00 per 1M tokens — https://openai.com/api/pricing — checked 2026-12-16
- Prompt caching (GPT-6.2 Sol): write (30m TTL) $2.50 (1.25x) / read $0.10 per 1M tokens — https://openai.com/api/pricing — checked 2026-12-16
- GPT-6 Luna: input $0.10 / output $0.50 per 1M tokens — https://openai.com/api/pricing — checked 2026-12-16
- Prompt caching (GPT-6 Luna): read $0.01 per 1M tokens — https://openai.com/api/pricing — checked 2026-12-16
- Batch API (OpenAI): 50% discount on standard input & output token rates — https://openai.com/api/pricing — checked 2026-12-16

## Anthropic
- Claude Fable 5.2: input $8.00 / output $40.00 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-16
- Prompt caching (Claude Fable 5.2): write (5m TTL) $10.00 (1.25x) / read $0.20 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-16
- Claude Opus 5.5: input $4.00 / output $20.00 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-16
- Prompt caching (Claude Opus 5.5): write (5m TTL) $5.00 (1.25x) / read $0.20 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-16
- Claude Sonnet 5.5: input $2.00 / output $10.00 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-16
- Prompt caching (Claude Sonnet 5.5): write (5m TTL) $2.50 (1.25x) / read $0.10 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-16
- Claude Haiku 5.5 (<100k context): input $0.10 / output $0.50 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-16
- Prompt caching (Claude Haiku 5.5): write (5m TTL) $0.125 (1.25x) / read $0.01 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-16
- Batch API (Anthropic): 50% discount on input & output (stacks with prompt caching) — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-16

## Google (Gemini)
- Gemini 4 Carbon: input $4.00 / output $20.00 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-16
- Context caching (Gemini 4 Carbon): write $5.00 (1.25x) / read $0.40 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-16
- Gemini 4 Neon: input $3.00 / output $15.00 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-16
- Context caching (Gemini 4 Neon): write $3.75 (1.25x) / read $0.30 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-16
- Gemini 4 Hydrogen: input $1.50 / output $7.50 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-16
- Context caching (Gemini 4 Hydrogen): write $1.875 (1.25x) / read $0.15 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-16
- Gemini 3.1 Flash-Lite: input $0.25 / output $1.50 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-16
- Context caching (Gemini 3.1 Flash-Lite): write $0.3125 (1.25x) / read $0.025 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-16
- Batch API (Google Gemini): 50% discount on standard input & output rates — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-16

## Mistral AI
- Mistral Large 4: input $1.36 / output $4.18 per 1M tokens — https://mistral.ai/pricing — checked 2026-12-16
- Prompt caching (Mistral Large 4): read $0.14 per 1M tokens (approx. 90% discount) — https://mistral.ai/pricing — checked 2026-12-16
- Mistral Large 3: input $0.50 / output $1.50 per 1M tokens — https://mistral.ai/pricing — checked 2026-12-16
- Prompt caching (Mistral Large 3): read $0.05 per 1M tokens — https://mistral.ai/pricing — checked 2026-12-16
- Mistral Small 4: input $0.15 / output $0.60 per 1M tokens — https://mistral.ai/pricing — checked 2026-12-16
- Prompt caching (Mistral Small 4): read $0.015 per 1M tokens — https://mistral.ai/pricing — checked 2026-12-16
- Batch API (Mistral): 50% discount on list prices — https://mistral.ai/pricing — checked 2026-12-16

## DeepSeek
- DeepSeek V4 Pro (peak standard rate): input $1.32 / output $3.96 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-16
- Prompt caching (DeepSeek V4 Pro): cache hit $0.044 (peak) / $0.022 (off-peak) per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-16
- DeepSeek V4.1 Flash (peak standard rate): input $0.30 / output $1.20 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-16
- Prompt caching (DeepSeek V4.1 Flash): cache hit $0.006 (peak) / $0.003 (off-peak) per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-16
- Note: DeepSeek off-peak UTC windows (outside 01:00–04:00 & 06:00–10:00 UTC Mon–Fri) carry a 50% discount; TokenTrim conservatively models peak list rates so we never over-promise savings for daytime US/EU traffic.

## Together AI (Hosted Open-Weight Llama)
- Llama 3.1 405B Instruct: input $3.50 / output $3.50 per 1M tokens — https://www.together.ai/pricing — checked 2026-12-16
- Llama 3.3 70B Instruct: input $0.88 / output $0.88 per 1M tokens — https://www.together.ai/pricing — checked 2026-12-16
- Llama 3.1 8B Instruct Turbo: input $0.18 / output $0.18 per 1M tokens — https://www.together.ai/pricing — checked 2026-12-16

## Groq (Hosted Open-Weight LPU)
- Qwen 3.8 27B: input $0.80 / output $4.00 per 1M tokens — https://groq.com/pricing — checked 2026-12-16
- GPT-OSS 120B: input $0.15 / output $0.60 per 1M tokens — https://groq.com/pricing — checked 2026-12-16
- Prompt caching (GPT-OSS 120B): read $0.075 per 1M tokens (50% off input) — https://groq.com/pricing — checked 2026-12-16
- GPT-OSS 20B: input $0.075 / output $0.30 per 1M tokens — https://groq.com/pricing — checked 2026-12-16
- Prompt caching (GPT-OSS 20B): read $0.0375 per 1M tokens — https://groq.com/pricing — checked 2026-12-16
- Batch API (Groq): 50% discount on token rates — https://groq.com/pricing — checked 2026-12-16
