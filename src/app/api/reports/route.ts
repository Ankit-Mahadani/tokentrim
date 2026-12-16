import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { evaluatePortfolio } from "@/lib/cost-engine";
import { sendReportEmail } from "@/lib/email";
import { getBaseUrl, getClientIp } from "@/lib/request-ip";
import { SaveReportSchema } from "@/lib/schemas";
import { checkRateLimit, saveAuditReport } from "@/lib/store";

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

  const parsed = SaveReportSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        message:
          parsed.error.issues[0]?.message ?? "Invalid report submission fields.",
      },
      { status: 400 }
    );
  }

  const ip = getClientIp(req);
  const rate = await checkRateLimit(`reports:${ip}`, 15, 3600);
  if (!rate.allowed) {
    return NextResponse.json(
      {
        ok: false,
        message:
          "Too many saved reports from this IP (max 15/hour). Please try again later.",
      },
      { status: 429 }
    );
  }

  // Always compute the deterministic cost breakdown server-side
  const summary = evaluatePortfolio(parsed.data.workloads);
  const slug = `tt_${crypto.randomBytes(6).toString("hex")}`;

  const saveResult = await saveAuditReport({
    slug,
    workloads: parsed.data.workloads,
    summary,
    email: parsed.data.email,
    companyName: parsed.data.companyName,
    role: parsed.data.role,
    spendBand: parsed.data.spendBand,
    alertOnly: parsed.data.alertOnly,
  });

  if (!saveResult.ok) {
    return NextResponse.json(
      { ok: false, message: `Could not persist report: ${saveResult.error}` },
      { status: 500 }
    );
  }

  const baseUrl = getBaseUrl(req);
  const reportUrl = `${baseUrl}/r/${slug}`;
  const emailResult = await sendReportEmail({
    to: parsed.data.email,
    reportUrl,
    summary,
    alertOnly: Boolean(parsed.data.alertOnly),
  });

  return NextResponse.json(
    {
      ok: true,
      slug,
      reportPath: `/r/${slug}`,
      reportUrl,
      storage: saveResult.storage,
      emailStatus: emailResult.status,
      emailReason: "reason" in emailResult ? emailResult.reason : undefined,
    },
    { status: 201 }
  );
}
