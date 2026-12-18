---
id: SYRS-001.1
title: System Requirements - Study and Practice
type: specification
part of: SYRS-001
status: approved
version: 1.2
date: 2026-12-18
owner: Claude (senior systems engineer)
approver: Product Owner
---

# System Requirements: Study and Practice

Definitions are in [syrs.md](syrs.md) section 5.

## 1. Practice

### SYS-001 Practice session

The system shall let the learner start a practice session in a package they have access to, with questions from all test areas or from one selected test area.

```req
id: SYS-001
title: Practice session
type: functional
status: approved
priority: must
phase: pilot
parents: STK-001
verification: test
rationale: Learners practise either broadly or focus on one area.
```

### SYS-002 Question presentation

The system shall present each question with its text, its image when it has one, and two to five answer options of which exactly one is correct.

```req
id: SYS-002
title: Question presentation
type: functional
status: approved
priority: must
phase: pilot
parents: STK-001
verification: test
rationale: This matches the multiple-choice format of the Swedish theory test.
```

### SYS-003 Image zoom

The system shall let the learner open a question image in full screen and zoom it to at least three times its size.

```req
id: SYS-003
title: Image zoom
type: functional
status: approved
priority: should
phase: pilot
parents: STK-001, STK-019
verification: test
rationale: Details such as distant signs or road markings decide many answers and are hard to see at normal size.
```

### SYS-004 Immediate feedback

In practice mode, the system shall mark the chosen option as correct or incorrect, and show the correct option, within 300 ms at p95 of the answer on the reference devices.

```req
id: SYS-004
title: Immediate feedback
type: functional
status: approved
priority: must
phase: pilot
parents: STK-002
verification: test
rationale: Feedback that arrives at once ties the result to the learner's reasoning.
```

### SYS-005 Saved questions

The system shall let the learner save a question to a personal list and practise only the saved questions.

```req
id: SYS-005
title: Saved questions
type: functional
status: approved
priority: should
phase: pilot
parents: STK-001
verification: test
rationale: Learners want to return to questions they find hard or interesting.
```

### SYS-006 Practise wrongly answered questions

The system shall let the learner practise only the questions that they answered wrongly the last time they answered them.

```req
id: SYS-006
title: Practise wrongly answered questions
type: functional
status: approved
priority: must
phase: pilot
parents: STK-006
verification: test
rationale: Targeted repetition of mistakes is the simplest form of adaptive practice and is expected by learners.
```

## 2. Explanations and sources

### SYS-007 Explanation for the chosen option

After each answer in practice mode, the system shall show the explanation written for the option that the learner chose.

```req
id: SYS-007
title: Explanation for the chosen option
type: functional
status: approved
priority: must
phase: pilot
parents: STK-003
verification: test
rationale: An explanation of the specific choice addresses the learner's actual misunderstanding.
```

### SYS-008 Explanation for every option

Every published question shall have an explanation for each of its answer options.

```req
id: SYS-008
title: Explanation for every option
type: quality
status: approved
priority: must
phase: pilot
parents: STK-003
verification: test
rationale: SYS-007 needs an explanation whatever option is chosen. The automated content checks in SYS-109 verify it.
```

### SYS-009 Source reference for every question

Every published question shall reference at least one provision, identified by the name of the statute, ordinance or agency regulation, its number and the section.

```req
id: SYS-009
title: Source reference for every question
type: quality
status: approved
priority: must
phase: pilot
parents: STK-004
sources: D-037
verification: test
rationale: The reference makes each question verifiable, for example "Trafikförordningen (1998:1276) 3 kap. 18 §".
```

### SYS-010 Source shown with the explanation

The system shall show the source reference of the current question together with its explanation.

```req
id: SYS-010
title: Source shown with the explanation
type: functional
status: approved
priority: must
phase: pilot
parents: STK-004
verification: test
rationale: The learner sees why the answer is right, not only that it is right.
```

### SYS-011 Wording of the cited provision

The system shall let the learner open the wording of each cited provision from the source reference.

```req
id: SYS-011
title: Wording of the cited provision
type: functional
status: approved
priority: should
phase: pilot
parents: STK-004
verification: test
rationale: Statutes and agency regulations are free to use, so the provision can be shown in the app and read offline.
```

## 3. Exam simulation

### SYS-012 Exam format per package

The system shall run each exam simulation according to the exam format defined in the package: the number of questions, the number of scored questions, the pass mark, the time limit and the number of questions per test area.

```req
id: SYS-012
title: Exam format per package
type: functional
status: approved
priority: must
phase: pilot
parents: STK-005
sources: A-004
verification: test
rationale: Each country and licence has its own format, and formats change.
```

### SYS-013 Car B exam format

The car B package for Sweden shall define the exam format as 70 questions, of which 65 are scored, a pass mark of 52 correct scored answers and a time limit of 50 minutes.

```req
id: SYS-013
title: Car B exam format
type: constraint
status: approved
priority: must
phase: pilot
parents: STK-005, STK-049
sources: A-004
verification: inspection
rationale: This is Trafikverket's current format for the B theory test. The format is checked against Trafikverket before each content release that changes it.
```

### SYS-014 No feedback during the exam

The system shall not show whether an answer is correct until the exam simulation has been submitted or the time has run out.

```req
id: SYS-014
title: No feedback during the exam
type: functional
status: approved
priority: must
phase: pilot
parents: STK-005
verification: test
rationale: The official test gives no feedback during the test.
```

### SYS-015 Time limit

The system shall show the remaining time during an exam simulation and submit it automatically when the time limit is reached.

```req
id: SYS-015
title: Time limit
type: functional
status: approved
priority: must
phase: pilot
parents: STK-005
verification: test
rationale: Learners must practise managing their time.
```

### SYS-016 Free navigation in the exam

The system shall let the learner go to any question in an exam simulation and change answers until submission.

```req
id: SYS-016
title: Free navigation in the exam
type: functional
status: approved
priority: must
phase: pilot
parents: STK-005
verification: test
rationale: The official test allows it, and the competitor's question navigation did not respond in our test.
```

### SYS-017 Exam result

After an exam simulation, the system shall show pass or fail, the score, the score per test area, and for each question the learner's answer, the correct answer and the explanation.

```req
id: SYS-017
title: Exam result
type: functional
status: approved
priority: must
phase: pilot
parents: STK-005, STK-009
verification: test
rationale: The result tells the learner where to practise next.
```

### SYS-018 Extended time

The system shall let the learner choose an extended time limit of 75 or 90 minutes in the full car B exam simulation.

```req
id: SYS-018
title: Extended time
type: functional
status: approved
priority: should
phase: pilot
parents: STK-005, STK-019
verification: test
rationale: Trafikverket offers adapted tests with extended time, for example for dyslexia. The values are content data and can change with the package.
```

### SYS-019 One question per knowledge point

The system shall not include two questions with the same knowledge point in one exam simulation.

```req
id: SYS-019
title: One question per knowledge point
type: functional
status: approved
priority: should
phase: pilot
parents: STK-005
verification: test
rationale: The competitor's final exam had two questions about the same fact, which wastes test coverage.
```

## 4. Adaptive practice and readiness

### SYS-020 Mastery estimate

The system shall keep a mastery estimate for each question that the learner has answered, based on the learner's answer history for that question.

```req
id: SYS-020
title: Mastery estimate
type: functional
status: approved
priority: must
phase: pilot
parents: STK-006
verification: test
rationale: Adaptive selection and readiness both build on knowing what the learner has mastered.
```

### SYS-021 Adaptive selection

In adaptive practice, the system shall select questions with low mastery and questions due for repetition before questions with high mastery.

```req
id: SYS-021
title: Adaptive selection
type: functional
status: approved
priority: must
phase: pilot
parents: STK-006
sources: D-009
verification: test
rationale: Practice time goes to what the learner does not yet know.
```

### SYS-022 Spaced repetition

The system shall schedule a correctly answered question for repetition at increasing intervals, and a wrongly answered question for repetition within the same session or the next one.

```req
id: SYS-022
title: Spaced repetition
type: functional
status: approved
priority: must
phase: pilot
parents: STK-006
verification: test
rationale: Spaced repetition counters forgetting better than static lists.
```

### SYS-023 No immediate repeats

In adaptive practice, the system shall not show the same question twice within 20 consecutive questions, unless fewer than 20 questions are available.

```req
id: SYS-023
title: No immediate repeats
type: functional
status: approved
priority: must
phase: pilot
parents: STK-006
sources: D-009
verification: test
rationale: Repetitive questions are the PO's main complaint about existing apps (D-009).
```

### SYS-024 Marking a guess

The system shall let the learner mark an answer as a guess, and shall give a correct guess less weight in the mastery estimate than a correct answer that is not marked.

```req
id: SYS-024
title: Marking a guess
type: functional
status: approved
priority: should
phase: launch
parents: STK-006
verification: test
rationale: Lucky guesses otherwise look like knowledge.
```

### SYS-025 Readiness estimate

The system shall estimate the probability that the learner passes the official test, overall and per test area, from the learner's mastery estimates and exam simulation results.

```req
id: SYS-025
title: Readiness estimate
type: functional
status: approved
priority: should
phase: pilot
parents: STK-008
verification: test
rationale: Learners want to know when to book the test.
```

### SYS-026 Minimum data for readiness

The system shall show the readiness estimate only when the learner has answered at least 150 questions, including at least 10 in each test area.

```req
id: SYS-026
title: Minimum data for readiness
type: functional
status: approved
priority: should
phase: pilot
parents: STK-008
verification: test
rationale: An estimate based on too few answers would mislead the learner.
```

### SYS-027 Readiness calibration

For learners who report an official result, the mean readiness estimate on the test date shall differ from the observed pass rate by at most 10 percentage points, evaluated on at least 200 reported results.

```req
id: SYS-027
title: Readiness calibration
type: quality
status: approved
priority: should
phase: launch
parents: STK-008
verification: analysis
rationale: A readiness estimate is only useful if it is honest. The data comes from SYS-051.
```

### SYS-028 Progress per test area

The system shall show, for each test area, the number of questions answered, the share answered correctly and the change in that share over the last 30 days.

```req
id: SYS-028
title: Progress per test area
type: functional
status: approved
priority: must
phase: pilot
parents: STK-009
verification: test
rationale: Learners see where they improve and where they need more practice.
```

### SYS-179 Start from the learner's level

The system shall suggest where a learner starts practising from the level that the learner gave: the package's first test area for a learner who has just begun, questions from all test areas for one who has studied some, and an exam simulation for one whose test is soon.

```req
id: SYS-179
title: Start from the learner's level
type: functional
status: approved
priority: should
phase: pilot
parents: STK-006, STK-064
sources: D-140
verification: test
rationale: A learner who knows much should not start with the basics, and a beginner should not start with whole exams (D-140). Without an answer, the learner starts from the basics. Adaptive selection takes over as the learner answers (SYS-021).
```

## 5. AI coach

### SYS-029 Follow-up question

The system shall let the learner ask the coach a free-text follow-up question about the current question and its explanation.

```req
id: SYS-029
title: Follow-up question
type: functional
status: approved
priority: must
phase: pilot
parents: STK-007
sources: D-014, D-042
verification: test
rationale: Learners can ask exactly what they do not understand.
```

### SYS-030 Grounded answers

The coach shall base each answer on the current question, its explanations and its cited provisions, and shall cite the provision that the answer relies on.

```req
id: SYS-030
title: Grounded answers
type: functional
status: approved
priority: must
phase: pilot
parents: STK-007, STK-004
verification: test
rationale: Grounding in the cited source keeps answers correct and verifiable.
```

### SYS-031 Coach answer quality

Before any change of AI model or instructions is released, the coach shall answer at least 95% of an evaluation set of at least 200 follow-up questions per launch language correctly and with a correct citation, as judged by the content verification process.

```req
id: SYS-031
title: Coach answer quality
type: quality
status: approved
priority: must
phase: pilot
parents: STK-007
sources: D-014
verification: test
rationale: AI is business-critical (D-014), and wrong answers would teach wrong rules.
```

### SYS-032 Coach language

The coach shall answer in the content language that the learner has selected.

```req
id: SYS-032
title: Coach language
type: functional
status: approved
priority: must
phase: pilot
parents: STK-007, STK-016
verification: test
rationale: The coach shall help learners who study in a second language.
```

### SYS-033 Topic limits

The coach shall decline questions that are not about traffic, vehicles or the licence process, and shall tell the learner why.

```req
id: SYS-033
title: Topic limits
type: functional
status: approved
priority: must
phase: pilot
parents: STK-007
verification: test
rationale: Off-topic use costs money within the cap and creates risks the product does not need.
```

### SYS-034 Content safe for minors

The coach shall not produce content that is sexual, violent, hateful or otherwise unsuitable for learners aged 15, verified with a test set of at least 100 adversarial prompts.

```req
id: SYS-034
title: Content safe for minors
type: quality
status: approved
priority: must
phase: pilot
parents: STK-007, STK-023
verification: test
rationale: Many learners are minors.
```

### SYS-035 AI disclosure

The system shall tell the learner that the coach's answers are generated by AI before the first question and next to every answer.

```req
id: SYS-035
title: AI disclosure
type: constraint
status: approved
priority: must
phase: pilot
parents: STK-007
verification: inspection
rationale: The EU AI Act requires that people are told when they interact with an AI system.
```

### SYS-036 Coach response time

The coach shall start showing its answer within 3 seconds at p95 of the learner sending the question, on a connection of at least 10 Mbit/s.

```req
id: SYS-036
title: Coach response time
type: quality
status: approved
priority: should
phase: pilot
parents: STK-007
verification: test
rationale: A slow coach breaks the flow of study.
```

### SYS-037 Daily coach limit

The system shall limit each learner to a number of coach questions per day set by the business owner, with a default of 20.

```req
id: SYS-037
title: Daily coach limit
type: functional
status: approved
priority: must
phase: pilot
parents: STK-055
sources: D-042
verification: test
rationale: A per-learner limit shares the monthly cap fairly and limits abuse.
```

### SYS-038 Monthly AI cost cap

The system shall track the cost of paid AI calls per calendar month and shall stop making them when the cost reaches the monthly cap set by the business owner.

```req
id: SYS-038
title: Monthly AI cost cap
type: functional
status: approved
priority: must
phase: pilot
parents: STK-055
sources: D-039, D-042
verification: test
rationale: The PO approved live AI calls only within a hard cap of at most SEK 500 per month (D-042).
```

### SYS-039 Cap warning

The system shall notify the business owner when the AI cost of the current month reaches 80% of the cap.

```req
id: SYS-039
title: Cap warning
type: functional
status: approved
priority: should
phase: pilot
parents: STK-055
verification: test
rationale: The business owner can act before the coach stops.
```

### SYS-040 Coach unavailable

When the coach cannot answer, because the AI service is unreachable or the cap is reached, the system shall tell the learner that the coach is temporarily unavailable and keep all other functions working.

```req
id: SYS-040
title: Coach unavailable
type: functional
status: approved
priority: must
phase: pilot
parents: STK-047, STK-055
verification: test
rationale: An AI outage shall not stop core study (STK-047).
```

## 6. Study content

### SYS-041 Road sign library

The system shall show all road signs that the package covers, grouped by sign category, each with its name and meaning.

```req
id: SYS-041
title: Road sign library
type: functional
status: approved
priority: must
phase: pilot
parents: STK-010
verification: test
rationale: Road signs are a core part of the test.
```

### SYS-042 Road sign practice

The system shall let the learner practise recognising road signs, both from sign to name and from name to sign, with the correct answer shown after each mistake.

```req
id: SYS-042
title: Road sign practice
type: functional
status: approved
priority: should
phase: pilot
parents: STK-010
verification: test
rationale: The competitor's sign game does not show the correct answer after a mistake, so the learner cannot learn from it.
```

### SYS-043 Theory sections

The system shall show the package's theory sections organised by test area.

```req
id: SYS-043
title: Theory sections
type: functional
status: approved
priority: must
phase: launch
parents: STK-011
sources: D-011
verification: test
rationale: Learners need theory to understand the questions.
```

### SYS-044 From question to theory

The system shall let the learner open the theory section linked to the current question.

```req
id: SYS-044
title: From question to theory
type: functional
status: approved
priority: should
phase: launch
parents: STK-011, STK-003
verification: test
rationale: The learner reads the theory exactly where a question shows a gap.
```

### SYS-045 Study plan

The system shall create a daily study plan from the learner's planned test date, mastery estimates and remaining content, and shall update the plan every day.

```req
id: SYS-045
title: Study plan
type: functional
status: approved
priority: should
phase: launch
parents: STK-012
verification: test
rationale: A plan towards a date keeps learners active.
```

### SYS-046 Study reminders

The system shall send a reminder notification on days with a planned session that the learner has not started, when the learner has allowed notifications.

```req
id: SYS-046
title: Study reminders
type: functional
status: approved
priority: could
phase: launch
parents: STK-012
verification: test
rationale: Reminders help learners keep to the plan.
```

### SYS-047 Video media

The content model shall allow a video as the media of a question and as part of an explanation.

```req
id: SYS-047
title: Video media
type: functional
status: approved
priority: could
phase: later
parents: STK-013
sources: D-011
verification: demonstration
rationale: Video is deferred (D-011), but the content model shall not block it.
```

## 7. Reports from learners

### SYS-048 Error report

The system shall let the learner report a suspected error from any question, with a category and an optional comment of up to 500 characters.

```req
id: SYS-048
title: Error report
type: functional
status: approved
priority: must
phase: pilot
parents: STK-014
verification: test
rationale: Reports from learners find errors that verification missed.
```

### SYS-049 Error report handling

The system shall give each error report one of the states new, accepted, rejected or fixed, show the reports to the content editor and record the time from report to resolution.

```req
id: SYS-049
title: Error report handling
type: functional
status: approved
priority: must
phase: pilot
parents: STK-014
verification: test
rationale: The pilot exit criteria require every reported error to be resolved within 7 days (D-040).
```

### SYS-050 Resolution notice

The system shall notify the learner when an error that they reported has been resolved.

```req
id: SYS-050
title: Resolution notice
type: functional
status: approved
priority: could
phase: launch
parents: STK-014
verification: test
rationale: Learners who see their reports acted on keep reporting.
```

### SYS-051 Official result report

The system shall let the learner report the date, the licence category, the attempt number and the result, pass or fail, of an official theory test.

```req
id: SYS-051
title: Official result report
type: functional
status: approved
priority: must
phase: pilot
parents: STK-015
sources: D-002, D-015
verification: test
rationale: The data measures BG-003 and supports guarantee claims.
```

### SYS-052 Result prompt

When the learner has set a planned test date, the system shall ask for the result of the official test on the first app start after that date.

```req
id: SYS-052
title: Result prompt
type: functional
status: approved
priority: should
phase: launch
parents: STK-015
verification: test
rationale: Asking at the right time increases the number of reported results.
```

## Change log

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-12-05 | First version with SYS-001 to SYS-052, approved by the PO's merge. |
| 1.1 | 2026-12-16 | Change request for D-134: SYS-018 applies to the full car B exam simulation. The free exam simulation has its own extended limits (SYS-176). |
| 1.2 | 2026-12-18 | Change request for D-140: SYS-179 suggests where a learner starts practising from the level that the learner gave. |
