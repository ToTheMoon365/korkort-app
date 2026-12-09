# @kortklar/core

The shared domain core (ADR-001, principle 7). It holds exam assembly and scoring, and WP-005 adds mastery and adaptive practice. The learner app and the tests run the same code.

The code in `src` runs on Hermes in the learner app, so it uses only the built-ins of ES2023 and no Node.js or browser APIs. Its `tsconfig.json` enforces this. The tests in `test` run on Node.js and read [the test package](../test-package/) from disk, so they have their own `tsconfig.json` with the Node.js types.

## Exam simulations

`assembleExam(questions, format, random)` takes the questions of the installed content release and the release's exam format. Every question in a release is published (SWR-CMS-028). The function:

1. Takes from each test area exactly the number of questions that the format gives (SWR-APP-012).
2. Takes each knowledge point at most once (SWR-APP-023). If a test area has too few knowledge points, the exact number of questions wins, because it is a must and SWR-APP-023 is a should. The content checks reject such a release (SWR-CMS-009).
3. Mixes the order of the questions.
4. Picks the scored questions at random (SWR-APP-013).

It returns two parts:

| Part | Holds | Who gets it |
|---|---|---|
| `paper` | The question IDs in order and the time limit | The exam screens |
| `key` | The scored question IDs and the pass mark | Only the core, which scores the exam |

The screens therefore cannot show which questions are scored. `scoreExam(key, isCorrect)` counts only the scored questions. The exam passes when the correct scored answers reach the pass mark (SWR-APP-014).

Every number comes from the format, so a new format needs only a new content release (SWR-APP-117). A format whose test areas do not add up to its number of questions is refused, and so is a test area with too few questions.

`random` is a function like `Math.random`, which is what the exam screens will pass. The tests pass `seededRandom(seed)`, so that every run gives the same exams.
