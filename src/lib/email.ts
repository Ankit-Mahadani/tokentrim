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
    process.env.RESEND_FROM_EMAIL || "TokenTrim by Meterline <onboarding@resend.dev>";

  const resend = new Resend(apiKey);
  const { totals, recommendationTier } = params.summary;

  const subject = params.alertOnly
    ? `Your TokenTrim stack snapshot + price-drop alert is active`
    : `Your TokenTrim Audit: Save ${formatUsd(totals.annualSavings)}/yr on LLM APIs`;

  const headlineLine =
    recommendationTier === "already_lean"
      ? "Good news: your current stack is already near-optimal (under $50/mo additional savings). We'll notify you if provider pricing drops."
      : `Potential self-serve savings: ${formatUsd(totals.monthlySavings)}/mo (${formatUsd(totals.annualSavings)}/yr), or ${formatUsd(totals.totalWithMeterlineAnnualSavings)}/yr with Meterline committed capacity.`;

  const meterlineCta =
    recommendationTier === "high_savings"
      ? `<p style="margin-top:16px;padding:12px 16px;background:#ecfdf5;border-radius:8px;color:#065f46;"><strong>High-Savings Stack Detected:</strong> You qualify for an extra 20% committed-use discount + automated routing review with Meterline.</p>`
      : "";

  const html = `
    <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;max-width:600px;margin:0 auto;padding:24px;color:#0f172a;">
      <p style="font-size:12px;text-transform:uppercase;letter-spacing:0.08em;color:#4f46e5;font-weight:700;margin:0 0 8px;">TokenTrim by Meterline</p>
      <h1 style="font-size:22px;margin:0 0 12px;">Your LLM Cost Audit is Ready</h1>
      <p style="font-size:15px;line-height:1.6;color:#334155;">${headlineLine}</p>
      <table style="width:100%;border-collapse:collapse;margin:16px 0;background:#f8fafc;border-radius:8px;">
        <tr>
          <td style="padding:12px;border-bottom:1px solid #e2e8f0;color:#64748b;">Current monthly spend</td>
          <td style="padding:12px;border-bottom:1px solid #e2e8f0;text-align:right;font-weight:700;">${formatUsd(totals.currentMonthlySpend)}/mo</td>
        </tr>
        <tr>
          <td style="padding:12px;border-bottom:1px solid #e2e8f0;color:#64748b;">Optimized monthly spend</td>
          <td style="padding:12px;border-bottom:1px solid #e2e8f0;text-align:right;font-weight:700;color:#059669;">${formatUsd(totals.optimizedMonthlySpend)}/mo</td>
        </tr>
        <tr>
          <td style="padding:12px;color:#64748b;">With Meterline (-20% committed)</td>
          <td style="padding:12px;text-align:right;font-weight:700;color:#4f46e5;">${formatUsd(totals.withMeterlineMonthlySpend)}/mo</td>
        </tr>
      </table>
      ${meterlineCta}
      <p style="margin:24px 0;">
        <a href="${params.reportUrl}" style="display:inline-block;background:#0f172a;color:#ffffff;text-decoration:none;padding:12px 20px;border-radius:8px;font-weight:600;">View Full Shareable Report →</a>
      </p>
      <p style="font-size:12px;color:#64748b;">Note: Your email and company name are never shown on the public link (${params.reportUrl}).</p>
    </div>
  `;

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
