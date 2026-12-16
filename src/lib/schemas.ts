import { z } from "zod";

export const TASK_TYPES = [
  "chat",
  "classification_extraction",
  "summarisation",
  "code_generation",
  "rag_qa",
  "agentic_multistep",
] as const;

export type TaskType = (typeof TASK_TYPES)[number];

export const TASK_TYPE_LABELS: Record<TaskType, string> = {
  chat: "Chat / Assistant",
  classification_extraction: "Classification & Extraction",
  summarisation: "Summarisation",
  code_generation: "Code Generation",
  rag_qa: "RAG / Q&A",
  agentic_multistep: "Agentic / Multi-step",
};

export const QUALITY_REQUIREMENTS = [
  "must_stay_frontier",
  "good_enough",
  "cheapest_that_works",
] as const;

export type QualityRequirement = (typeof QUALITY_REQUIREMENTS)[number];

export const QUALITY_REQUIREMENT_LABELS: Record<
  QualityRequirement,
  { label: string; description: string }
> = {
  must_stay_frontier: {
    label: "Must stay frontier",
    description: "Only top-tier models for this task; zero complexity routing downgrade.",
  },
  good_enough: {
    label: "Good enough is fine",
    description: "Strong mid-tier models allowed; easy requests can route to a small model.",
  },
  cheapest_that_works: {
    label: "Cheapest that works",
    description: "Economy models eligible when task benchmarks support reliable output.",
  },
};

export const WorkloadLineSchema = z.object({
  id: z.string().min(1).max(64),
  name: z.string().trim().min(1, "Give this workload a short name").max(100),
  provider: z.string().min(1),
  modelId: z.string().min(1),
  requestsPerMonth: z.number().int().min(1).max(1_000_000_000),
  avgInputTokens: z.number().int().min(1).max(2_000_000),
  avgOutputTokens: z.number().int().min(0).max(500_000),
  taskType: z.enum(TASK_TYPES),
  qualityRequirement: z.enum(QUALITY_REQUIREMENTS),
  repeatedPrefixShare: z.number().min(0).max(0.95),
  batchableShare: z.number().min(0).max(1),
  inferredFields: z.array(z.string()).optional(),
});

export type WorkloadLine = z.infer<typeof WorkloadLineSchema>;

export const IntakeRequestSchema = z.object({
  description: z
    .string()
    .trim()
    .min(10, "Describe your workload in at least 10 characters.")
    .max(1500, "Keep your description under 1,500 characters."),
});

export const IntakeExtractedLineSchema = z.object({
  name: z.string().trim().min(1).max(100),
  modelId: z.string().min(1),
  requestsPerMonth: z.number().int().min(1).max(1_000_000_000),
  avgInputTokens: z.number().int().min(1).max(2_000_000),
  avgOutputTokens: z.number().int().min(0).max(500_000),
  taskType: z.enum(TASK_TYPES),
  qualityRequirement: z.enum(QUALITY_REQUIREMENTS),
  repeatedPrefixShare: z.number().min(0).max(0.95),
  batchableShare: z.number().min(0).max(1),
  inferredFields: z.array(z.string()).default([]),
});

export const IntakeLLMOutputSchema = z.object({
  lines: z.array(IntakeExtractedLineSchema).min(1).max(10),
  assumptionsNote: z.string().max(400).optional(),
});

export type IntakeLLMOutput = z.infer<typeof IntakeLLMOutputSchema>;

export const SPEND_BANDS = [
  "<$500/mo",
  "$500-$2,000/mo",
  "$2,000-$10,000/mo",
  "$10,000-$50,000/mo",
  "$50,000+/mo",
] as const;

export const SaveReportSchema = z.object({
  workloads: z.array(WorkloadLineSchema).min(1).max(20),
  email: z.string().trim().email("Enter a valid work or personal email."),
  companyName: z.string().trim().max(100).optional().default(""),
  role: z.string().trim().max(80).optional().default(""),
  spendBand: z.enum(SPEND_BANDS).optional(),
  alertOnly: z.boolean().optional().default(false),
});

export type SaveReportInput = z.infer<typeof SaveReportSchema>;

export const SpotCheckSchema = z.object({
  prompt: z
    .string()
    .trim()
    .min(5, "Enter a sample prompt (at least 5 characters).")
    .max(800, "Sample prompt must be 800 characters or fewer."),
  currentModelId: z.string().min(1),
  recommendedModelId: z.string().min(1),
});
