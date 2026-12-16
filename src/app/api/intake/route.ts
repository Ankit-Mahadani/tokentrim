import { NextRequest, NextResponse } from "next/server";
import { runPlainEnglishIntake } from "@/lib/llm-client";
import { getClientIp } from "@/lib/request-ip";
import { IntakeRequestSchema } from "@/lib/schemas";
import { checkRateLimit } from "@/lib/store";

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      {
        ok: false,
        fallbackRequired: true,
        reason: "invalid_request",
        message: "Invalid JSON payload.",
      },
      { status: 400 }
    );
  }

  const parsed = IntakeRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        fallbackRequired: false,
        reason: "validation_error",
        message:
          parsed.error.issues[0]?.message ??
          "Description must be between 10 and 1,500 characters.",
      },
      { status: 400 }
    );
  }

  const ip = getClientIp(req);
  const rate = await checkRateLimit(`intake:${ip}`, 10, 3600);
  if (!rate.allowed) {
    return NextResponse.json(
      {
        ok: false,
        fallbackRequired: true,
        reason: "rate_limited",
        message:
          "Hourly AI intake limit reached for your IP (10/hr). Use the manual form below — it runs locally with zero limits.",
      },
      {
        status: 429,
        headers: { "X-RateLimit-Remaining": "0", "X-RateLimit-Reset": rate.resetAt },
      }
    );
  }

  const outcome = await runPlainEnglishIntake(parsed.data.description);
  if (!outcome.ok) {
    const status = outcome.reason === "daily_cap_reached" ? 429 : 200;
    return NextResponse.json(outcome, {
      status,
      headers: { "X-RateLimit-Remaining": String(rate.remaining) },
    });
  }

  return NextResponse.json(outcome, {
    status: 200,
    headers: { "X-RateLimit-Remaining": String(rate.remaining) },
  });
}
