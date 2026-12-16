# Go-To-Market Plan (TokenTrim by Meterline)

## The Exact Target User
**Head of Engineering or CTO at a Seed-to-Series-B B2B SaaS startup (10–80 employees)** spending **$3,000–$35,000/month** on OpenAI or Anthropic APIs. They have 2–6 AI features in production (a customer-facing copilot plus internal classification, extraction, or summarization jobs) and no dedicated FinOps or ML Infra team.

## The Moment They Need This Tool
Their monthly cloud/API finance review just landed—OpenAI or Anthropic crossed **$5,000+/month** and grew 30% month-over-month while product revenue grew 8%. The CEO or CFO Slack-messages: *"Why is our AI bill up 40% this month?"* They search Google/Perplexity/HN for: `"how to reduce OpenAI API bill"`, `"GPT prompt caching calculator"`, or `"when to switch from Opus to Haiku/Sonnet"`.

## Where They Spend Time Online
1. **Hacker News** (comment threads on LLM pricing drops, "Ask HN: how are you cutting AI infra spend?").
2. **X / Twitter** (following `@simonw`, `@swyx`, `@alexalbert__`, `@ggerganov`, and AI infra founders).
3. **Newsletters:** *Latent Space*, *TLDR AI*, *Ben's Bites*, *The Pragmatic Engineer*.
4. **Communities & Discords:** *Latent Space Discord*, *AI Engineer / MLOps Community Slack*, *YC Bookface / Startup School*, *Cursor/Vercel/LangChain Discords*.

## Getting the First 100 Users in 30 Days ($0 Paid Budget)
- **Days 1–7 (Direct warm outreach + build-in-public):** Message 25 Seed/Series A founders and eng leads directly with a 2-line pitch: *"Built a 30-sec calculator that tells you if prompt caching or a cheaper model actually saves money on your exact token shape—mind running your numbers and telling me where it's wrong?"* (Target: 15–20 users).
- **Days 8–14 (Show HN + X breakdown thread):** Publish an anonymized teardown of a real $12,000/mo SaaS stack showing why 60% of their bill was a nightly extraction job on a flagship model, linking directly to TokenTrim's pre-filled preset and `/r/` share card. (Target: 35–45 users).
- **Days 15–21 (Blog Embed Widget distribution):** Offer our `/embed` `<script>` calculator widget to 10 technical AI newsletters/Substack authors writing about LLM optimization so readers can calculate savings inline inside their posts. (Target: 20 users).
- **Days 22–30 (OSS CLI / Repo README wedge):** Publish a lightweight open-source companion script that converts an OpenAI/Anthropic usage CSV into a TokenTrim URL and post it in LangChain/Vercel/MLOps Slack channels. (Target: 20–30 users).

## One Distribution Channel Only Meterline Can Use
**The Meterline Quarterly "State of LLM Over-Provisioning" Benchmark Report.** Because Meterline operates a routing gateway and collects anonymized workload shapes across hundreds of TokenTrim audits (model mix, input/output ratios, prefix cacheability), only Meterline can publish real empirical data like *"71% of SaaS teams use flagship models for classification jobs where small models score within 1%."* Every founder benchmarks themselves against that chart—and every chart embeds a TokenTrim CTA.

## What Good Week-1 Numbers Look Like
- **120+ unique visitors** from HN/X/warm outreach
- **65%+ calculator completion rate** (visitors who view a results breakdown)
- **18–25 saved email reports** (~25% of completers), with **4–6 high-savings leads (>$1,000/mo savings)** booking a Meterline routing review.
