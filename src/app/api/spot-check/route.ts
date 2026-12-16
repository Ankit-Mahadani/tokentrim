import { NextRequest, NextResponse } from "next/server";
import { runLiveSpotCheck } from "@/lib/llm-client";
import { getModelById } from "@/lib/models";
import { getClientIp } from "@/lib/request-ip";
import { SpotCheckSchema } from "@/lib/schemas";
import { checkRateLimit } from "@/lib/store";

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { ok: false, message: "Invalid JSON payload." },
      { status: 400 }
    );
  }

  const parsed = SpotCheckSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        message: parsed.error.issues[0]?.message ?? "Invalid spot-check input.",
      },
      { status: 400 }
    );
  }

  const currentModel = getModelById(parsed.data.currentModelId);
  const recommendedModel = getModelById(parsed.data.recommendedModelId);
  if (!currentModel || !recommendedModel) {
    return NextResponse.json(
      { ok: false, message: "Unknown model selected for spot-check." },
      { status: 400 }
    );
  }

  const ip = getClientIp(req);
  const rate = await checkRateLimit(`spotcheck:${ip}`, 5, 3600);
  if (!rate.allowed) {
    return NextResponse.json(
      {
        ok: false,
        message: "Live spot-check rate limit reached (5/hour per IP).",
      },
      { status: 429 }
    );
  }

  const result = await runLiveSpotCheck({
    prompt: parsed.data.prompt,
    currentModelLabel: `${currentModel.providerLabel} ${currentModel.name}`,
    recommendedModelLabel: `${recommendedModel.providerLabel} ${recommendedModel.name}`,
  });

  if (!result.ok) {
    return NextResponse.json(result, { status: 200 });
  }

  return NextResponse.json(result, { status: 200 });
}
