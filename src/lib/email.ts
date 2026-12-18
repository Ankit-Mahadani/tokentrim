import { Resend } from "resend";
import type { PortfolioCostReport } from "./cost-engine";

export type EmailSendResult =
  | { status: "sent"; id: string }
  | { status: "pending_config"; reason: string }
  | { status: "failed"; reason: string };

function formatUsd(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: amount >= 100 ? 0 : 2,
  }).format(amount);
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export async function sendReportEmail(params: {
  to: string;
  reportUrl: string;
  summary: PortfolioCostReport;
  alertOnly: boolean;
}): Promise<EmailSendResult> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    return {
      status: "pending_config",
      reason: "RESEND_API_KEY is not configured yet.",
    };
  }

  const from =
    process.env.RESEND_FROM_EMAIL ||
    "TokenTrim by Meterline <onboarding@resend.dev>";

  const resend = new Resend(apiKey);
  const { totals, lines, recommendationTier } = params.summary;

  const subject = params.alertOnly
    ? "TokenTrim: Your stack snapshot & price-drop alert is active"
    : `TokenTrim Audit: Save ${formatUsd(totals.annualSavings)}/yr (${totals.savingsPercent}% off) on LLM APIs`;

  const headlineCopy =
    recommendationTier === "already_lean"
      ? "Good news: your current LLM stack is already lean (under $50/mo additional savings). We will notify you automatically if provider pricing drops."
      : `We identified <strong>${formatUsd(totals.monthlySavings)}/mo (${formatUsd(totals.annualSavings)}/yr)</strong> in self-serve savings, or <strong>${formatUsd(totals.totalWithMeterlineAnnualSavings)}/yr</strong> with Meterline committed capacity.`;

  const lineRowsHtml = lines
    .map(
      (line) => `
      <tr>
        <td style="padding:12px 14px;border-bottom:1px solid #e2e8f0;font-size:13px;color:#0f172a;">
          <strong>${escapeHtml(line.lineName)}</strong><br/>
          <span style="font-size:12px;color:#64748b;">${escapeHtml(line.currentModel.name)} &rarr; <span style="color:#059669;font-weight:600;">${escapeHtml(line.recommendedModel.name)}</span></span>
        </td>
        <td style="padding:12px 14px;border-bottom:1px solid #e2e8f0;text-align:right;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:13px;color:#059669;font-weight:700;white-space:nowrap;">
          -${formatUsd(line.monthlySavings)}/mo
        </td>
      </tr>`
    )
    .join("");

  const meterlineBanner =
    recommendationTier === "high_savings"
      ? `
      <div style="margin-top:20px;padding:16px 18px;background:#111827;border-radius:14px;color:#f8fafc;">
        <div style="display:inline-block;background:#a3e635;color:#111827;font-size:11px;font-weight:800;padding:3px 10px;border-radius:999px;text-transform:uppercase;letter-spacing:0.04em;">
          High-Savings Stack (&gt;$1,000/mo)
        </div>
        <p style="margin:10px 0 0;font-size:13px;line-height:1.55;color:#cbd5e1;">
          At your volume, Meterline&rsquo;s flat 20% committed-use discount + automated routing saves an extra <strong style="color:#a3e635;">${formatUsd(totals.levers.meterlineCommitted)}/mo</strong> (${formatUsd(totals.totalWithMeterlineAnnualSavings)}/yr total).
        </p>
      </div>`
      : "";

  const html = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8" /><meta name="viewport" content="width=device-width,initial-scale=1" /></head>
<body style="margin:0;padding:24px 12px;background-color:#f5f7fa;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f172a;">
  <div style="max-width:620px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:20px;overflow:hidden;">
    <!-- Top Brand Header matching Website Theme -->
    <div style="background:#111827;padding:22px 28px;">
      <table role="presentation" style="width:100%;border-collapse:collapse;">
        <tr>
          <td style="vertical-align:middle;">
            <span style="display:inline-block;background:#a3e635;color:#111827;font-weight:800;font-size:13px;padding:6px 10px;border-radius:8px;font-family:ui-monospace,monospace;">TT</span>
            <span style="margin-left:10px;font-size:18px;font-weight:800;color:#ffffff;vertical-align:middle;">TokenTrim</span>
            <span style="margin-left:6px;font-size:11px;font-weight:600;color:#a3e635;vertical-align:middle;">by Meterline</span>
          </td>
          <td style="text-align:right;vertical-align:middle;">
            <span style="display:inline-block;background:rgba(163,230,53,0.16);border:1px solid rgba(163,230,53,0.4);color:#bef264;font-size:11px;font-weight:700;padding:4px 10px;border-radius:999px;">
              -${totals.savingsPercent}% Cost Audit
            </span>
          </td>
        </tr>
      </table>
    </div>

    <!-- Main Body -->
    <div style="padding:28px;">
      <h1 style="margin:0 0 10px;font-size:22px;font-weight:800;color:#0f172a;">Your LLM Cost Audit is Ready</h1>
      <p style="margin:0 0 20px;font-size:14px;line-height:1.6;color:#334155;">${headlineCopy}</p>

      <!-- KPI Strip -->
      <table role="presentation" style="width:100%;border-collapse:separate;border-spacing:8px 0;margin:0 -8px 20px;">
        <tr>
          <td style="width:33.3%;background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:14px;">
            <div style="font-size:11px;text-transform:uppercase;color:#64748b;font-weight:700;">Current</div>
            <div style="margin-top:4px;font-size:18px;font-weight:800;color:#0f172a;font-family:ui-monospace,monospace;">${formatUsd(totals.currentMonthlySpend)}/mo</div>
          </td>
          <td style="width:33.3%;background:#ecfdf5;border:1px solid #a7f3d0;border-radius:12px;padding:14px;">
            <div style="font-size:11px;text-transform:uppercase;color:#065f46;font-weight:700;">Optimized</div>
            <div style="margin-top:4px;font-size:18px;font-weight:800;color:#047857;font-family:ui-monospace,monospace;">${formatUsd(totals.optimizedMonthlySpend)}/mo</div>
          </td>
          <td style="width:33.3%;background:#f7fee7;border:1px solid #bef264;border-radius:12px;padding:14px;">
            <div style="font-size:11px;text-transform:uppercase;color:#3f6212;font-weight:700;">Meterline (-20%)</div>
            <div style="margin-top:4px;font-size:18px;font-weight:800;color:#111827;font-family:ui-monospace,monospace;">${formatUsd(totals.withMeterlineMonthlySpend)}/mo</div>
          </td>
        </tr>
      </table>

      <!-- Workload Breakdown -->
      <div style="border:1px solid #e2e8f0;border-radius:14px;overflow:hidden;">
        <div style="background:#f8fafc;padding:10px 14px;border-bottom:1px solid #e2e8f0;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.05em;color:#475569;">
          Workload Breakdown (${lines.length})
        </div>
        <table role="presentation" style="width:100%;border-collapse:collapse;">
          ${lineRowsHtml}
        </table>
      </div>

      ${meterlineBanner}

      <!-- Primary CTA -->
      <div style="margin:26px 0 18px;text-align:center;">
        <a href="${escapeHtml(params.reportUrl)}" style="display:inline-block;background:#111827;color:#ffffff;text-decoration:none;padding:13px 26px;border-radius:999px;font-size:14px;font-weight:700;">
          Open Shareable Report &rarr;
        </a>
      </div>

      <p style="margin:0;font-size:12px;line-height:1.5;color:#64748b;text-align:center;">
        Privacy guarantee: your email and company name are stripped from <a href="${escapeHtml(params.reportUrl)}" style="color:#0f172a;">${escapeHtml(params.reportUrl)}</a>.
      </p>
    </div>
  </div>
</body>
</html>`;

  try {
    const { data, error } = await resend.emails.send({
      from,
      to: [params.to],
      subject,
      html,
    });
    if (error || !data?.id) {
      return {
        status: "failed",
        reason: error?.message || "Unknown Resend delivery error.",
      };
    }
    return { status: "sent", id: data.id };
  } catch (err) {
    return {
      status: "failed",
      reason: err instanceof Error ? err.message : "Failed to call Resend.",
    };
  }
}
