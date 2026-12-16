import type { WorkloadLine } from "./schemas";

export interface WorkloadPreset {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  lines: WorkloadLine[];
}

export const WORKLOAD_PRESETS: WorkloadPreset[] = [
  {
    id: "saas-support-plus-tagger",
    title: "Series A Support Bot + Nightly Tagger",
    subtitle: "Classic over-provisioned stack: GPT-6.3 Astra on both live chat and 200k batch tagging.",
    badge: "High savings (~$4,800+/mo)",
    lines: [
      {
        id: "preset-chat-1",
        name: "Customer Support Copilot",
        provider: "openai",
        modelId: "gpt-6.3-astra",
        requestsPerMonth: 85_000,
        avgInputTokens: 3_200,
        avgOutputTokens: 420,
        taskType: "chat",
        qualityRequirement: "good_enough",
        repeatedPrefixShare: 0.68,
        batchableShare: 0,
      },
      {
        id: "preset-tag-2",
        name: "Nightly Ticket Tagger & Sentiment",
        provider: "openai",
        modelId: "gpt-6.3-astra",
        requestsPerMonth: 220_000,
        avgInputTokens: 1_100,
        avgOutputTokens: 85,
        taskType: "classification_extraction",
        qualityRequirement: "cheapest_that_works",
        repeatedPrefixShare: 0.45,
        batchableShare: 1.0,
      },
    ],
  },
  {
    id: "rag-legal-copilot",
    title: "Legal RAG Copilot + Contract Extractor",
    subtitle: "Heavy context Claude Fable 5.2 workload with long static policy prefixes.",
    badge: "High savings (~$6,500+/mo)",
    lines: [
      {
        id: "preset-rag-1",
        name: "Clause Q&A Assistant",
        provider: "anthropic",
        modelId: "claude-fable-5.2",
        requestsPerMonth: 45_000,
        avgInputTokens: 8_500,
        avgOutputTokens: 600,
        taskType: "rag_qa",
        qualityRequirement: "good_enough",
        repeatedPrefixShare: 0.55,
        batchableShare: 0.1,
      },
      {
        id: "preset-sum-2",
        name: "Overnight Filing Summariser",
        provider: "anthropic",
        modelId: "claude-opus-5.5",
        requestsPerMonth: 30_000,
        avgInputTokens: 14_000,
        avgOutputTokens: 900,
        taskType: "summarisation",
        qualityRequirement: "good_enough",
        repeatedPrefixShare: 0.35,
        batchableShare: 0.9,
      },
    ],
  },
  {
    id: "already-lean-stack",
    title: "Already-Lean Classifier Setup",
    subtitle: "Small-volume extraction already running on GPT-6 Luna — tests honest <$50/mo behavior.",
    badge: "Lean (<$50/mo savings)",
    lines: [
      {
        id: "preset-lean-1",
        name: "Webhook Email Classifier",
        provider: "openai",
        modelId: "gpt-6-luna",
        requestsPerMonth: 60_000,
        avgInputTokens: 700,
        avgOutputTokens: 60,
        taskType: "classification_extraction",
        qualityRequirement: "cheapest_that_works",
        repeatedPrefixShare: 0.3,
        batchableShare: 0,
      },
    ],
  },
];

export const EXAMPLE_PLAIN_ENGLISH =
  "We run a customer support bot on GPT-6.3 Astra handling about 60k chats a month with a long 2,500-token system prompt, plus a nightly job that tags and classifies 200k support tickets.";
