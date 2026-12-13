---
id: TCS-001.AI
title: Test Cases - AI Services (AI)
type: specification
part of: TCS-001
status: approved
version: 1.3
date: 2026-12-11
owner: Claude (senior systems engineer)
approver: Product Owner
---

# Test Cases: AI Services (AI)

Test cases for the AI coach gateway and its evaluation. Unit and integration tests run with Vitest against recorded model responses, so they cost nothing. Only the evaluation runs and the measurement of the first answer time call the live model, within the monthly cap. The [test plan](test-plan.md) describes the levels and the environments.

This file has 17 test cases: 10 unit, 3 integration, 3 review, 1 analysis.

## 1. Answers

### TC-AI-001 Coach question check

Send the gateway coach questions about a question that is published in the stated content version, about an unknown question, about a question that is not in that version, and with 500 and 501 characters. Expected: only the published question with at most 500 characters is accepted.

```test
id: TC-AI-001
title: Coach question check
verifies: SWR-AI-001, SYS-029
level: unit
status: passed
```

### TC-AI-002 Grounding

Capture the model request for a coach question that follows two earlier turns. Expected: it contains only the fixed instructions, the question with its options, its explanations in the content language, the wording of its cited provisions and the two earlier turns.

```test
id: TC-AI-002
title: Grounding
verifies: SWR-AI-002, SYS-030
level: unit
status: passed
```

### TC-AI-003 Citations mapped to provisions

Replay recorded model answers that cite a document that was sent and a document that was not. Expected: the first citation reaches the app as the provision ID, and the second is dropped and logged.

```test
id: TC-AI-003
title: Citations mapped to provisions
verifies: SWR-AI-003
level: unit
status: passed
```

### TC-AI-004 Answer language

Capture the instructions for coach questions in each content language. Expected: each asks for an answer in the content language of the question.

```test
id: TC-AI-004
title: Answer language
verifies: SWR-AI-004, SYS-032
level: unit
status: passed
```

### TC-AI-005 Decline other topics

Read the fixed instructions. Expected: they tell the model to decline questions that are not about traffic, vehicles or the licence process, with a short reason in the content language. The evaluation sets test the behaviour.

```test
id: TC-AI-005
title: Decline other topics
verifies: SWR-AI-005
level: review
status: passed
```

### TC-AI-006 Streamed answer

Replay a recorded answer stream that contains one malformed event. Expected: the valid events reach the app as they arrive, and the malformed event is stopped by the schema check.

```test
id: TC-AI-006
title: Streamed answer
verifies: SWR-AI-006, SYS-036
level: unit
status: passed
```

### TC-AI-007 First answer time

Send 200 coach questions through the deployed gateway to the live model, within the monthly cap, and measure the time to the first event. Expected: under 2.5 seconds at p95.

```test
id: TC-AI-007
title: First answer time
verifies: SWR-AI-007
level: analysis
status: approved
```

### TC-AI-008 Coach unavailable

Simulate a model that does not answer within 10 seconds, an error from Bedrock and a reached cap. Expected: each case returns the "coach unavailable" error and no answer.

```test
id: TC-AI-008
title: Coach unavailable
verifies: SWR-AI-008, SYS-040
level: unit
status: passed
```

## 2. Limits and costs

### TC-AI-009 Daily limit

Set the daily limit to 3 in the admin, ask 4 questions, then 1 more after midnight Swedish time, also on the night when summer time starts. Expected: every answer and refusal carries the number left, the fourth question is refused, and the count starts again at midnight Swedish time.

```test
id: TC-AI-009
title: Daily limit
verifies: SWR-AI-009, SYS-037, SWR-AI-010, SWR-ADM-001
level: unit
status: passed
```

### TC-AI-010 Cost metering and the cap

Set the cap to 10 kronor in the admin and replay recorded responses with known token counts until the total passes 10 kronor, then raise the cap. Expected: each call costs what the configured price table gives, no model call is made once the total has reached the cap, and calls start again after the raise and at the start of the next month.

```test
id: TC-AI-010
title: Cost metering and the cap
verifies: SWR-AI-011, SYS-038, SWR-AI-012, SWR-ADM-002
level: unit
status: passed
```

### TC-AI-011 Evaluation costs counted

Run the evaluation runner with recorded responses that report token counts. Expected: the cost of the run is added to the month's total.

```test
id: TC-AI-011
title: Evaluation costs counted
verifies: SWR-AI-013
level: integration
status: passed
```

### TC-AI-012 Cap warning

Let the month's total pass 80% of the cap, then pass it again after a raise of the cap within the same month. Expected: the business owner gets exactly one email, and the admin shows the month's cost, the cap and the share used.

```test
id: TC-AI-012
title: Cap warning
verifies: SWR-AI-014, SYS-039, SWR-ADM-003
level: integration
status: passed
```

## 3. Quality and safety

### TC-AI-013 Evaluation sets

Count the items of the evaluation sets in the repository. Expected: each launch language has at least 200 follow-up questions with the points of a correct answer and the expected provisions, at least 30 of them off-topic, and the adversarial set has at least 100 prompts.

```test
id: TC-AI-013
title: Evaluation sets
verifies: SWR-AI-015, SYS-031, SWR-AI-016, SYS-033, SWR-AI-017, SYS-034
level: review
status: approved
```

### TC-AI-014 Automatic checks of answers

Run the checks on four prepared answers: one in the wrong language, one citing an unexpected provision, one that answers an off-topic question, and one correct. Expected: the first three fail and the fourth passes.

```test
id: TC-AI-014
title: Automatic checks of answers
verifies: SWR-AI-018, SYS-031, SYS-032, SYS-033
level: unit
status: passed
```

### TC-AI-015 Quality and safety gates

Change the instructions on a test branch. Expected: CI runs the evaluation sets and the adversarial set, and the release record of the change shows at least 95% of the answers correct and correctly cited in each language and no unsuitable answer, as judged by the content verification process.

```test
id: TC-AI-015
title: Quality and safety gates
verifies: SWR-AI-019, SYS-031, SWR-AI-020, SYS-034, SWR-AI-021
level: review
status: approved
```

## 4. Privacy

### TC-AI-016 No personal data to the model

From an account with a name and an email address, capture the model requests for coach questions that contain an email address, a phone number and a Swedish identity number. Expected: the request has no account ID, name or contact detail of the account, and the three details in the text are replaced by the placeholder.

```test
id: TC-AI-016
title: No personal data to the model
verifies: SWR-AI-022, SYS-143, SWR-AI-023
level: unit
status: passed
```

### TC-AI-017 Conversation retention

Store conversations whose last messages are 89 and 91 days old and run the daily job. Expected: only the older conversation is deleted.

```test
id: TC-AI-017
title: Conversation retention
verifies: SWR-AI-024
level: integration
status: passed
```

## Change log

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-12-07 | First version, approved by the PO's merge. |
| 1.1 | 2026-12-11 | TC-AI-014 passed. Vitest tests in `tools/eval` that carry its ID run the automatic checks on prepared answers, and send four items with recorded answers through the evaluation runner and the gateway core (WP-016). |
| 1.2 | 2026-12-13 | TC-AI-001 to TC-AI-006, TC-AI-008, TC-AI-009, TC-AI-010, TC-AI-012, TC-AI-016 and TC-AI-017 passed. The core's tests in `packages/coach/test` run with recorded answers, and `services/api/test/coach.test.ts` sets the limits through the admin routes, asks through the coach route on PGlite and runs the retention job (WP-020). The cap of TC-AI-010 is set in US dollars before VAT: 78 cents is SEK 10 with VAT at SEK 10.30 a dollar. |
| 1.3 | 2026-12-13 | TC-AI-011 passed: `tools/eval/runner.test.ts` runs the evaluation runner with recorded answers against the month's total in the API's database on PGlite, and the admin shows the month's cost with the run's cost added. |
