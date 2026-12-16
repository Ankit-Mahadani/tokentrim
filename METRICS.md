# Product & Growth Metrics

Because TokenTrim is a lead-generation tool that an engineering team uses **a few times a year** (during budget reviews or major model launches), **Daily Active Users (DAU) is the wrong metric**—optimizing for DAU would encourage noisy gimmicks instead of accurate audits.

## North Star Metric
**Qualified High-Savings Reports Saved per Week (`QSR/week`):**
Defined as weekly saved reports (valid email submitted) where identified potential savings exceed **$1,000/month**.
- *Why:* It directly measures both sides of the business—genuine user value delivered (meaningful savings found) and qualified pipeline created for Meterline's sales team. A spike in `<$50/mo` hobbyist runs doesn't inflate it, and un-emailed bounces don't count.

## 3 Input Metrics That Drive the North Star
1. **Intake-to-Calculation Completion Rate (`% of visitors who run a full cost breakdown`):**
   - Measures whether Plain-English AI intake, 1-click presets, and CSV import remove the "I don't know my token counts" drop-off. Target: **>= 65%**.
2. **Post-Result Email Capture Rate (`% of high-savings reports saved via email`):**
   - Measures trust in the deterministic math and audit trail ("Show exact math"). If engineers suspect hallucinated numbers, they won't enter their work email. Target: **>= 25%** on >$1k/mo reports.
3. **Share-to-New-Audit Conversion (`% of /r/[slug] visitors who click "Audit Your Own Stack"`):**
   - Measures the viral loop when CTOs/engineers share `/r/[slug]` links in Slack, X, or Hacker News. Target: **>= 12%**.

## What I Would Instrument First
1. **Funnel event sequence (privacy-safe, zero PII in analytics):**
   - `preset_clicked` / `intake_submitted` (`method: ai | manual | csv`, `fallback_triggered: boolean`)
   - `intake_review_confirmed` (tracks drop-off at the review gate)
   - `report_calculated` (`recommendation_tier: high_savings | moderate | already_lean`, `line_count`)
   - `report_saved` (`recommendation_tier`, `email_sent: boolean`)
   - `public_report_viewed` -> `public_report_cta_clicked`
2. **AI Reliability & Guardrail telemetry:**
   - Daily spend % toward `$5.00/day` cap, Zod validation failure rate, and timeout fallback rate.

## What Number Would Make Me Change Direction
- **If `intake_review_confirmed` drops below 40%** after `intake_submitted`, the AI review step has too much friction or inaccurate token guesses—I would simplify the extracted preview and tighten few-shot heuristics.
- **If Post-Result Email Capture on `high_savings` reports stays below 10% after 200+ calculations**, engineers either don't trust the savings math or don't perceive enough reason to save a link—I would pivot from static PDF/email capture to an interactive **"Export Terraform / SDK Router Config PR"** lead magnet.
