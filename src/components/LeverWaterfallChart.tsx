import type { LeverBreakdown } from "@/lib/cost-engine";

interface LeverWaterfallChartProps {
  currentMonthlySpend: number;
  optimizedMonthlySpend: number;
  withMeterlineMonthlySpend: number;
  levers: LeverBreakdown;
}

function fmtUsd(n: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: n >= 100 ? 0 : 2,
  }).format(n);
}

export function LeverWaterfallChart({
  currentMonthlySpend,
  optimizedMonthlySpend,
  withMeterlineMonthlySpend,
  levers,
}: LeverWaterfallChartProps) {
  const maxVal = Math.max(currentMonthlySpend, 1);
  const items = [
    {
      label: "1. Model Downgrade",
      description: "Cheapest model meeting your task quality tier",
      amount: levers.downgrade,
      colorClass: "bg-emerald-600",
    },
    {
      label: "2. Prompt Caching",
      description: "Net cache-read savings after TTL write cost",
      amount: levers.caching,
      colorClass: "bg-teal-600",
    },
    {
      label: "3. 24h Batch API",
      description: "50% off async share on target model",
      amount: levers.batch,
      colorClass: "bg-sky-600",
    },
    {
      label: "4. Complexity Routing",
      description: "Easy requests routed to economy model",
      amount: levers.routing,
      colorClass: "bg-blue-600",
    },
    {
      label: "5. Meterline Committed (-20%)",
      description: "Flat 20% committed capacity discount on optimized spend",
      amount: levers.meterlineCommitted,
      colorClass: "bg-indigo-600",
    },
  ];

  const totalSelfServe =
    levers.downgrade + levers.caching + levers.batch + levers.routing;

  return (
    <section
      aria-labelledby="lever-chart-heading"
      className="rounded-3xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-xs"
    >
      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3
            id="lever-chart-heading"
            className="text-base font-semibold text-slate-900"
          >
            Savings Waterfall by Lever (Ordered, Zero Double-Counting)
          </h3>
          <p className="text-xs text-slate-600">
            Applied sequentially: Downgrade → Caching → Batch → Routing → Meterline 20%.
          </p>
        </div>
        <div className="text-xs font-mono text-slate-700 tabular-nums">
          {fmtUsd(currentMonthlySpend)} →{" "}
          <span className="font-semibold text-emerald-700">
            {fmtUsd(optimizedMonthlySpend)}
          </span>{" "}
          →{" "}
          <span className="font-semibold text-indigo-700">
            {fmtUsd(withMeterlineMonthlySpend)}
          </span>
        </div>
      </div>

      {/* Stacked overview bar */}
      <div className="mt-4">
        <div
          className="flex h-4 w-full overflow-hidden rounded-full bg-slate-100"
          role="img"
          aria-label={`Monthly spend drops from ${fmtUsd(currentMonthlySpend)} to ${fmtUsd(optimizedMonthlySpend)} self-serve (${fmtUsd(totalSelfServe)} saved), and ${fmtUsd(withMeterlineMonthlySpend)} with Meterline.`}
        >
          <div
            style={{ width: `${(withMeterlineMonthlySpend / maxVal) * 100}%` }}
            className="bg-slate-800 transition-all"
            title={`Remaining spend with Meterline: ${fmtUsd(withMeterlineMonthlySpend)}/mo`}
          />
          {items
            .slice()
            .reverse()
            .map((item) => (
              <div
                key={item.label}
                style={{ width: `${(item.amount / maxVal) * 100}%` }}
                className={`${item.colorClass} transition-all`}
                title={`${item.label}: -${fmtUsd(item.amount)}/mo`}
              />
            ))}
        </div>
        <div className="mt-1.5 flex justify-between text-[11px] font-mono text-slate-500 tabular-nums">
          <span>Remaining: {fmtUsd(withMeterlineMonthlySpend)}/mo</span>
          <span>Baseline: {fmtUsd(currentMonthlySpend)}/mo</span>
        </div>
      </div>

      {/* Per-lever bars */}
      <div className="mt-5 space-y-3">
        {items.map((item) => {
          const pctOfBaseline = Math.min(
            100,
            Math.round((item.amount / maxVal) * 100)
          );
          return (
            <div key={item.label} className="space-y-1">
              <div className="flex items-baseline justify-between gap-2 text-sm">
                <div>
                  <span className="font-medium text-slate-800">{item.label}</span>
                  <span className="hidden sm:inline text-xs text-slate-500 ml-2">
                    — {item.description}
                  </span>
                </div>
                <span className="font-mono font-semibold text-slate-900 tabular-nums shrink-0">
                  {item.amount > 0 ? `-${fmtUsd(item.amount)}/mo` : "$0/mo"}
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className={`h-full rounded-full ${item.colorClass} transition-all`}
                  style={{ width: `${item.amount > 0 ? Math.max(2, pctOfBaseline) : 0}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
