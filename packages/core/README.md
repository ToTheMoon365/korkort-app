# @kortklar/core

The shared domain core (ADR-001, principle 7). It holds exam assembly and scoring, the mastery estimate, adaptive practice and road sign practice. The learner app and the tests run the same code.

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

## Practice

`questionRecords(events)` turns the learner's answer events into one record per answered question. The events count in the order of their `answeredAt`, so an event that another device syncs late lands in the right place.

| Rule | Choice | Requirement |
|---|---|---|
| Mastery estimate | It starts at 0.625. A correct answer moves it halfway to 1, and a wrong answer halfway to 0. | SWR-APP-024 |
| Weak question | Answered, with a mastery below the threshold, which is 0.8 unless configured. One correct answer gives 0.8125, so a question answered correctly at the first try is not weak, and spaced repetition checks it on the next day. After a wrong answer, two correct answers in a row are needed. | SWR-APP-025 |
| Interval after a correct answer | 1 day, then 2.5 times the previous interval, rounded up: 1, 3, 8, 20 and 50 days. | SWR-APP-026 |
| After a wrong answer | The interval starts again. The question is due after 20 further questions of the same session, or at once in any later session. | SWR-APP-027 |
| No immediate repeats | A question shown among the previous 20 of the session does not come next. In a scope of 20 questions or fewer, the gap is one less than the size of the scope, so every question comes once before any comes again. | SWR-APP-028 |

`nextAdaptiveQuestion(request, random)` picks the next question: a due question if there is one, otherwise a weak question, otherwise a question that the learner has not answered yet, and only then a mastered one. Within each group the choice is random. A session therefore brings new questions, and the mistakes come back after 20 questions, so that sessions vary (D-009). `adaptiveGroups(request)` returns the four groups, for example to show how many questions are due.

`mistakes(events, scope)` returns the questions whose most recent answer was wrong, in any mode, with the oldest mistake first (SWR-APP-008). The scope is the package's questions in the installed release, so questions that a newer release removed stay out.

The model is simple on purpose, and it leaves room for what comes later. From the launch, a correct answer marked as a guess will move the estimate less (SWR-APP-030), and the readiness estimate (SWR-APP-031) builds on the mastery estimates.

## Road sign practice

`signPractice(signs, random)` takes the road signs of the installed content release, each with its ID and sign category, and returns a session: every sign once, in random order, each with four choices in random order, of which exactly one is the sign itself (SWR-APP-044, SWR-APP-045). The same items serve both directions. In sign-to-name practice the screen shows the sign and the names of the four choices, and in name-to-sign practice it shows the name and the images of the four choices.

The three wrong choices come from the sign's own category while it has enough other signs, because signs of one category look alike and are the ones that learners mix up. When the category has too few, the rest come from the other categories at random. A package needs at least four signs, and the function refuses fewer.

The sign category comes with the road sign model of SWR-CMS-049. Until the content schema has it, the function takes the category as part of its input, so it does not depend on the schema.
