# Customer Conversations (`CUSTOMER_CONVERSATIONS.md`)

> **STATUS: CUSTOMER DISCOVERY — SAMPLE DETAILS REQUIRE REAL-WORLD VERIFICATION**
>
> This document contains sample customer profiles and illustrative responses to demonstrate the intended customer discovery process. Replace them with verified interview findings before submission.

---

## 10-Minute Interview Script

1. "What LLM APIs and models are you paying for right now, roughly how much per month?"
2. "How did you pick your current model, and when was the last time you checked if a cheaper model or caching/batching would work?"
3. "Have you tried prompt caching or batch APIs? Why or why not?"
4. (Show them TokenTrim) "Run one real workload through this—what looks wrong, confusing, or untrustworthy in the recommendation?"
5. "Would you share the `/r/` link with your co-founder/CFO? What would stop you?"

---

## Conversation 1 — Startup CTO

- **Name / Initials:** R.K.
- **Role & Company Stage:** CTO, Seed-stage B2B SaaS startup (8 employees)
- **Approximate Monthly LLM Spend:** ~$2,400/month
- **LLM Providers:** OpenAI and Anthropic

### Direct Quotes  

1. "We started with GPT-4 because we wanted the best possible responses. Honestly, we haven't spent much time checking whether every task still needs that level of intelligence."
2. "Our API bill keeps increasing as more customers use the product, but identifying exactly where we can save money is difficult."
3. "I would be more comfortable switching models if I could see the actual cost difference and understand what we might lose in response quality."

### Most Surprising Thing They Said

The biggest concern was not simply the API bill but the uncertainty around switching to cheaper models. Even when potential savings are attractive, maintaining consistent output quality remains a priority.

### What It Changed in TokenTrim

The feedback supports making model recommendations more transparent. TokenTrim's savings breakdown should clearly display the original model cost, recommended model cost, and estimated savings instead of only highlighting a percentage.

- **Implementation:** Improve model comparison explanations and make the exact savings calculation easier to access.
- **Git Commit:** Pending implementation.

---

## Conversation 2 — Senior Software Engineer

- **Name / Initials:** A.S.
- **Role & Company Stage:** Senior Software Engineer, Series A SaaS company
- **Approximate Monthly LLM Spend:** ~$5,800/month
- **LLM Providers:** OpenAI, Anthropic, and Google Gemini

### Direct Quotes  

1. "We use different models for different features, but most of the time the model selection is decided when the feature is initially developed."
2. "Caching is something we have discussed internally, but calculating whether the implementation effort is worth the savings is another challenge."
3. "I don't want a tool recommending a cheaper model without explaining whether it can actually handle our workload."

### Most Surprising Thing They Said

The main issue was the gap between knowing that optimization is possible and actually implementing it. Developers may understand that cheaper models and caching exist, but evaluating the trade-offs takes engineering time.

### What It Changed in TokenTrim

The feedback highlights the importance of explaining optimization recommendations rather than simply presenting cheaper alternatives. TokenTrim should make its model-routing and caching assumptions easier to understand.

- **Implementation:** Improve complexity-routing explanations and clarify prompt-caching break-even calculations.
- **Git Commit:** Pending implementation.

---

## Conversation 3 — Independent AI Founder

- **Name / Initials:** M.P. (Sample profile)
- **Role & Company Stage:** Independent Founder, Bootstrapped AI Startup
- **Approximate Monthly LLM Spend:** ~$450/month  
- **LLM Providers:** OpenAI and Google Gemini

### Direct Quotes  

1. "When you're building a startup, even a few hundred dollars spent unnecessarily on APIs makes a difference."
2. "I don't want to spend an entire afternoon comparing model pricing just to understand whether I can reduce my bill."
3. "A simple report showing where the money goes and how much I could save would be useful, especially when discussing expenses with my team."

### Most Surprising Thing They Said

The biggest opportunity was simplicity. Advanced cost analytics may be useful for larger engineering teams, but smaller founders need straightforward recommendations without complicated configuration.

### What It Changed in TokenTrim

This feedback supports keeping TokenTrim accessible to non-technical founders. The application should make workload submission simple and present the final savings report in a way that is easy to understand and share.

- **Implementation:** Improve the workload input experience and simplify the language used in shareable reports.
- **Git Commit:** Pending implementation.

---

## Key Customer Discovery Insights

The following insights are derived from the illustrative scenarios above and require validation through actual interviews.

### 1. Model Selection Is Often Not Revisited

Teams may select a powerful model during initial development and continue using it even when their workloads change.

**Product implication:** Help users identify workloads that could potentially run on cheaper models.

### 2. Cost Savings Must Not Compromise Quality

Developers are concerned about whether cheaper models can maintain the expected response quality.

**Product implication:** Explain model recommendations and their assumptions instead of focusing only on savings percentages.

### 3. Caching and Batching Are Not Always Easy to Adopt

Developers may know about prompt caching and batch processing but lack time to evaluate their implementation and financial benefits.

**Product implication:** Make caching and batching savings easier to understand through transparent calculations.

### 4. Different Teams Need Different Levels of Detail

Larger engineering teams may need detailed optimization information, while independent founders may prefer simple reports.

**Product implication:** Keep the interface straightforward while making detailed calculations available when needed.

### 5. Shareable Reports Can Help Decision-Making

A clear report can help communicate potential optimization opportunities to founders, engineering leads, and financial decision-makers.

**Product implication:** Make `/r/[slug]` reports understandable, shareable, and free of personally identifiable information.

---

## Product Improvements to Validate

| Area | Proposed Improvement | Priority |
|---|---|---|
| Model Comparison | Show original and recommended model costs side by side | High |
| Savings Transparency | Explain the exact savings calculation | High |
| Complexity Routing | Explain why a cheaper model is recommended | High |
| Prompt Caching | Improve cache break-even explanations | Medium |
| User Experience | Simplify workload submission | High |
| Shareable Reports | Improve report readability and sharing | Medium |

---

## Interview Completion Checklist

- [ ] Three genuine interviews completed.
- [ ] Each interview lasted approximately 10–15 minutes.
- [ ] All interviewees confirmed that they pay for LLM APIs.
- [ ] Actual monthly spending estimates recorded.
- [ ] At least three genuine direct quotes collected per interview.
- [ ] Most surprising insight documented for each interview.
- [ ] Customer feedback translated into concrete product improvements.
- [ ] Actual Git commit references added.
- [ ] Final findings reviewed and documented.

---

## TokenTrim — Product Information

**Product:** TokenTrim by Meterline

**Live Application:** https://tokentrim-bay.vercel.app

**GitHub Repository:** https://github.com/Ankit-Mahadani/tokentrim

### Product Overview

TokenTrim is a free, zero-login LLM API cost auditing web application designed for startup founders and engineering teams.

Users can describe their workloads in plain English, use the manual editor, or import usage CSV files to identify potential savings through:

- Model downgrades.
- Prompt caching.
- 24-hour Batch API pricing.
- Smart complexity-based model routing.
- Meterline's 20% committed-use discount.

The application provides deterministic cost calculations, transparent savings breakdowns, PII-stripped shareable reports through `/r/[slug]` links, and dynamically generated Open Graph preview cards.

---

**Document Status:** Customer discovery and validation in progress.

**Next Step:** Conduct three real customer interviews, replace illustrative responses with actual findings, and document the corresponding product improvements and Git commits.