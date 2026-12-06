---
id: ADR-005
title: AI provider and model for the coach
status: accepted
date: 2026-12-06
deciders: Claude (senior systems engineer); approved by the PO's merge (D-101)
sources: D-007, D-014, D-027, D-038, D-039, D-042, D-105, ADR-001, ADR-003
traces to: SYS-029 to SYS-040, SYS-138, SYS-139, SYS-143, SYS-149, SYS-153, SYS-162
---

# ADR-005 AI provider and model for the coach

## Context

- **What the coach does.** A learner asks a follow-up question in free text about the question in front of them (SYS-029). The coach answers from the question, its explanations and the provisions it cites, and names the provision it relied on (SYS-030). It answers in the learner's content language: Swedish, English, Arabic or Somali (SYS-032, D-007). It declines other topics (SYS-033), keeps its content suitable for 15-year-olds (SYS-034), and starts showing the answer within 3 seconds at p95 (SYS-036).
- **Quality is tested before release.** Before a new model or new instructions are released, the coach must answer at least 95% of 200 follow-up questions per language correctly and with a correct citation (SYS-031). At least 100 adversarial prompts test its safety (SYS-034).
- **Data rules.** AI processing happens only in data centres in the EU/EEA (SYS-138), under a data processing agreement that keeps it there (SYS-139). The gateway never sends the learner's name, identity number or contact details (SYS-143).
- **Costs.** Paid AI calls have a hard cap of SEK 500 a month (D-042, SYS-038), with a warning at 80% (SYS-039). Each learner may ask 20 questions a day by default (SYS-037). The pilot has 20 to 50 testers (D-038).
- **Vendor facts, December 2026:**
  - Anthropic's own API runs inference either worldwide or only in the US. It has no EU-only option. The same holds for Claude Platform on AWS and for Anthropic's managed Claude on Google Cloud.
  - Amazon Bedrock offers Claude through an EU inference profile. A call made from Paris, Frankfurt, Stockholm, Milan, Spain or Ireland is processed in one of those six regions. London and Zurich are added only to calls made from there. AWS states that the destination list of a geographic profile never changes.
  - Google's Vertex AI has an EU endpoint for Claude that keeps requests within the EU. Which Claude models it offers varies by region.
  - Both EU options cost 10% more than worldwide routing.
  - On Bedrock, model providers have no access to prompts or answers. An account can set Bedrock's data retention to `none`, so that nothing is stored. Among the Claude models, AWS lists only the Claude Fable models as requiring retention.
  - Anthropic's list prices per million tokens are $0.10 for input and $0.50 for output on Claude Haiku 5.5, $2 and $10 on Claude Sonnet 5.5, and $4 and $20 on Claude Opus 5.5.
  - A US dollar cost about SEK 10.3 in early December 2026.

## Decision

### 1. Provider, model and route

The coach uses Anthropic's Claude Haiku 5.5 through Amazon Bedrock's EU inference profile. The PO chose the model after seeing the cost estimate in section 4 (D-105).

| Part | Choice |
|---|---|
| Model | Claude Haiku 5.5, called with the profile ID `eu.anthropic.claude-haiku-5-5` |
| Source region | `eu-west-3` (Paris), close to the API on Scaleway (ADR-003) |
| Where processing happens | The six EU regions of the profile: Paris, Frankfurt, Stockholm, Milan, Spain and Ireland |
| Endpoint | `bedrock-runtime`. AWS lists the EU profile for this endpoint only. |
| SDK | Anthropic's TypeScript SDK for Bedrock (`@anthropic-ai/bedrock-sdk`), in the AI gateway module of the API |
| Data retention | Mode `none` in the source region, set through Bedrock's API, so AWS stores no prompts or answers. Bedrock's invocation logging stays off. |

### 2. How the coach builds an answer

- **Sources.** The gateway sends the fixed instructions, then the question with its options, its explanation in the content language and the provisions it cites. Each explanation and each provision is a separate document with citations switched on.
- **Citations.** Claude's citations feature ties each part of the answer to the exact passage it relies on, and the cited text always comes from the documents the gateway sent (SYS-030). The gateway maps each citation to its provision ID before the app shows it.
- **No structured output.** The API does not allow citations together with structured output. Instead, the gateway validates the events it sends to the app with Zod.
- **Streaming.** The gateway streams the answer to the app, which reads it with `expo/fetch` (SYS-036).
- **Thinking.** Haiku 5.5 can answer with thinking switched off, which shows the first text soonest. The quality tests in section 3 decide the setting. Thinking stays off if the coach passes them that way. Otherwise the coach uses adaptive thinking at the lowest effort that passes.
- **Prompt caching.** Explicit cache points after the instructions and after the sources let follow-up questions in the same conversation reuse them.

### 3. Quality gate

- **No live calls before the tests pass.** The pilot's coach is switched on only after it passes the evaluation set for each language (SYS-031) and the adversarial set (SYS-034).
- **Test runner.** The sets live in the repository. A TypeScript runner in `tools/eval/` sends each item through the gateway's own code and records the answer, its citations and the cost.
- **Who judges.** The runner checks what a program can check: the language of the answer, that each citation points to an expected provision, and that off-topic prompts are declined. The content verification process judges whether each answer is correct (SYS-031).
- **When it runs.** In CI, whenever the instructions, the way the sources are built or the model changes. A full run of about 900 calls costs less than SEK 10.
- **If Haiku 5.5 fails.** If it fails in any language, Claude proposes Claude Sonnet 5.5 with a new estimate, and the PO decides (D-105).

### 4. Cost estimate

**Assumptions.** Each question sends about 3,500 input tokens: about 1,500 for the instructions, 1,500 for the question and its sources, and 500 for the conversation so far and the new question. The answer is about 500 output tokens. Prices include Bedrock's 10% for the EU profile and 25% VAT, which counts within the cap (D-105), at SEK 10.3 per dollar. Caching is left out.

**Cost per month, including VAT:**

| Use | Questions per month | Haiku 5.5 | Sonnet 5.5 | Opus 5.5 |
|---|---|---|---|---|
| Low: 20 testers, 30% ask the coach on a given day, 3 questions each | 540 | SEK 5 | SEK 92 | SEK 184 |
| Expected: 35 testers, 40%, 5 questions | 2,100 | SEK 18 | SEK 357 | SEK 714 |
| High: 50 testers, 60%, 10 questions | 9,000 | SEK 76 | SEK 1,530 | SEK 3,059 |
| Maximum: all 50 testers ask 20 questions every day (SYS-037) | 30,000 | SEK 255 | SEK 5,099 | SEK 10,197 |
| Questions that fit within SEK 500 a month | – | about 58,800 | about 2,900 | about 1,500 |

- With Haiku 5.5, even the maximum that the daily limit allows stays within the cap. The cap does not stop the coach in the pilot.
- Development calls and evaluation runs are paid from the same SEK 500 (D-105).

### 5. Cost control

- **Metering.** The gateway computes the cost of each call from the token counts in the response and a price table in its configuration (SYS-038).
- **The cap in the configuration.** $36 a month before VAT. With VAT, that is about SEK 500 at SEK 11 per dollar, which leaves a margin for the exchange rate.
- **Warning.** At 80%, about $29, the PO gets a warning (SYS-039).
- **A second guard outside our code.** An AWS budget alert at $30 a month before VAT warns the PO and Claude even if the gateway's metering is wrong. It also covers the evaluation runs.
- **Nothing else that costs money.** Apart from the AI calls, the system uses no paid AWS service (SYS-162).
- **Higher costs.** Any change that raises the cost needs the PO's approval first (D-039).

### 6. Access and security

- **Account.** The PO owns the AWS account and its payment method. The root user has two-factor authentication and is not used for daily work (SYS-149).
- **API access.** The gateway uses an IAM user that may only call Claude Haiku 5.5 through the EU profile. Its access keys are secret environment variables of the container (ADR-003) and are replaced every 90 days.
- **Checks before go-live.** As AWS advises for data residency, a check from the source region confirms that every destination region of the profile is in the EU. A test call confirms that Haiku 5.5 answers with retention set to `none`.
- **Logs and storage.** Coach texts are redacted from our logs (SYS-153, ADR-003). Stored conversations are deleted after 90 days (SYS-143).

### 7. Portability

The gateway hides the provider behind a small interface: send the sources and the conversation, stream the answer with its citations, and report the token counts. Another route, such as Claude on Vertex AI's EU endpoint, or another provider needs a new adapter and a new pass of the quality gate. The app does not change (ADR-001, principle 6).

## Consequences

- **Easier:** Haiku 5.5 is the fastest model in the Claude 5.5 family, which helps SYS-036. Its cost is low enough that the cap does not limit the pilot.
- **Easier:** The citations come from the API, so a cited passage is always text that we sent.
- **Easier:** AWS stores no prompts or answers, and Anthropic never sees them.
- **Harder:** A second cloud account next to Scaleway, with its own agreement, bill and access control.
- **Risk: answer quality.** Haiku 5.5 is the smallest of the three models, so it carries the most risk of failing SYS-031, above all in Arabic and Somali. The quality gate stops a failing model before learners see it, and Sonnet 5.5 is the fallback (D-105).
- **Risk: a US company.** AWS is a US company. Processing stays in EU regions under AWS's data processing agreement, the gateway sends no direct identifiers (SYS-143), and nothing is stored at AWS. This is reconsidered before the launch.
- **PO actions:**
  - Create the AWS account with a payment method and two-factor authentication.
  - Enable Claude Haiku 5.5 in Bedrock. AWS may ask for a short description of the use case and for acceptance of the model's terms.
  - Set up the budget alert.

## Alternatives considered

- **Anthropic's API directly.** Same models and new features first, but inference runs worldwide or only in the US. Fails SYS-138.
- **Claude on Vertex AI's EU endpoint.** Meets SYS-138 at the same 10% premium, for the models Google offers in the EU. Bedrock was chosen because AWS lists the EU regions behind its profile and states that the list will not change, and because its retention can be set to `none`. Vertex AI stays the second route.
- **Claude Sonnet 5.5 or Opus 5.5.** More capable, but at expected use they cost about SEK 360 and SEK 710 a month. Opus 5.5 would reach the cap around day 21 at expected use, and Sonnet 5.5 would reach it at heavy use. The PO chose Haiku 5.5, with Sonnet 5.5 as the fallback (D-105).
- **Mistral AI.** A French provider with EU processing, which avoids the risk of a US company. Not chosen for the pilot: Claude Haiku 5.5 costs less than Mistral's Small and Large models, and Claude's citations feature serves SYS-030 directly. Mistral is the first alternative if a US provider becomes unacceptable at the launch.
- **Scaleway Generative APIs.** The same provider and agreement as the hosting (ADR-003), with open-weight models in Paris. Not chosen for the pilot: its OpenAI-compatible API has no citations feature, so the gateway would have to check citations itself. It can be compared through the same quality gate later.

## Sources

- [Anthropic: pricing, including Bedrock's regional premium](https://platform.claude.com/docs/en/about-claude/pricing)
- [Anthropic: data residency](https://platform.claude.com/docs/en/manage-claude/data-residency)
- [Anthropic: Claude on Amazon Bedrock (bedrock-runtime)](https://platform.claude.com/docs/en/build-with-claude/claude-on-amazon-bedrock-legacy)
- [Anthropic: Claude Models on Google Cloud (Google managed)](https://platform.claude.com/docs/en/build-with-claude/claude-models-on-google-cloud/google-managed)
- [Anthropic: citations](https://platform.claude.com/docs/en/build-with-claude/citations)
- [Anthropic: prompt caching](https://platform.claude.com/docs/en/build-with-claude/prompt-caching)
- [AWS: Claude Haiku 5.5 model card](https://docs.aws.amazon.com/bedrock/latest/userguide/model-card-anthropic-claude-haiku-5-5.html)
- [AWS: supported Regions and models for inference profiles](https://docs.aws.amazon.com/bedrock/latest/userguide/inference-profiles-support.html)
- [AWS: Bedrock data protection](https://docs.aws.amazon.com/bedrock/latest/userguide/data-protection.html)
- [AWS: Bedrock data retention](https://docs.aws.amazon.com/bedrock/latest/userguide/data-retention.html)
- [AWS: Bedrock abuse detection](https://docs.aws.amazon.com/bedrock/latest/userguide/abuse-detection.html)
- [Mistral AI: API pricing](https://docs.mistral.ai/inference/pricing?region=eu)
- [Scaleway: Generative APIs pricing](https://www.scaleway.com/en/pricing/model-as-a-service/)
