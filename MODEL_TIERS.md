# Model Quality Tiers by Task Type

Every model in TokenTrim is mapped to one of three quality tiers per task type in [`src/lib/models.ts`](src/lib/models.ts):
- **`frontier`**: Eligible for `"must_stay_frontier"`, `"good_enough"`, and `"cheapest_that_works"`.
- **`strong`**: Eligible for `"good_enough"` and `"cheapest_that_works"`.
- **`economy`**: Eligible only for `"cheapest_that_works"` (and small-model complexity routing when quality is not locked to `"must_stay_frontier"`).

## Reference Sources
- **Artificial Analysis Intelligence & Speed Index:** https://artificialanalysis.ai/leaderboards/models (checked 2026-12-16)
- **LiveBench 2.0 (Long-horizon, coding, agentic, data analysis):** https://livebench.ai/ (checked 2026-12-16)
- **SWE-bench Verified / Pro (Autonomous coding):** https://www.swebench.com/ (checked 2026-12-16)

## Task-Specific Placements & Judgment Calls

### 1. Chat / Assistant (`chat`)
- **Frontier:** GPT-6.3 Astra, GPT-6.2 Sol, Claude Fable 5.2, Claude Opus 5.5, Claude Sonnet 5.5, Gemini 4 Carbon, Gemini 4 Neon, Mistral Large 4, DeepSeek V4 Pro.
- **Strong:** Gemini 4 Hydrogen, Mistral Large 3, DeepSeek V4.1 Flash, Llama 3.1 405B, Llama 3.3 70B, Qwen 3.8 27B (Groq), GPT-OSS 120B (Groq).
- **Economy:** GPT-6 Luna, Claude Haiku 5.5, Gemini 3.1 Flash-Lite, Mistral Small 4, Llama 3.1 8B Turbo, GPT-OSS 20B (Groq).
- *Judgment call:* Mid-tier workhorses (`GPT-6.2 Sol`, `Claude Sonnet 5.5`, `Mistral Large 4`) are placed in `frontier` for general chat because LiveBench and Artificial Analysis show minimal user-perceived degradation on conversational turns compared to ultra-expensive reasoning models (`Astra`/`Fable 5.2`).

### 2. Classification & Extraction (`classification_extraction`)
- **Frontier:** GPT-6.3 Astra, GPT-6.2 Sol, Claude Fable 5.2, Claude Opus 5.5, Claude Sonnet 5.5, Gemini 4 Carbon, Gemini 4 Neon, Gemini 4 Hydrogen, Mistral Large 4, DeepSeek V4 Pro.
- **Strong:** GPT-6 Luna, Claude Haiku 5.5, Gemini 3.1 Flash-Lite, Mistral Large 3, Mistral Small 4, DeepSeek V4.1 Flash, Llama 3.1 405B, Llama 3.3 70B, Qwen 3.8 27B, GPT-OSS 120B, GPT-OSS 20B.
- **Economy:** Llama 3.1 8B Turbo.
- *Judgment call:* Structured JSON extraction and ticket tagging saturate quickly. Placing `GPT-6 Luna`, `Claude Haiku 5.5`, `Gemini 3.1 Flash-Lite`, and `GPT-OSS 20B` in `strong` reflects benchmark parity on constrained-schema classification and is the single largest cost-saving insight for over-provisioned teams.

### 3. Summarisation (`summarisation`)
- **Frontier:** GPT-6.3 Astra, GPT-6.2 Sol, Claude Fable 5.2, Claude Opus 5.5, Claude Sonnet 5.5, Gemini 4 Carbon, Gemini 4 Neon, Mistral Large 4, DeepSeek V4 Pro.
- **Strong:** Gemini 4 Hydrogen, Mistral Large 3, DeepSeek V4.1 Flash, Llama 3.1 405B, Llama 3.3 70B, Qwen 3.8 27B, GPT-OSS 120B.
- **Economy:** GPT-6 Luna, Claude Haiku 5.5, Gemini 3.1 Flash-Lite, Mistral Small 4, Llama 3.1 8B Turbo, GPT-OSS 20B.
- *Judgment call:* Long-document faithfulness drops on tiny models when context > 32k tokens, so tiny models stay `economy` for summarisation even though they are `strong` for classification.

### 4. Code Generation (`code_generation`)
- **Frontier:** GPT-6.3 Astra, Claude Fable 5.2, Claude Opus 5.5, Gemini 4 Carbon, Gemini 4 Neon, DeepSeek V4 Pro.
- **Strong:** GPT-6.2 Sol, Claude Sonnet 5.5, Gemini 4 Hydrogen, Mistral Large 4, Mistral Large 3, DeepSeek V4.1 Flash, Llama 3.1 405B, Qwen 3.8 27B, GPT-OSS 120B.
- **Economy:** GPT-6 Luna, Claude Haiku 5.5, Gemini 3.1 Flash-Lite, Mistral Small 4, Llama 3.3 70B, Llama 3.1 8B Turbo, GPT-OSS 20B.
- *Judgment call:* SWE-bench Verified separates true multi-file coding models (`Claude Opus 5.5`, `GPT-6.3 Astra`, `DeepSeek V4 Pro`) from mid-tier models (`Sol`, `Sonnet 5.5`). We keep `Sol` and `Sonnet 5.5` in `strong` (not `frontier`) for code generation so users who specify `"must_stay_frontier"` for coding are never silently downgraded off top SWE-bench performers.

### 5. RAG / Q&A (`rag_qa`)
- **Frontier:** GPT-6.3 Astra, Claude Fable 5.2, Claude Opus 5.5, Gemini 4 Carbon, Gemini 4 Neon, Mistral Large 4, DeepSeek V4 Pro.
- **Strong:** GPT-6.2 Sol, Claude Sonnet 5.5, Gemini 4 Hydrogen, Mistral Large 3, DeepSeek V4.1 Flash, Llama 3.1 405B, Llama 3.3 70B, Qwen 3.8 27B, GPT-OSS 120B.
- **Economy:** GPT-6 Luna, Claude Haiku 5.5, Gemini 3.1 Flash-Lite, Mistral Small 4, Llama 3.1 8B Turbo, GPT-OSS 20B.
- *Judgment call:* Context-window filtering (`model.contextWindow >= avgInputTokens`) runs before tier selection, preventing tiny-context models from winning RAG workloads with 200k+ token payloads.

### 6. Agentic / Multi-step (`agentic_multistep`)
- **Frontier:** GPT-6.3 Astra, Claude Fable 5.2, Claude Opus 5.5, Gemini 4 Carbon, Gemini 4 Neon.
- **Strong:** GPT-6.2 Sol, Claude Sonnet 5.5, Gemini 4 Hydrogen, Mistral Large 4, DeepSeek V4 Pro.
- **Economy:** All remaining small/mid open-weight and flash-lite models.
- *Judgment call:* LiveBench 2.0 long-horizon agent benchmarks penalize error compounding sharply. Even `DeepSeek V4 Pro` is held at `strong` rather than `frontier` for long-horizon agentic tool loops, ensuring `"must_stay_frontier"` strictly preserves top tool-calling reliability.
