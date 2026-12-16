import { ImageResponse } from "next/og";
import { getPublicReportBySlug } from "@/lib/store";

export const alt = "TokenTrim LLM Cost Audit Savings Summary";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

function fmtUsd(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: amount >= 100 ? 0 : 2,
  }).format(amount);
}

export default async function Image({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const record = await getPublicReportBySlug(slug);

  const annualSavings = record
    ? fmtUsd(record.summary.totals.annualSavings)
    : "$0";
  const currentMonthly = record
    ? fmtUsd(record.summary.totals.currentMonthlySpend)
    : "$0";
  const optimizedMonthly = record
    ? fmtUsd(record.summary.totals.optimizedMonthlySpend)
    : "$0";
  const meterlineMonthly = record
    ? fmtUsd(record.summary.totals.withMeterlineMonthlySpend)
    : "$0";
  const savingsPct = record ? record.summary.totals.savingsPercent : 0;
  const topLine = record?.summary.lines[0];

  return new ImageResponse(
    (
      <div
        style={{
          height: "100%",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#0b1120",
          color: "#f8fafc",
          padding: "56px 64px",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
            <div
              style={{
                width: "44px",
                height: "44px",
                borderRadius: "10px",
                backgroundColor: "#10b981",
                color: "#0b1120",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontWeight: 800,
                fontSize: "20px",
              }}
            >
              TT
            </div>
            <div style={{ display: "flex", fontSize: "28px", fontWeight: 700 }}>
              TokenTrim by Meterline
            </div>
          </div>

          <div
            style={{
              display: "flex",
              padding: "8px 18px",
              borderRadius: "999px",
              backgroundColor: "rgba(16, 185, 129, 0.16)",
              border: "1px solid rgba(16, 185, 129, 0.45)",
              color: "#6ee7b7",
              fontSize: "20px",
              fontWeight: 600,
            }}
          >
            {savingsPct}% Cost Reduction
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
          <div style={{ fontSize: "24px", color: "#94a3b8", display: "flex" }}>
            Identified Annual Self-Serve LLM Savings
          </div>
          <div
            style={{
              fontSize: "88px",
              fontWeight: 800,
              color: "#34d399",
              lineHeight: 1.05,
              display: "flex",
            }}
          >
            {annualSavings} / yr
          </div>
          {topLine && (
            <div style={{ fontSize: "24px", color: "#cbd5e1", display: "flex" }}>
              Top switch: {topLine.currentModel.name} →{" "}
              {topLine.recommendedModel.name}
            </div>
          )}
        </div>

        <div
          style={{
            display: "flex",
            gap: "24px",
            borderTop: "1px solid #1e293b",
            paddingTop: "28px",
          }}
        >
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              flex: 1,
              backgroundColor: "#111827",
              borderRadius: "14px",
              padding: "18px 22px",
            }}
          >
            <div style={{ fontSize: "18px", color: "#94a3b8", display: "flex" }}>
              Current Spend
            </div>
            <div style={{ fontSize: "34px", fontWeight: 700, display: "flex" }}>
              {currentMonthly}/mo
            </div>
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              flex: 1,
              backgroundColor: "#064e3b",
              borderRadius: "14px",
              padding: "18px 22px",
            }}
          >
            <div style={{ fontSize: "18px", color: "#a7f3d0", display: "flex" }}>
              Optimized Spend
            </div>
            <div style={{ fontSize: "34px", fontWeight: 700, display: "flex" }}>
              {optimizedMonthly}/mo
            </div>
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              flex: 1,
              backgroundColor: "#1e1b4b",
              borderRadius: "14px",
              padding: "18px 22px",
            }}
          >
            <div style={{ fontSize: "18px", color: "#c7d2fe", display: "flex" }}>
              With Meterline (-20%)
            </div>
            <div style={{ fontSize: "34px", fontWeight: 700, display: "flex" }}>
              {meterlineMonthly}/mo
            </div>
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}
