import { describe, expect, it } from "vitest";
import { parseAndValidateIntakeResponse } from "../intake";
import { importUsageCsv, SAMPLE_USAGE_CSV } from "../csv-import";

describe("intake LLM output validation", () => {
  it("accepts valid JSON wrapped in markdown fences and maps to WorkloadLine[]", () => {
    const llmReply = `\`\`\`json
{
  "lines": [
    {
      "name": "Support Bot",
      "modelId": "gpt-6.3-astra",
      "requestsPerMonth": 40000,
      "avgInputTokens": 3200,
      "avgOutputTokens": 350,
      "taskType": "chat",
      "qualityRequirement": "good_enough",
      "repeatedPrefixShare": 0.65,
      "batchableShare": 0,
      "inferredFields": ["avgInputTokens", "avgOutputTokens", "repeatedPrefixShare"]
    }
  ],
  "assumptionsNote": "Estimated token lengths from description."
}
\`\`\``;

    const result = parseAndValidateIntakeResponse(llmReply);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.workloadLines).toHaveLength(1);
      expect(result.workloadLines[0].provider).toBe("openai");
      expect(result.workloadLines[0].inferredFields).toContain("avgInputTokens");
    }
  });

  it("rejects malformed JSON or unsupported modelId values", () => {
    const badJson = parseAndValidateIntakeResponse("Sorry, I cannot help with that.");
    expect(badJson.ok).toBe(false);

    const unknownModel = parseAndValidateIntakeResponse(
      JSON.stringify({
        lines: [
          {
            name: "Bot",
            modelId: "nonexistent-model-99",
            requestsPerMonth: 1000,
            avgInputTokens: 500,
            avgOutputTokens: 100,
            taskType: "chat",
            qualityRequirement: "good_enough",
            repeatedPrefixShare: 0.2,
            batchableShare: 0,
            inferredFields: [],
          },
        ],
      })
    );
    expect(unknownModel.ok).toBe(false);
    if (!unknownModel.ok) {
      expect(unknownModel.error).toContain("unsupported modelId");
    }
  });

  it("rejects out-of-range schema values such as negative tokens or >0.95 prefix share", () => {
    const invalidRange = parseAndValidateIntakeResponse(
      JSON.stringify({
        lines: [
          {
            name: "Bot",
            modelId: "gpt-6.3-astra",
            requestsPerMonth: -50,
            avgInputTokens: 500,
            avgOutputTokens: 100,
            taskType: "chat",
            qualityRequirement: "good_enough",
            repeatedPrefixShare: 1.5,
            batchableShare: 0,
            inferredFields: [],
          },
        ],
      })
    );
    expect(invalidRange.ok).toBe(false);
  });
});

describe("usage CSV importer", () => {
  it("parses OpenAI/Anthropic style usage CSV exports into WorkloadLine[]", () => {
    const imported = importUsageCsv(SAMPLE_USAGE_CSV);
    expect(imported.lines).toHaveLength(2);
    expect(imported.rowsProcessed).toBe(2);
    expect(imported.lines[0].modelId).toBe("gpt-6.3-astra");
    expect(imported.lines[0].avgInputTokens).toBe(3000);
    expect(imported.lines[0].avgOutputTokens).toBe(400);
    expect(imported.lines[1].modelId).toBe("claude-opus-5.5");
  });
});
