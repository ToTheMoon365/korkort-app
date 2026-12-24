# @teoriproffs/core

The shared domain core (ADR-001, principle 7). It holds exam assembly and scoring, the mastery estimate, adaptive practice and road sign practice. The learner app and the tests run the same code.

The code in `src` runs on Hermes in the learner app. Hermes lacks some built-ins of ES2023, such as `Array.prototype.toSorted`, so the code uses only the built-ins of ES2022 and no Node.js or browser APIs. Its `tsconfig.json` enforces this. The tests in `test` run on Node.js and read [the test package](../test-package/) from disk, so they have their own `tsconfig.json` with the Node.js types.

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

`signRecords(answers)` says what the learner knows of each road sign, from their answers about signs (SWR-APP-270). A sign goes from new to started with the first right answer, and to known when the latest answers are right both from the picture to the name and from the name to the picture. It is missed when the latest answer was wrong. Only the first answer about a sign in a round counts, so that the sign that comes back in the same round does not hide the mistake. A known sign is due again after 1, 3, 8, 20 and 50 days (SWR-APP-271). `signCounts(signs, records)` counts a group's signs in each state.

`signRound(request, random)` makes a round of ten signs (SWR-APP-272 to SWR-APP-274). `nextSigns(scope, records, now)` chooses them: the missed signs first, at most three known signs that are due, and then started and new signs in equal parts, in the order of the signs that the caller gives, which `inSignOrder(signs, categories)` puts in the order of the package. `nextDirection(record)` says whether the learner sees the picture with four names or the name with four pictures. The three wrong choices are the hardest that there are: the signs that this learner has mixed it up with, those that the content names as easily confused with it, its category, and last the others. `easilyConfused(sign, signs, answers)` gives the first two of these, for the page of a sign too. Two signs with the same name never stand among the same choices, so a round needs at least four signs with different names.

`askAgain(left, missed, random)` puts a missed sign back into the round after three others, with the same choices in a new order (SWR-APP-275).

`freeSignCategory(categories, signs)` names the category that is open without an entitlement: the first one of the package that has signs (SWR-APP-267).

## Readiness and progress

`readinessData(request)` counts the questions of the package that the learner has answered, in all and per test area of the exam format, and how many more answers the readiness estimate needs: 150 in all and 10 in each area (SWR-APP-033). A new question counts towards both, so the larger shortfall counts.

`estimateReadiness(request)` estimates the probability of passing an exam simulation that the format assembles, and the expected share of correct answers in each test area (SWR-APP-031, SWR-APP-032). It takes the questions of the installed release, the learner's answer events, the IDs of the sessions that were exam simulations, and the time now. Answers to questions that are not in the release do not count.

`estimateLikelyScore(request)` estimates the score of such an exam simulation from the same estimates (SWR-APP-174): the expected number of correct scored answers, the range from the 10th to the 90th percentile of the scores, in which the score falls 8 times in 10, and the probability of passing, which is the share of the scores at or above the pass mark and equals `estimateReadiness`. The app shows it from the 20th answer (SWR-APP-175). The estimate averages over 0.7 of the model's spread of the expected shares, because the whole spread, which counts no practice answers, made the range hold 9 scores in 10.

| Part | How it counts |
|---|---|
| Answered questions | With their mastery estimate, calibrated by the learner's own answers. Each answer to a question answered before shows how far the learner beat or fell short of the estimate, in five ranges of estimates and four ranges of days since the previous answer, so that forgetting counts. Few answers in a range lean on the estimates themselves. |
| New questions | With the share of correct first answers in the area. A first answer weighs half after 14 days, because the learner learns, and an area with few first answers leans on all areas. |
| Exam simulations | Each answer in an exam simulation of the last 30 days is compared with what the model expected just before it. The mean difference moves every area. Practice counts as 35 exam answers against it, so one exam moves the estimate about two thirds of the way. |
| Probability | The answers count as independent at the areas' expected shares, and the unscored questions are a random choice. `passProbability(format, areas)` computes this exactly. The estimate then averages it over the uncertainty of the shares, which is wide with few exam answers or many unanswered questions. |

The simulation of TC-APP-024 checks the calibration. 1,000 simulated learners, each with their own knowledge per test area, practise with the rules of adaptive practice for 14 to 40 days and take an exam simulation every seventh day, and they learn, forget and slip at random. The mean estimate must be within 5 points of their true pass rate, and each fifth of them, ranked by their estimate, within 10 points. With the settings in `test/simulated-learners.ts` the mean is less than 1 point off and each fifth at most 6 points. Before the spread was scaled for the likely score (below), changed one at a time, other settings keep the mean within 4 points: forgetting twice as fast, twice as many slips in exams as in practice, learning half or one and a half times as fast, and no or twice the transfer between questions. The fifth with the highest estimates is then up to 9 points too high. With three times as many slips in exams as in practice, the mean is 6 points too high and that fifth 25 points, since practice still counts against the exams and part of the difference remains. From the launch, SYS-027 checks the calibration against the official results that learners report.

The simulation of TC-APP-137 checks the range of the likely score. 1,000 simulated learners stop after 20, 60 and 150 answers in practice, without exam simulations, as new learners do. Their true score falls within the range 77, 81 and 84 times in 100, the mean likely score is within 2 points of their mean true score, and the range narrows as the answers grow.

`areaProgress(request)` gives for each test area the questions answered, the share whose most recent answer was correct, and the change in that share against 30 days earlier (SWR-APP-034).
