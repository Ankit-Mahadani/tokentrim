# Unit Economics (TokenTrim -> Meterline)

## Value of a Converted Customer to Meterline
Meterline sells committed-use LLM API capacity at a **20% discount off provider list prices** and runs a smart routing gateway.

**Assumptions (Seed–Series B target segment):**
- Average qualified lead current spend (pre-optimization): **$8,000/month**
- Average post-self-serve-optimization spend routed through Meterline: **$4,500/month** list equivalent
- Customer pays Meterline after flat 20% discount: **$3,600/month** (`$43,200/year` ACV)
- Meterline's wholesale committed-use / volume margin + routing spread: **18% gross margin** on Meterline revenue (purchased wholesale at ~34% off list via pooled enterprise commitments, sold at 20% off list + routing arbitrage)
- Monthly gross profit per customer: `$3,600 * 0.18 = $648/month`
- Expected logo retention / lifetime: **18 months** (conservative for switching-cost API infrastructure)
- **Customer LTV (gross profit):** `$648 * 18 = $11,664` per converted customer

## Customer Acquisition Cost (CAC) by GTM Channel
Even with "$0 paid ad spend," founder/engineering time has real cost (valued at **$75/hour** blended):
1. **Show HN + X Teardown Thread:** ~12 hours content + engagement = `$900` -> yields ~45 reports, 2 paying customers -> **CAC = ~$450**
2. **Direct Founder/CTO Outreach (25 teams):** ~8 hours = `$600` -> yields ~18 reports, 1.5 paying customers -> **CAC = ~$400**
3. **Embeddable Widget + Newsletter Partnerships:** ~10 hours outreach/polish = `$750` -> yields ~25 reports/mo compounding -> **CAC = ~$300** (improves over time)
4. **Viral `/r/[slug]` Share Loop (Slack/CTO forwarding):** Marginal cost ≈ `$0` + `$0.002` infra/email per report -> **Blended CAC across channels: ~$380–$450**
- **LTV : CAC ratio:** `$11,664 / $420 ≈ 27.8x` (payback period < **1 month** of gross margin!)

## Funnel Conversion Rates Required for Profitability
Let's trace 100 visitors completing an audit report:
- **100** completed reports
- **22%** save report via email = **22 emails** (of which ~35% = **7–8 leads** have >$1,000/mo savings)
- **35%** of high-savings leads book a Meterline call = **2.6 calls booked** (2.6% of total reports)
- **30%** of calls convert to paying Meterline customers = **0.78 customers per 100 reports** (~1 customer per 128 reports)

**Break-even threshold:** At `$420` effective CAC per 128 reports (`~$3.28` effective cost per report including infra + content time), even a **0.5% report-to-customer conversion** generates `$11,664 LTV` vs `$656` total acquisition cost—profitability holds with >15x margin of safety.

## What Must Be True to Drive $1M ARR in 18 Months
- Target **$1,000,000 ARR** = **$83,333 MRR** = **~24 active customers** at `$3,600/mo` ACV (or **~30 customers** if blended ACV drops to `$2,800/mo` due to smaller startups).
- Accounting for ~15% annual churn, Meterline needs **~35 cumulative closed customers** over 18 months (~2 new customers/month).
- At **0.8% report-to-customer conversion**, driving 35 customers requires **~4,400 completed reports** over 18 months (~245 completed audits/month, or ~8/day).
- **Key conditions required:** (1) High-savings leads (> $1k/mo) must consistently exceed 25% of saved emails, (2) Meterline's gateway migration must take <1 day (OpenAI-compatible base URL drop-in) so call-to-close stays >= 25%, and (3) shared `/r/[slug]` reports + embeddable widgets must generate a >= 0.25 viral k-factor to keep traffic compounding without paid ads.
