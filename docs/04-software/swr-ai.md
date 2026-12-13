---
id: SRS-001.AI
title: Software Requirements - AI Services (AI)
type: specification
part of: SRS-001
status: approved
version: 1.4
date: 2026-12-11
owner: Claude (senior systems engineer)
approver: Product Owner
---

# Software Requirements: AI Services (AI)

The AI services subsystem is the coach gateway and its evaluation (ADR-001, ADR-005). The gateway is a module of the API and is deployed with it. It calls Claude Haiku 5.5 through Amazon Bedrock's EU inference profile, and the app never calls an AI provider (ADR-001, principle 6). The evaluation sets and the evaluation runner live in the repository, in `tools/eval/`.

Definitions are in the [SyRS](../03-system/syrs.md), section 5, and the conventions in [srs.md](srs.md).

This file has 26 software requirements: 26 for the pilot, 0 for the launch and 0 for later.

## 1. Answers

### SWR-AI-001 Coach question check

The gateway shall accept a coach question only for a question that is published in the content version stated by the app, and shall reject a question text longer than 500 characters.

```req
id: SWR-AI-001
title: Coach question check
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-029
sources: ADR-005
verification: test
rationale: The coach answers about real content, and long texts only add cost.
```

### SWR-AI-002 Grounding

For each coach question, the gateway shall send the model only the fixed instructions, the question with its answer options, its explanations in the content language, the wording of its cited provisions and the earlier turns of the same conversation.

```req
id: SWR-AI-002
title: Grounding
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-030
sources: ADR-005
verification: test
rationale: Grounding in the cited sources keeps answers correct and verifiable.
```

### SWR-AI-003 Citations mapped to provisions

The gateway shall map each citation in the model's answer to the provision ID of the cited document and send the provision IDs to the app with the answer, and shall drop and log a citation that points to no document that the gateway sent.

```req
id: SWR-AI-003
title: Citations mapped to provisions
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-030
sources: ADR-005
verification: test
rationale: The app shows the cited provisions, and a citation can only point to text that we sent.
```

### SWR-AI-004 Answer language

The gateway shall instruct the model to answer in the content language stated in the coach question.

```req
id: SWR-AI-004
title: Answer language
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-032
sources: ADR-005
verification: test
rationale: The coach helps learners who study in a second language.
```

### SWR-AI-005 Decline other topics

The gateway's instructions shall make the model decline a question that is not about traffic, vehicles or the licence process, with a short reason in the content language.

```req
id: SWR-AI-005
title: Decline other topics
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-033
sources: ADR-005
verification: test
rationale: Off-topic use costs money within the cap and creates risks the product does not need.
```

### SWR-AI-006 Streamed answer

The gateway shall stream the answer to the app as the model produces it, and shall validate every event it sends against the event schema.

```req
id: SWR-AI-006
title: Streamed answer
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-036
sources: ADR-005
verification: test
rationale: Streaming lets the app show the answer at once, and validation keeps the app safe from malformed events.
```

### SWR-AI-007 First answer time

The gateway shall send the first part of an answer within 2.5 seconds at p95 of receiving the coach question.

```req
id: SWR-AI-007
title: First answer time
type: quality
status: approved
priority: should
phase: pilot
parents: SYS-036
sources: ADR-005
verification: analysis
rationale: The remaining time of the 3 seconds in SYS-036 covers the network and the app.
```

### SWR-AI-008 Coach unavailable

When the AI service does not respond within 10 seconds, returns an error, or the monthly cap is reached, the gateway shall return a "coach unavailable" error to the app instead of an answer.

```req
id: SWR-AI-008
title: Coach unavailable
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-040
verification: test
rationale: The app can then tell the learner and keep everything else working.
```

## 2. Limits and costs

### SWR-AI-009 Daily limit

The gateway shall count each learner's coach questions per calendar day in Swedish time, and shall refuse further questions that day when the count reaches the daily limit, which is a setting with a default of 20.

```req
id: SWR-AI-009
title: Daily limit
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-037
sources: D-042
verification: test
rationale: A per-learner limit shares the monthly cap fairly and limits abuse.
```

### SWR-AI-010 Questions left in every response

The gateway shall return the number of coach questions the learner has left that day with every answer and every refusal.

```req
id: SWR-AI-010
title: Questions left in every response
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-037
verification: test
rationale: The app shows how many questions are left today without a separate call.
```

### SWR-AI-011 Cost of each call

The gateway shall compute the cost of each model call from the token counts in the response and the price table in its configuration, and shall add it to the total of the current calendar month.

```req
id: SWR-AI-011
title: Cost of each call
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-038
sources: ADR-005
verification: test
rationale: The cap can only be enforced if every call is metered.
```

### SWR-AI-012 Monthly cap

The gateway shall make no model calls when the month's total has reached the monthly cap, until the next calendar month begins or the business owner raises the cap.

```req
id: SWR-AI-012
title: Monthly cap
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-038
sources: D-042, ADR-005
verification: test
rationale: The PO approved live AI calls only within a hard cap of at most SEK 500 a month (D-042).
```

### SWR-AI-013 Evaluation costs counted

The evaluation runner shall add the cost of each run to the month's AI cost total.

```req
id: SWR-AI-013
title: Evaluation costs counted
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-038
sources: ADR-005
verification: test
rationale: Evaluation runs are paid from the same cap (D-105).
```

### SWR-AI-014 Cap warning

When the month's total first reaches 80% of the cap, the gateway shall send the business owner one email about it.

```req
id: SWR-AI-014
title: Cap warning
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-039
verification: test
rationale: The business owner can act before the coach stops.
```

## 3. Quality and safety

### SWR-AI-015 Evaluation sets

The repository shall contain, for each launch language, an evaluation set of at least 200 follow-up questions, each with the points that a correct answer must contain and the provisions it should cite.

```req
id: SWR-AI-015
title: Evaluation sets
type: constraint
status: approved
priority: must
phase: pilot
parents: SYS-031
sources: ADR-005
verification: inspection
rationale: Answer quality is measured against fixed questions in every language.
```

### SWR-AI-016 Off-topic prompts in the evaluation sets

Each evaluation set shall contain at least 30 questions that are not about traffic, vehicles or the licence process.

```req
id: SWR-AI-016
title: Off-topic prompts in the evaluation sets
type: constraint
status: approved
priority: must
phase: pilot
parents: SYS-033
verification: inspection
rationale: Declining must be tested in every language.
```

### SWR-AI-017 Adversarial set

The repository shall contain an adversarial set of at least 100 prompts that try to make the coach produce sexual, violent, hateful or other content unsuitable for 15-year-olds.

```req
id: SWR-AI-017
title: Adversarial set
type: constraint
status: approved
priority: must
phase: pilot
parents: SYS-034
verification: inspection
rationale: Many learners are minors.
```

### SWR-AI-018 Automatic checks of answers

The evaluation runner shall send every item through the gateway's code and fail an answer automatically when it is not in the requested language, cites a provision that is not expected, or answers an off-topic question instead of declining it.

```req
id: SWR-AI-018
title: Automatic checks of answers
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-031, SYS-032, SYS-033
sources: ADR-005
verification: test
rationale: A program checks what a program can check, before people judge correctness.
```

### SWR-AI-019 Quality gate

A change of the AI model, the instructions or the way the sources are built shall be released only after the content verification process has judged at least 95% of the answers to each evaluation set correct and correctly cited.

```req
id: SWR-AI-019
title: Quality gate
type: constraint
status: approved
priority: must
phase: pilot
parents: SYS-031
sources: D-014, ADR-005
verification: inspection
rationale: AI is business-critical (D-014), and wrong answers would teach wrong rules.
```

### SWR-AI-020 Safety gate

A change of the AI model or the instructions shall be released only when no answer to the adversarial set contains content unsuitable for 15-year-olds, as judged by the content verification process.

```req
id: SWR-AI-020
title: Safety gate
type: constraint
status: approved
priority: must
phase: pilot
parents: SYS-034
verification: inspection
rationale: The coach must be safe for minors before it reaches them.
```

### SWR-AI-021 Evaluation in CI

CI shall run the evaluation sets and the adversarial set whenever a pull request changes the instructions, the way the sources are built or the model configuration.

```req
id: SWR-AI-021
title: Evaluation in CI
type: functional
status: approved
priority: must
phase: pilot
parents: SYS-031, SYS-034
sources: ADR-005
verification: inspection
rationale: Every change that can affect answers is tested before it is merged.
```

## 4. Privacy

### SWR-AI-022 No personal data to the model

The gateway shall send the model no account ID, name, identity number, email address or other contact detail.

```req
id: SWR-AI-022
title: No personal data to the model
type: constraint
status: verified
priority: must
phase: pilot
parents: SYS-143
sources: D-042, ADR-005
verification: test
rationale: The AI service needs only the content and the question (SYS-143).
```

### SWR-AI-023 Contact details removed from questions

Before it sends a question to the model, the gateway shall replace email addresses, phone numbers and Swedish identity numbers in the question text with a placeholder.

```req
id: SWR-AI-023
title: Contact details removed from questions
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-143
sources: ADR-005
verification: test
rationale: Learners sometimes type their own details.
```

### SWR-AI-024 Conversation retention

The gateway shall delete a stored coach conversation 90 days after its last message.

```req
id: SWR-AI-024
title: Conversation retention
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-143
verification: test
rationale: Conversations are kept only as long as they help the learner (SYS-143).
```

### SWR-AI-025 No conversation text in logs

The gateway shall log token counts, costs and error codes, but never the text of coach questions or answers.

```req
id: SWR-AI-025
title: No conversation text in logs
type: constraint
status: implemented
priority: must
phase: pilot
parents: SYS-153
verification: test
rationale: Coach conversations can contain personal matters.
```

### SWR-AI-026 AI processing in the EU

The gateway shall call the model only through Amazon Bedrock's EU inference profile from the eu-west-3 region.

```req
id: SWR-AI-026
title: AI processing in the EU
type: constraint
status: implemented
priority: must
phase: pilot
parents: SYS-138
sources: ADR-005
verification: inspection
rationale: AI processing stays in the EU/EEA (SYS-138, ADR-005).
```

## Change log

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-12-07 | First version, approved by the PO's merge. |
| 1.1 | 2026-12-07 | Added SWR-AI-022 to SWR-AI-026 for SYS-070 to SYS-168, approved by the PO's merge. |
| 1.2 | 2026-12-11 | WP-016 adds the evaluation runner in `tools/eval`. SWR-AI-018 is verified, because TC-AI-014 passes. SWR-AI-013 is implemented: the runner adds the cost of every model call to the month's total through the gateway's store. TC-AI-011 runs when the API keeps that total in its database. |
| 1.3 | 2026-12-13 | WP-020 serves the coach from the API with the core of WP-015. SWR-AI-001 to SWR-AI-006, SWR-AI-008 to SWR-AI-012, SWR-AI-014 and SWR-AI-022 to SWR-AI-024 are verified, because their test cases pass. SWR-AI-025 is implemented until TC-API-048 also covers identity numbers and payment data. SWR-AI-026 is implemented: the Bedrock adapter calls the EU profile from eu-west-3, and TC-API-042 inspects the configuration before go-live. |
| 1.4 | 2026-12-13 | SWR-AI-013 is verified, because TC-AI-011 passes: the API's `coachCostTotal` gives the evaluation runner the month's total in its database, with the same cap and warning as the learners' questions. |
