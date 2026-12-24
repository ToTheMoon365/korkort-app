# @teoriproffs/coach

The core of the AI gateway (WP-015, ADR-005). It turns a learner's coach question into a grounded model request, streams the model's answer to the app as events, and applies the daily limit, the cost of each call and the monthly cap. The API serves the coach with it, and the evaluation runner in `tools/eval/` sends the evaluation sets through the same code (ADR-005, section 3).

The core makes no network calls and keeps no state. It reaches the model and the counts only through two interfaces, which the API implements with the Bedrock client and its database, and the tests with recorded streams and maps in memory. No test calls the live model, so the tests cost nothing (D-039).

## The flow

`askCoach(coach, input)` answers one coach question with an async stream of events:

1. **Check** (SWR-AI-001). The question must be about a practice question that the release named by the app publishes, in a content language of the package, with 1 to 500 characters. Characters are counted as Unicode code points, so an emoji counts once. A question that fails gets `invalid-question`.
2. **Cap** (SWR-AI-012). When the month's cost has reached the cap, the gateway makes no model call and returns `unavailable`.
3. **Daily limit** (SWR-AI-009). The store counts the question for the learner's day in Swedish time. One more than the limit gets `daily-limit`.
4. **Request** (SWR-AI-002). The request holds the fixed instructions, one document for each option's explanation and for each cited provision's wording, the practice question with its options, the earlier turns and the new question. It holds nothing about the learner (SWR-AI-022). Email addresses, phone numbers and Swedish identity numbers in the learner's texts become `[removed]` (SWR-AI-023).
5. **Answer** (SWR-AI-003, SWR-AI-006). The model's text goes to the app as it arrives. A citation of a provision goes as the provision's ID, once per answer. A citation of a document that was not sent is dropped and logged. Every event is checked against the event schema before it is sent.
6. **End** (SWR-AI-010). An answer ends with `end`, and a refusal with `error`. Both carry the number of questions left today.

When the model does not answer within 10 seconds, fails or stops before it finishes, the answer ends with `unavailable`, and the question is not counted (SWR-AI-008). When the model stops for safety reasons, the answer ends with `declined`. The question still counts, and the app drops the text it has shown.

The cost of every call goes into the month's total from its token counts and the price table (SWR-AI-011), also when the app stops reading early. The pilot's prices and cap are `pilotPrices` and `pilotMonthlyCap`: Claude Haiku 5.5 through Bedrock's EU profile, and $36 a month before VAT, which is about SEK 500 with VAT (ADR-005).

## The protocol

`@teoriproffs/coach/protocol` holds what the app and the gateway send each other: `coachQuestionSchema` for the question and `coachEventSchema` for the events. The app reads the events with the same schema. The module imports only Zod and the content schema, so it fits in the learner app.

| Event | Meaning |
|---|---|
| `{ type: 'text', text }` | The next piece of the answer |
| `{ type: 'source', provisionId }` | A provision that the answer cites |
| `{ type: 'end', questionsLeft }` | The answer is complete |
| `{ type: 'error', error, questionsLeft }` | No answer: `invalid-question`, `daily-limit`, `unavailable` or `declined` |

## The interfaces

| Interface | The API passes |
|---|---|
| `CoachModel` | The Bedrock client: `stream(params, signal)` calls `messages.create` with `stream: true` and the signal, and returns the event stream. |
| `CoachStore` | The counts in the database. `countQuestion` counts atomically, so that parallel questions cannot pass the daily limit. |

`log` receives counts, costs and error names, never the text of a question or an answer (SWR-AI-025).

## Design choices

- **Types from Anthropic's SDK.** The request and the stream events use the types of `@anthropic-ai/sdk`, so the compiler checks their shape. The core imports only types, so the SDK is a development dependency.
- **Explanations as documents.** ADR-005 makes each explanation and each provision a document with citations, and the API requires citations on all documents or on none. A citation of an explanation is valid but names no provision, so it does not reach the app. The instructions ask the model to cite the provision for each rule, and the evaluation sets will show whether it does.
- **Caching.** The instructions are the same for every question of a package in a language, and the documents and the practice question open every turn of a conversation. Cache points after both let follow-up questions read them from the cache.
- **Thinking off.** As ADR-005 says, until the quality gate shows that the coach needs it.

## Tests

```sh
pnpm vitest run --project @teoriproffs/coach
```

The tests are named by the test cases that they implement: TC-AI-001 to TC-AI-006, TC-AI-008 to TC-AI-010 and TC-AI-016. They replay streams in the shape that the Messages API sends them, and use fake timers for the 10-second timeout.

`@teoriproffs/coach/testing` gives the builders of those streams and the release of the test package to the tests of the evaluation runner, which replay recorded answers in the same way.
