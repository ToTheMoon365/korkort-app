---
id: SYRS-001.1
title: System Requirements - Study and Practice
type: specification
part of: SYRS-001
status: approved
version: 1.16
date: 2026-12-26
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

While the questions of a test area that are new to the learner have other knowledge points, the system shall not include two questions with the same knowledge point in one exam simulation.

```req
id: SYS-019
title: One question per knowledge point
type: functional
status: approved
priority: should
phase: pilot
parents: STK-005
sources: D-202
verification: test
rationale: The competitor's final exam had two questions about the same fact, which wastes test coverage. A question that the learner has had before wastes more of it, because the learner may know its answer by heart, so a new question goes first.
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

### SYS-228 New questions first

In adaptive practice, while the chosen questions include some that the learner has never answered, the system shall make at least two of every three questions new to the learner.

```req
id: SYS-228
title: New questions first
type: functional
status: approved
priority: must
phase: pilot
parents: STK-006
sources: D-202
verification: test
rationale: The PO on 2026-12-24: a learner must not get the same questions, or feel that they do. In a simulation with 300 questions and 40 answers a day, a learner had met 69 different questions after 200 answers before D-202, and meets about 148 with it. New questions also show best what the learner knows, as the real test asks nothing else.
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

The system shall show the readiness estimate only when the learner has given at least 150 answers to questions of the package, including at least 10 in each test area.

```req
id: SYS-026
title: Minimum data for readiness
type: functional
status: approved
priority: should
phase: pilot
parents: STK-008
sources: D-201
verification: test
rationale: An estimate based on too few answers would mislead the learner. Every answer counts, also a new one to a question that the learner has answered before, so that the count grows with everything that the learner does (D-201). The estimate holds its calibration on the day of the 150th answer (SYS-027).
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

The system shall show, for each test area, the number of questions answered, the expected share of right answers in an exam simulation and the change in that share over the last 30 days.

```req
id: SYS-028
title: Progress per test area
type: functional
status: approved
priority: must
phase: pilot
parents: STK-009
sources: D-199
verification: test
rationale: Learners see where they improve and where they need more practice. Each test area has one figure in the whole system, the expected share of the readiness estimate, so that no two pages say two numbers for the same thing (D-199).
```

### SYS-179 Start from the learner's level

The system shall suggest where a learner starts practising from the level that the learner gave: the plan's first moment for a learner who has just begun, questions from all test areas for one who has studied some, and an exam simulation for one whose test is soon.

```req
id: SYS-179
title: Start from the learner's level
type: functional
status: approved
priority: should
phase: pilot
parents: STK-006, STK-064
sources: D-140, D-155
verification: test
rationale: A learner who knows much should not start with the basics, and a beginner should not start with whole exams (D-140). Without an answer, the learner starts from the basics, which are the plan's first moment (D-155). Adaptive selection takes over as the learner answers (SYS-021).
```

### SYS-198 Misunderstanding of a wrong option

The system shall hold, for every wrong answer option, the misunderstanding that choosing it shows.

```req
id: SYS-198
title: Misunderstanding of a wrong option
type: functional
status: approved
priority: should
phase: launch
parents: STK-067
sources: D-146, D-037
verification: inspection
rationale: Choosing a wrong option shows a belief, and the same belief returns in many questions (D-146). The AI agents that write a question name the misunderstanding of each wrong option, and the verifying agent checks it (D-037).
```

### SYS-199 Misunderstanding named

When the learner has chosen wrong answer options that show the same misunderstanding at least twice within 30 days, the system shall name the misunderstanding to the learner and offer an exercise for it.

```req
id: SYS-199
title: Misunderstanding named
type: functional
status: approved
priority: should
phase: launch
parents: STK-067
sources: D-146
verification: test
rationale: Two choices show a pattern, where one can be a slip. The exercise takes the questions and situations of the knowledge points that the misunderstanding touches (D-146).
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

### SYS-200 Simpler explanation

The system shall let the learner ask the coach, with one action, to explain the explanation of the current question in simpler words.

```req
id: SYS-200
title: Simpler explanation
type: functional
status: approved
priority: should
phase: pilot
parents: STK-007
sources: D-146
verification: test
rationale: A learner who studies in a second language, or who did not follow the explanation, gets it again in simpler words without writing a question (D-146). The answer counts against the daily limit (SYS-037).
```

### SYS-201 Situation with the coach's answer

The system shall show, with the coach's answer about a question, a link to a traffic situation of the question's knowledge point when the package has one.

```req
id: SYS-201
title: Situation with the coach's answer
type: functional
status: approved
priority: should
phase: pilot
parents: STK-007, STK-065
sources: D-146
verification: test
rationale: The coach explains the rule in words, and the situation shows it happening (D-146).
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

### SYS-043 Theory lessons

The system shall present the package's theory as a book with one lesson for each moment, organised by test area, in which text and animated scenes explain each knowledge point of the moment.

```req
id: SYS-043
title: Theory lessons
type: functional
status: approved
priority: must
phase: pilot
parents: STK-011
sources: D-011, D-146, D-151, D-152, D-154
verification: test
rationale: Learners need theory to understand the questions. Scenes from the traffic simulator show what the text says, and they take the place of video lessons for now (D-146). The pilot has the book, in Teoriproffs' own words (D-152), with a door of its own on Home (D-154).
```

### SYS-044 From question to theory

The system shall let the learner open the theory lesson linked to the current question.

```req
id: SYS-044
title: From question to theory
type: functional
status: approved
priority: should
phase: pilot
parents: STK-011, STK-003
sources: D-152
verification: test
rationale: The learner reads the theory exactly where a question shows a gap. The lesson of a question is the lesson of the moment that its knowledge point belongs to.
```

### SYS-202 Theory read aloud

The system shall read each theory lesson aloud in the selected language on request.

```req
id: SYS-202
title: Theory read aloud
type: functional
status: approved
priority: must
phase: pilot
parents: STK-018, STK-011
sources: D-146, D-152
verification: test
rationale: Read-aloud helps learners with dyslexia or limited reading skills (STK-018), and a lesson read aloud can be heard like an audiobook (D-146). The pilot has the lessons (D-152).
```

### SYS-045 Study plan

The system shall create a daily study plan from the learner's planned test date, mastery estimates and remaining content, and shall update the plan every day.

```req
id: SYS-045
title: Study plan
type: functional
status: approved
priority: should
phase: pilot
parents: STK-012
sources: D-148, D-155
verification: test
rationale: A plan towards a date keeps learners active. Din plan on Home is this plan, moment by moment, with a goal of minutes for each day (D-148, D-155).
```

### SYS-046 Study reminders

The system shall send a reminder notification on days with a planned session that the learner has not started, when the learner has allowed notifications.

```req
id: SYS-046
title: Study reminders
type: functional
status: approved
priority: should
phase: pilot
parents: STK-012
sources: D-165, D-166
verification: test
rationale: Reminders help learners keep to the plan. They come into the pilot with the plan follower, and the learner is asked once, the first time that today's session is done (D-165, D-166).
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
phase: pilot
parents: STK-015
sources: D-153, D-155
verification: test
rationale: Asking at the right time increases the number of reported results.
```

## 8. Traffic situations

A traffic situation is defined in [syrs.md](syrs.md) section 5. The pilot has three kinds: the right-of-way order, the decision and the stopping distance. The launch adds the hazard to tap and the risks to find, which train hazard perception (D-144).

### SYS-180 Traffic situation

The system shall present each traffic situation as an animated scene of road users in 3D, in which the learner acts.

```req
id: SYS-180
title: Traffic situation
type: functional
status: approved
priority: must
phase: pilot
parents: STK-065
sources: D-144, D-209
verification: test
rationale: The PO approved 3D in place of a flat view from above (D-209), and SYS-236 says from where the scene is seen. A situation lasts 5 to 20 seconds. Its scene is content data, so a variant, a new language or a correction needs no new app, and the same form can hold a place from real road data (D-147).
```

### SYS-181 Right-of-way order

In a right-of-way situation, the system shall let the learner give the order in which the road users may drive.

```req
id: SYS-181
title: Right-of-way order
type: functional
status: approved
priority: must
phase: pilot
parents: STK-065
sources: D-144
verification: test
rationale: Right of way is a core of the test area Trafikregler. Giving the whole order tests the rule for every road user at once, where a question with options tests one (D-144).
```

### SYS-182 Decision in a situation

When the learner does not drive in a decision situation, the system shall stop the scene at its decision point and let the learner choose one of the situation's actions.

```req
id: SYS-182
title: Decision in a situation
type: functional
status: approved
priority: must
phase: pilot
parents: STK-065
sources: D-144, D-213
verification: test
rationale: Most learners decide by driving (SYS-262). The learner who uses a screen reader or has asked for less motion decides at the same moment, from a list (D-213).
```

### SYS-183 Stopping distance

In a stopping-distance situation, the system shall let the learner set the speed, the road surface, the light and the driver's state, and show the reaction distance, the braking distance and whether the vehicle stops before the obstacle.

```req
id: SYS-183
title: Stopping distance
type: functional
status: approved
priority: must
phase: pilot
parents: STK-065
sources: D-144
verification: test
rationale: Seeing the distance grow with the speed, a wet or icy road, darkness, tiredness or a phone teaches why speed must follow the conditions (D-144). The distances follow from the speed, the reaction time and the friction that the content gives for each case, each with its source, so they can be checked.
```

### SYS-184 Consequence of a choice

After the learner acts, the system shall play the situation on as the learner's choice makes it happen.

```req
id: SYS-184
title: Consequence of a choice
type: functional
status: approved
priority: must
phase: pilot
parents: STK-065
sources: D-144
verification: test
rationale: The consequence is what makes a situation teach: the learner sees what the choice leads to, not only that it was wrong (D-144).
```

### SYS-185 No collision shown

The system shall stop the playback of a situation before two road users touch, and mark the conflict between them.

```req
id: SYS-185
title: No collision shown
type: constraint
status: approved
priority: must
phase: pilot
parents: STK-065, STK-023
sources: D-144
verification: test
rationale: Learners from age 15 use the app (STK-023), and a near miss teaches as well as a crash, without showing injury (D-144).
```

### SYS-186 Explanation of a situation

After each situation, the system shall explain why the right action is right, with the provision that it is based on.

```req
id: SYS-186
title: Explanation of a situation
type: functional
status: approved
priority: must
phase: pilot
parents: STK-065, STK-004
sources: D-144
verification: test
rationale: As for questions, every explanation cites its source (STK-004).
```

### SYS-187 Variant of a situation

After a situation, the system shall offer a variant of it in which the same rule applies with other details: mirrored, with other road users or in other light.

```req
id: SYS-187
title: Variant of a situation
type: functional
status: approved
priority: should
phase: pilot
parents: STK-065
sources: D-144
verification: test
rationale: A variant shows whether the learner understood the rule or remembered the picture (D-144).
```

### SYS-188 Right-of-way rule check

The system shall give the learner only right-of-way situations and variants whose order agrees with the order that the package's right-of-way rules give for their road users, signs and signals.

```req
id: SYS-188
title: Right-of-way rule check
type: constraint
status: approved
priority: must
phase: pilot
parents: STK-065, STK-032
sources: D-144, D-037
verification: test
rationale: A wrong order would teach a wrong rule. A check against the rules covers every variant, which a review of samples cannot (D-144).
```

### SYS-189 Situations in practice

The system shall include the traffic situations of a knowledge point in the practice of that knowledge point.

```req
id: SYS-189
title: Situations in practice
type: functional
status: approved
priority: must
phase: pilot
parents: STK-065, STK-006
sources: D-144
verification: test
rationale: Situations belong to the learning and not to a separate game, so they come among the questions of their knowledge point (D-144).
```

### SYS-190 Situation results

The system shall count the result of each traffic situation in the mastery estimate of the situation's knowledge point.

```req
id: SYS-190
title: Situation results
type: functional
status: approved
priority: should
phase: pilot
parents: STK-065, STK-006
sources: D-144
verification: test
rationale: A situation shows what the learner knows, so it steers the adaptive practice as an answer does (SYS-020).
```

### SYS-191 Situation from an explanation

The system shall let the learner open, from the explanation of a question, a traffic situation of the question's knowledge point when the package has one.

```req
id: SYS-191
title: Situation from an explanation
type: functional
status: approved
priority: should
phase: pilot
parents: STK-065
sources: D-144
verification: test
rationale: The learner sees the rule of the question happen at the moment it matters (D-144).
```

### SYS-192 Situation of the day

The system shall offer the learner one traffic situation each day on the home screen, chosen first from the situations of the package that the learner has not solved.

```req
id: SYS-192
title: Situation of the day
type: functional
status: approved
priority: should
phase: pilot
parents: STK-065
sources: D-146
verification: test
rationale: A short daily situation brings the learner back, and shows the simulator to a learner who has not met it yet (D-146).
```

### SYS-193 Situations without the picture

The system shall describe each situation of the pilot's kinds in text that a screen reader reads, and let the learner make each of its choices from a list.

```req
id: SYS-193
title: Situations without the picture
type: functional
status: approved
priority: must
phase: pilot
parents: STK-065, STK-019
sources: D-024, D-144
verification: test
rationale: WCAG 2.2 AA (D-024): a learner who cannot see the scene, or cannot tap a moving road user, can still solve every situation of the pilot's kinds, which need no timing.
```

### SYS-194 Situations with reduced motion

When the device asks for reduced motion, the system shall show each traffic situation as still frames that the learner steps through.

```req
id: SYS-194
title: Situations with reduced motion
type: functional
status: approved
priority: must
phase: pilot
parents: STK-065, STK-019
sources: D-024
verification: test
rationale: Moving scenes can cause discomfort, and still frames keep the content, as the launch screen does without motion (D-132).
```

### SYS-195 Smooth playback

The system shall play traffic situations with a frame time of at most 17 ms for 95 % of the frames on the reference Android device.

```req
id: SYS-195
title: Smooth playback
type: quality
status: approved
priority: should
phase: pilot
parents: STK-065, STK-056
sources: D-144
verification: test
rationale: At 60 frames per second a scene moves smoothly, and a scene that stutters breaks the sense of driving. The reference devices are in syrs.md section 5.
```

### SYS-196 Hazard to tap

In a hazard situation, the system shall play the scene without stopping and score the learner's tap by how soon after the hazard begins it comes, within the hazard's window.

```req
id: SYS-196
title: Hazard to tap
type: functional
status: approved
priority: should
phase: launch
parents: STK-066
sources: D-144
verification: test
rationale: Early detection is what hazard perception measures (D-144). The timing is essential to the exercise, so WCAG 2.2 does not require an untimed form of it (criterion 2.2.1, essential exception).
```

### SYS-197 Risks in a still scene

In a risk situation, the system shall let the learner mark the hazards in a still scene, and then show the hazards that the learner did not mark.

```req
id: SYS-197
title: Risks in a still scene
type: functional
status: approved
priority: should
phase: launch
parents: STK-066
sources: D-144
verification: test
rationale: Finding every risk in a scene trains the scanning of the road that hazard perception needs, without time pressure (D-144).
```

### SYS-236 From above first

The system shall show each traffic situation from above until the learner chooses another view.

```req
id: SYS-236
title: From above first
type: functional
status: approved
priority: must
phase: pilot
parents: STK-065
sources: D-209, D-210
verification: test
rationale: From above the learner sees everyone who takes part (D-209), and the PO asked for this view first after trying the playable page (D-210). A phone that cannot draw the scene shows the flat view from above.
```

### SYS-237 Every allowed order

When the right-of-way rules let two road users drive at the same time, the system shall accept every order that the rules allow.

```req
id: SYS-237
title: Every allowed order
type: functional
status: approved
priority: must
phase: pilot
parents: STK-065
sources: D-209
verification: test
rationale: A learner who gives an allowed order knows the rule, so the answer is right (D-209).
```

### SYS-238 The question before the distance

In a stopping-distance situation, the system shall first ask the learner whether the vehicle stops before the obstacle.

```req
id: SYS-238
title: The question before the distance
type: functional
status: approved
priority: must
phase: pilot
parents: STK-065
sources: D-209
verification: test
rationale: The answer gives a result to count (SYS-190), and after it the learner can change the speed, the road, the light and the driver (SYS-183, D-209).
```

### SYS-239 Rounds of situations

When the learner starts a kind of traffic situation, the system shall give a round of five situations.

```req
id: SYS-239
title: Rounds of situations
type: functional
status: approved
priority: should
phase: pilot
parents: STK-065
sources: D-209
verification: test
rationale: A round has an end, so that the learner knows how long it takes (D-209).
```

### SYS-240 A missed rule comes back

When the learner misses the rule of a situation in a round, the system shall give a variant of that situation later in the same round.

```req
id: SYS-240
title: A missed rule comes back
type: functional
status: approved
priority: should
phase: pilot
parents: STK-065
sources: D-209
verification: test
rationale: A missed rule comes back in a new picture while it is fresh, as a missed sign does in Vägmärken (D-209).
```

### SYS-241 Explaining situation

The system shall explain how a place in traffic works as a scene in steps, with one sentence and its provision for each step.

```req
id: SYS-241
title: Explaining situation
type: functional
status: approved
priority: should
phase: pilot
parents: STK-065, STK-070
sources: D-209
verification: test
rationale: A question such as how a roundabout works has no single right answer to choose. The learner first sees it done right (D-209).
```

### SYS-242 The learner drives

After an explaining situation, the system shall let the learner drive through the same place and name the rule that was broken when the learner breaks one.

```req
id: SYS-242
title: The learner drives
type: functional
status: approved
priority: should
phase: pilot
parents: STK-065, STK-070
sources: D-209
verification: test
rationale: Doing it right shows that the learner has understood what the scene explained. The car steers itself, and the learner only drives and brakes, so the rule is what is trained and not the steering.
```

### SYS-243 Choice of view

The system shall let the learner change the view of a traffic situation between above, behind the car and the driver's seat.

```req
id: SYS-243
title: Choice of view
type: functional
status: approved
priority: should
phase: pilot
parents: STK-065
sources: D-209, D-210
verification: test
rationale: The same moment looks different from the seat, and the learner chooses what to look at (D-209).
```

### SYS-244 Light and weather

The system shall draw each traffic situation in the light and the weather that its description gives: daylight, dusk or darkness, and dry weather, rain, snow or fog.

```req
id: SYS-244
title: Light and weather
type: functional
status: approved
priority: should
phase: pilot
parents: STK-065
sources: D-209
verification: test
rationale: The PO wants scenes that feel like real life (D-209), and the way to a stop, the lights and the distance to see depend on both.
```

### SYS-245 Question to the simulator

The system shall let the learner ask, in their own words, for a traffic situation that shows how something works in traffic.

```req
id: SYS-245
title: Question to the simulator
type: functional
status: approved
priority: should
phase: pilot
parents: STK-070
sources: D-209
verification: test
rationale: The learner's own words, because a list never has every question (D-209).
```

### SYS-246 Checked situations first

When a published situation answers the learner's question, the system shall offer that situation before it makes a new scene.

```req
id: SYS-246
title: Checked situations first
type: functional
status: approved
priority: should
phase: pilot
parents: STK-070
sources: D-039, D-210, D-211
verification: test
rationale: A published situation is checked, works offline and costs nothing, so it goes first and is not one of the new scenes that SYS-247 limits. It is offered and does not play by itself, because only the learner knows whether it answers the question.
```

### SYS-247 Daily limit of new scenes

The system shall limit each learner to a number of new scenes per day set by the business owner, with a default of 5.

```req
id: SYS-247
title: Daily limit of new scenes
type: functional
status: approved
priority: must
phase: pilot
parents: STK-070, STK-055
sources: D-042, D-209
verification: test
rationale: The PO named the number (D-209). A limit shares the monthly cap fairly, as for the coach (SYS-037, SYS-038).
```

### SYS-248 New scene checked

The system shall show a new scene only when a run of the whole scene by the package's right-of-way rules ends without two road users touching.

```req
id: SYS-248
title: New scene checked
type: constraint
status: approved
priority: must
phase: pilot
parents: STK-070, STK-032
sources: D-144, D-209
verification: test
rationale: A language model can be wrong about who drives first. The rules decide it, and a scene that breaks them never reaches the learner (SYS-188).
```

### SYS-249 When no scene can be made

When the system cannot make a scene that passes its check, it shall say so and offer the published situation that is nearest to the question.

```req
id: SYS-249
title: When no scene can be made
type: functional
status: approved
priority: must
phase: pilot
parents: STK-070
sources: D-209
verification: test
rationale: An honest no is better than a scene that teaches something wrong, and the learner still gets something to see.
```

### SYS-250 Situations on a way

The system shall make traffic situations of the places on the way between a start and a destination that the learner writes.

```req
id: SYS-250
title: Situations on a way
type: functional
status: draft
priority: should
phase: pilot
parents: STK-071
sources: D-147, D-209
verification: test
rationale: The learner writes as in a GPS (D-209). The way is gone through before a drive and never during it, because a driver may not hold a phone (trafikförordningen 4 kap. 10 e §).
```

### SYS-251 Places as the road data has them

A traffic situation of a place on the learner's way shall have the lanes, the crossings, the right of way and the speed limit that the public road data gives for the place.

```req
id: SYS-251
title: Places as the road data has them
type: functional
status: draft
priority: should
phase: pilot
parents: STK-071
sources: D-147, D-209
verification: test
rationale: A place that differs from the street would teach the learner something wrong about it.
```

### SYS-252 The sign on the spot

With each way, the system shall tell the learner that the signs on the spot rule over the map.

```req
id: SYS-252
title: The sign on the spot
type: functional
status: draft
priority: must
phase: pilot
parents: STK-071
sources: D-147
verification: test
rationale: Road data can be old, and a road work changes a place in a day (D-147).
```

### SYS-253 No addresses kept

The system shall delete the start and the destination that the learner writes as soon as it has found the way.

```req
id: SYS-253
title: No addresses kept
type: constraint
status: draft
priority: must
phase: pilot
parents: STK-071, STK-057
sources: D-147, D-209
verification: test
rationale: An address can be the learner's home or school, and the simulator needs only the places on the way.
```

### SYS-254 The chosen view stays

When the learner has chosen a view, the system shall show the next traffic situations in that view.

```req
id: SYS-254
title: The chosen view stays
type: functional
status: approved
priority: should
phase: pilot
parents: STK-065
sources: D-210
verification: test
rationale: A learner who wants to sit in the car should not have to choose it every time.
```

### SYS-255 Where a driver looks

In the view from the driver's seat, the system shall turn the view towards the road users that the learner has to yield to.

```req
id: SYS-255
title: Where a driver looks
type: functional
status: approved
priority: should
phase: pilot
parents: STK-065
sources: D-210
verification: test
rationale: The PO wants to see more to the left in the car, as when a driver turns the head to see whether the road is free (D-210).
```

### SYS-256 Look around

In the view from the driver's seat, the system shall let the learner turn the view to both sides.

```req
id: SYS-256
title: Look around
type: functional
status: approved
priority: should
phase: pilot
parents: STK-065
sources: D-210
verification: test
rationale: A driver looks where the driver wants to, and a learner who has to look for the traffic trains more than one who is shown it.
```

### SYS-257 Traffic to wait for

When the learner drives through a place, the system shall send road users that the learner has to yield to.

```req
id: SYS-257
title: Traffic to wait for
type: functional
status: approved
priority: must
phase: pilot
parents: STK-065, STK-070
sources: D-210
verification: test
rationale: The PO wants more traffic when the learner drives (D-210). Without anyone to wait for, the rule is never tried.
```

### SYS-258 A way on

When the learner drives and yields as the right-of-way rules say, the system shall give the learner room to drive on within 15 seconds at the line.

```req
id: SYS-258
title: A way on
type: functional
status: approved
priority: must
phase: pilot
parents: STK-065, STK-070
sources: D-210
verification: test
rationale: The learner who decides right has to be able to drive on (D-210). In the playable page a careful driver waits 2.5 to 12 seconds.
```

### SYS-259 Another traffic each time

When the learner drives through the same place again, the system shall give other traffic than the time before.

```req
id: SYS-259
title: Another traffic each time
type: functional
status: approved
priority: should
phase: pilot
parents: STK-065, STK-070
sources: D-210
verification: test
rationale: The learner should decide from what comes, and not remember when to drive.
```

### SYS-260 A learner's own scenes

The system shall let the learner play each scene that it has made for the learner again, without counting it against the daily limit of new scenes.

```req
id: SYS-260
title: A learner's own scenes
type: functional
status: approved
priority: should
phase: pilot
parents: STK-070
sources: D-210
verification: test
rationale: A scene that has been made and checked costs nothing to play again, and a rule sticks when the learner comes back to it.
```

### SYS-261 Free question to the simulator

The free tier of each package shall let the learner ask the simulator one question per day.

```req
id: SYS-261
title: Free question to the simulator
type: functional
status: approved
priority: should
phase: pilot
parents: STK-025, STK-070
sources: D-193
verification: test
rationale: The free version gives a taste of every part (D-193). One question a day shows what the simulator can do and keeps the cost of the learners who do not pay within the monthly cap (SYS-038).
```

### SYS-262 The learner decides by driving

In a decision situation, the system shall let the learner decide when the car drives, when it brakes and which turn signal it shows.

```req
id: SYS-262
title: The learner decides by driving
type: functional
status: approved
priority: must
phase: pilot
parents: STK-065
sources: D-212, D-213
verification: test
rationale: The learner does what a driver does, and the rule is what is trained, because the car follows its lane by itself (D-212). This takes the place of the choice from a list (SYS-182), which stays for the learner who uses a screen reader (SYS-193) or has asked for less motion (SYS-194) (D-213).
```

### SYS-263 Any exit

When the learner drives, the system shall ask the learner to take an exit, chosen among all the exits that the rules allow from the learner's road.

```req
id: SYS-263
title: Any exit
type: functional
status: approved
priority: must
phase: pilot
parents: STK-065, STK-070
sources: D-212
verification: test
rationale: The PO wants the teacher to ask for any exit (D-212). Another exit asks for another lane, another moment for the turn signal and another count, so the learner cannot learn one way by heart.
```

### SYS-264 The right lane

When the learner drives, the system shall tell the learner when the car is in a lane that the rules do not allow for the exit that was asked for.

```req
id: SYS-264
title: The right lane
type: functional
status: approved
priority: must
phase: pilot
parents: STK-065, STK-070
sources: D-212
verification: test
rationale: The PO wants the teacher to see how the learner places the car (D-212). A driver takes the lane that fits the way in good time before a crossing (trafikförordningen 3 kap. 25 §).
```

### SYS-265 Change of lanes

When the learner shows a turn signal towards the lane beside the car, the system shall move the car to that lane as soon as no road user is in the way.

```req
id: SYS-265
title: Change of lanes
type: functional
status: approved
priority: must
phase: pilot
parents: STK-065, STK-070
sources: D-212
verification: test
rationale: A change of lanes needs a signal, a look and room (trafikförordningen 3 kap. 43 § and 65 §, D-212). The car waits for the room, because no collision is shown (SYS-185), and the learner hears who is beside the car.
```

### SYS-266 A fault is a hindrance

When the learner drives, the system shall count a breach of the duty to give way only when another road user has to brake, stop or wait because of the learner.

```req
id: SYS-266
title: A fault is a hindrance
type: functional
status: approved
priority: must
phase: pilot
parents: STK-065, STK-070
sources: D-212
verification: test
rationale: The PO drove a little over the give-way line and was told that it was wrong, although nobody was hindered (D-212). The law asks the driver to drive on only when no danger or hindrance arises (trafikförordningen 3 kap. 5 §), and not to stand behind the line.
```

### SYS-267 Who stops the traffic

When the learner's car stands still without a reason in the way of others, the system shall tell the learner to drive on within 3 seconds.

```req
id: SYS-267
title: Who stops the traffic
type: functional
status: approved
priority: must
phase: pilot
parents: STK-065, STK-070
sources: D-212
verification: test
rationale: The PO stopped in the middle of a roundabout and nothing happened (D-212). A driver may not hinder others without a valid reason (trafikförordningen 3 kap. 16 §). The cars behind stop too, and one of them uses its horn.
```

### SYS-268 A word in time

When the learner has not yet done what the place asks for, the system shall say it in one sentence while there is still time to do it.

```req
id: SYS-268
title: A word in time
type: functional
status: approved
priority: must
phase: pilot
parents: STK-065, STK-070
sources: D-212
verification: test
rationale: A teacher in the seat beside says it before the mistake and not only after it (D-212).
```

### SYS-269 Help that fades

The system shall give less help in the drive after one without remarks, and more help in the drive after a fault.

```req
id: SYS-269
title: Help that fades
type: functional
status: approved
priority: should
phase: pilot
parents: STK-065, STK-006
sources: D-212
verification: test
rationale: First the teacher says everything before it comes, then only what the learner forgets, and at last almost nothing, as on the way to the driving test.
```

### SYS-270 The moment again

After a drive, the system shall let the learner see again each moment that a remark is about.

```req
id: SYS-270
title: The moment again
type: functional
status: approved
priority: should
phase: pilot
parents: STK-065
sources: D-212
verification: test
rationale: The learner sees what the teacher saw, from above and slowly, with a mark on the road user that it is about. An explanation of a mistake that cannot be seen is hard to believe.
```

### SYS-271 The teacher is heard

When the learner drives, the system shall read aloud what the teacher says in the languages that the device has a voice for.

```req
id: SYS-271
title: The teacher is heard
type: functional
status: approved
priority: should
phase: pilot
parents: STK-065, STK-016
sources: D-212
verification: test
rationale: A driver looks at the traffic and not at a text. The voice is the device's own and costs nothing, every sentence is written too, and one button turns the sound off.
```

### SYS-272 The same pace on every device

The system shall let time in a traffic situation pass at the same rate on every device and with every use of the controls.

```req
id: SYS-272
title: The same pace on every device
type: quality
status: approved
priority: must
phase: pilot
parents: STK-065
sources: D-212
verification: test
rationale: The PO saw the others drive faster while the pedal was held (D-212). The learner judges a gap by the speed of the others, so a wrong pace teaches a wrong gap.
```

### SYS-273 The traffic waits for the start

When a drive opens, the system shall hold the traffic still until the learner drives off.

```req
id: SYS-273
title: The traffic waits for the start
type: functional
status: approved
priority: must
phase: pilot
parents: STK-065
sources: D-212
verification: test
rationale: The learner has time to hear what the teacher asks for and to look at the place first.
```

### SYS-274 Rules to practise

The car B package shall hold at least one traffic situation for each traffic rule that the list of the simulator's rules marks for the pilot.

```req
id: SYS-274
title: Rules to practise
type: functional
status: approved
priority: should
phase: pilot
parents: STK-065
sources: D-212
verification: inspection
rationale: The PO's goal is to practise as many of the traffic rules as possible (D-212). The list is [simulator-rules.md](simulator-rules.md), and SYS-204 says how many situations the pilot has.
```

### SYS-275 The order from every view

In a right-of-way situation, the system shall let the learner give each road user its place in the order from every view.

```req
id: SYS-275
title: The order from every view
type: functional
status: approved
priority: must
phase: pilot
parents: STK-065
sources: D-213
verification: test
rationale: From behind the car and from the driver's seat, most of the road users stand outside the picture. Without a way to reach them there, the learner could answer only from above (D-213).
```

### SYS-276 The learner's light and weather

The system shall let the learner change the light and the weather of a traffic situation in which the question is not about them.

```req
id: SYS-276
title: The learner's light and weather
type: functional
status: approved
priority: should
phase: pilot
parents: STK-065
sources: D-210, D-213
verification: test
rationale: The PO asked for snow, rain and night in the scenes (D-210) and approved the sheet Ljus och väder with the design of S36 (D-213). The same rule holds in every weather, and the learner sees how it looks.
```

## 9. Moments, checks and the plan

The theory of a package is divided into moments. Each moment has a lesson in the book (SYS-043) and a check, and the plan leads the learner through the moments to provklar (D-151, D-152, D-154, D-155). The plan follower tells the learner every day whether the plan holds (D-165).

### SYS-205 Moments

The system shall divide the theory of each package into moments, each of which belongs to one test area.

```req
id: SYS-205
title: Moments
type: functional
status: approved
priority: must
phase: pilot
parents: STK-011, STK-012
sources: D-151
verification: test
rationale: A moment is what a learner studies at one time: one topic of one test area, with the knowledge points that its questions test. The plan and the book are made of moments (D-151, D-154). The course plan for B calls its four parts moments, and a moment of Teoriproffs is one topic under one of them.
```

### SYS-206 Course plan covered

Every goal of the authority's course plan for the package's licence shall be covered by at least one moment of the package.

```req
id: SYS-206
title: Course plan covered
type: quality
status: approved
priority: must
phase: pilot
parents: STK-069
sources: D-151
verification: test
rationale: For car B, the course plan is Transportstyrelsen's TSFS 2011:20, whose chapters 2 to 5 set the goals of its four moments. A content check proves the coverage before each release (D-151).
```

### SYS-207 The plan moment by moment

The system shall show the learner the plan as the package's moments in the plan's order, with the state of each moment and the moment of now.

```req
id: SYS-207
title: The plan moment by moment
type: functional
status: approved
priority: must
phase: pilot
parents: STK-012
sources: D-148, D-153, D-155
verification: test
rationale: Din plan shows the road to provklar and where the learner stands on it (D-148). The plan's order starts with what a beginner needs first and mixes the test areas, so that practice stays varied (D-009), and once the learner has answered, the weakest test area comes first (D-153, D-155).
```

### SYS-208 Check of a moment

The system shall end the lesson of each moment with a check of three to five questions about the lesson.

```req
id: SYS-208
title: Check of a moment
type: functional
status: approved
priority: must
phase: pilot
parents: STK-068
sources: D-152
verification: test
rationale: A few questions show that the learner has read and understood the lesson (D-152). They are no part of the question bank, so the practice and the exams stay as they are.
```

### SYS-209 State of a moment

The system shall give each moment one of four states from the learner's latest check of it: understood, partly understood, not understood or not done.

```req
id: SYS-209
title: State of a moment
type: functional
status: approved
priority: must
phase: pilot
parents: STK-068
sources: D-152, D-155
verification: test
rationale: The state shows the learner and the plan what is understood (D-152). A moment is not done until its first check. The app shows each state in a colour of its own, green, orange, red or the colour of a moment not done, and never by the colour alone (SYS-062).
```

### SYS-210 Check without the lesson

The system shall let the learner take the check of a moment without first opening its lesson.

```req
id: SYS-210
title: Check without the lesson
type: functional
status: approved
priority: should
phase: pilot
parents: STK-068, STK-012
sources: D-155
verification: test
rationale: A learner who already knows a moment shows it in a minute and goes on, so the plan spends the learner's time on what they do not know yet (D-155).
```

### SYS-211 Next step

The system shall propose one next step to the learner from the plan.

```req
id: SYS-211
title: Next step
type: functional
status: approved
priority: must
phase: pilot
parents: STK-012, STK-006
sources: D-148, D-153, D-155
verification: test
rationale: Home shows the next step with Börja, so the learner never has to choose (D-148). The approved chart of the next step sets the cases: a warm-up on the test day and after a break, whole exams and their mistakes near the test, and otherwise the moment of now (D-153, D-155).
```

### SYS-212 Reason for the next step

The system shall show the reason for each next step that it proposes.

```req
id: SYS-212
title: Reason for the next step
type: functional
status: approved
priority: should
phase: pilot
parents: STK-012
sources: D-155
verification: test
rationale: A learner follows a plan that they understand, and the reason shows that the plan is made for them, such as "Du kan svaret, men inte regeln än." (D-155).
```

### SYS-213 Forecast of provklar

The system shall forecast the day on which the learner will be provklar at the pace of the learner's last 14 days.

```req
id: SYS-213
title: Forecast of provklar
type: functional
status: deprecated
priority: should
phase: pilot
parents: STK-012, STK-008
sources: D-153, D-155, D-167
verification: test
rationale: The forecast, such as "Provklar runt 20 januari", told the learner whether the pace was enough for the test date (D-153, D-155). Deprecated by D-167: the plan says what holds now and never forecasts, because a simulated forecast was right to within 7 days for only a quarter to a third of the learners.
```

### SYS-214 Likely score

Once the learner has given at least 20 answers to questions of the package, the system shall show the learner's likely score in an exam simulation with the range in which the score falls with 80 % probability.

```req
id: SYS-214
title: Likely score
type: functional
status: approved
priority: should
phase: pilot
parents: STK-008
sources: D-153, D-155, D-201
verification: analysis
rationale: A score such as "47 av 65" next to the pass mark says more to a learner than a probability. The range keeps the score honest while it rests on few answers, so it can show from the 20th answer, as Home's approved design says: "Din första bild kommer efter 20 frågor." (D-153, D-155). The readiness estimate keeps its own minimum (SYS-026).
```

### SYS-227 Likely score over time

The system shall show how the learner's likely score has changed against the pass mark from the day of the learner's 20th answer to today.

```req
id: SYS-227
title: Likely score over time
type: functional
status: approved
priority: should
phase: pilot
parents: STK-008, STK-009
sources: D-199, D-167, D-201
verification: test
rationale: The learner sees that practice moves the score, which keeps a learner going. The past is a fact, so the picture ends today and never forecasts (D-167).
```

### SYS-229 Pages follow the study

Every page that shows the learner's study shall show each answer, exam simulation, check, lesson and round of road signs of the learner as soon as the page comes into view.

```req
id: SYS-229
title: Pages follow the study
type: functional
status: approved
priority: must
phase: pilot
parents: STK-009
sources: D-201
verification: test
rationale: The PO on 2026-12-24: the app shall be dynamic and adaptive, and react to everything that happens in it. A number that stands still after more practice tells the learner that the practice did not count.
```

### SYS-215 Sources in a lesson

Every paragraph of a published lesson shall reference at least one source: a provision, the course plan or a publication of an authority.

```req
id: SYS-215
title: Sources in a lesson
type: quality
status: approved
priority: must
phase: pilot
parents: STK-011
sources: D-037, D-152
verification: test
rationale: Each fact of a lesson can be checked, as the facts of the questions can (SYS-009, D-037). The lessons are written in Teoriproffs' own words from the law and the course plan, and never from a competitor's book (D-152).
```

### SYS-216 Practice of a moment

The system shall let the learner practise the questions of one moment.

```req
id: SYS-216
title: Practice of a moment
type: functional
status: approved
priority: should
phase: pilot
parents: STK-001, STK-012
sources: D-155
verification: test
rationale: After the check, the questions of the moment train what the lesson taught, in the form of the test (D-155).
```

### SYS-217 First result

When the learner has given 20 answers to questions of the package for the first time, the system shall show the learner where they stand: the likely score with its range against the pass mark, how the learner does in each test area, the rules to understand and the plan to the test day.

```req
id: SYS-217
title: First result
type: functional
status: approved
priority: should
phase: pilot
parents: STK-008, STK-012
sources: D-153, D-155, D-201
verification: test
rationale: "Här står du" gives every learner a first picture after the first session, free, as the approved chart of the next step says (D-153). The pilot takes no payments, so no offer follows it (D-145).
```

### SYS-218 Warm-up

The system shall propose as the next step a warm-up of questions that the learner knows, on the planned test day and after a break of 14 days or more.

```req
id: SYS-218
title: Warm-up
type: functional
status: approved
priority: should
phase: pilot
parents: STK-012, STK-006
sources: D-153, D-155
verification: test
rationale: On the test day, new questions only make the learner unsure, and after a break, questions that the learner knew bring them back, as the approved chart of the next step says (D-153).
```

### SYS-220 Plan from the learner's data

After each step that the learner takes, wherever the learner took it, the system shall plan the learner's next steps again from all of the learner's answers, with the learner's weak spots before new moments.

```req
id: SYS-220
title: Plan from the learner's data
type: functional
status: approved
priority: should
phase: pilot
parents: STK-012
sources: D-165, D-167
verification: test
rationale: A plan without a follower is only a list (D-165). The plan is dynamic: whatever the learner does gives data, and the plan guides the learner to their weak spots. It says what holds now, in facts and never as pressure, never forecasts or guesses when the learner will be ready, and never advises the learner against taking the test (D-167).
```

### SYS-221 Moving the test

When the planned test date would need more than 120 minutes of study a day, the system shall suggest once for each planned test date that the learner moves the test to the day of the forecast of provklar or later.

```req
id: SYS-221
title: Moving the test
type: functional
status: deprecated
priority: should
phase: pilot
parents: STK-012
sources: D-165, D-167
verification: test
rationale: A learner who cannot be ready in time does better to move the test than to fail it, and the forecast said when the learner could be ready (D-165). Deprecated by D-167: the plan never forecasts and never advises the learner against taking the test. The idea waits on the shelf until there is a good engine for it (WP-144).
```

### SYS-222 Booking the test

For a learner without a planned test date, the system shall suggest booking the test when the learner is provklar.

```req
id: SYS-222
title: Booking the test
type: functional
status: approved
priority: should
phase: pilot
parents: STK-012
sources: D-165, D-167
verification: test
rationale: A learner without a test date does not know when to book (D-165). Provklar is a fact of now: the learner would pass 9 times in 10, so it is time to book, without a forecast (D-167).
```

### SYS-223 Study time by part

The system shall show the learner the study time of each of the last 7 days, and of the weeks before them, split by the part of the app in which the learner studied.

```req
id: SYS-223
title: Study time by part
type: functional
status: approved
priority: should
phase: pilot
parents: STK-012
sources: D-165
verification: test
rationale: The PO asked that the learner sees how active they are, and in which parts of the app they spend their time (D-165).
```

### SYS-224 Plan reaches provklar

Of simulated learners who take today's session on every day before a planned test date between 21 and 90 days ahead, at least 90 % shall be provklar on the planned test day, evaluated on 1,000 simulated learners for each of the three levels of SYS-179.

```req
id: SYS-224
title: Plan reaches provklar
type: quality
status: approved
priority: should
phase: pilot
parents: STK-012
sources: D-165, D-167
verification: analysis
rationale: STK-012 promises a daily plan that leads to readiness by the test date. The simulation tests the plan's rules on synthetic learners and a synthetic bank before the code, and again on the real bank, and its numbers are no promise to a learner (D-167). A test sooner than 3 weeks leaves a beginner too little time in the simulation, so those learners are reported without a target, and the plan never tells a learner that the time is too short (D-167). In the pilot, provklar is compared with the results that learners report (SYS-052).
```

### SYS-225 Forecast accuracy

For simulated learners who become provklar, the forecast of provklar made 14 days before they become provklar shall be within 7 days of that day for at least 80 % of them, evaluated on 1,000 simulated learners for each of the three levels of SYS-179.

```req
id: SYS-225
title: Forecast accuracy
type: quality
status: deprecated
priority: should
phase: pilot
parents: STK-012, STK-008
sources: D-165, D-167
verification: analysis
rationale: Din plan said "Provklar runt 20 januari", and the learner booked the test from it (SYS-222), so the date had to hold (D-165). Deprecated by D-167: in the simulation the forecast held for only a quarter to a third of the learners, and the plan no longer forecasts.
```

## Change log

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-12-05 | First version with SYS-001 to SYS-052, approved by the PO's merge. |
| 1.1 | 2026-12-16 | Change request for D-134: SYS-018 applies to the full car B exam simulation. The free exam simulation has its own extended limits (SYS-176). |
| 1.2 | 2026-12-18 | Change request for D-140: SYS-179 suggests where a learner starts practising from the level that the learner gave. |
| 1.3 | 2026-12-20 | Change request for D-144 and D-146: section 8 adds the traffic situations, SYS-180 to SYS-197. The pilot gets the right-of-way order, the decision and the stopping distance, and the launch gets the hazard to tap and the risks to find. SYS-198 and SYS-199 name the misunderstandings that wrong answers show, from the launch. SYS-200 and SYS-201 give the coach a simpler explanation and a link to a situation. SYS-043 makes the theory lessons with animated scenes, SYS-044 links a question to its lesson, and SYS-202 reads the lessons aloud. |
| 1.4 | 2026-12-20 | Change request for the plan (D-151 to D-155): section 9 adds the moments (SYS-205) and their coverage of the course plan (SYS-206), the plan moment by moment (SYS-207), the check of a moment and its state (SYS-208 to SYS-210), the next step and its reason (SYS-211, SYS-212), the forecast of provklar (SYS-213), the likely score (SYS-214), the sources of a lesson (SYS-215), the practice of a moment (SYS-216), the first result (SYS-217) and the warm-up (SYS-218), as the approved chart of the next step has them. SYS-043, SYS-044, SYS-045, SYS-052 and SYS-202 move from the launch to the pilot, and SYS-043 makes the lessons a book with one lesson for each moment. SYS-179 starts a beginner with the plan's first moment. |
| 1.5 | 2026-12-21 | Change request for the plan follower (D-165): SYS-220 tells the learner every day whether the plan holds, SYS-221 suggests moving a test that cannot be made, SYS-222 suggests booking the test, SYS-223 shows the study time by part, and SYS-224 and SYS-225 set how the plan and its forecast are validated. SYS-046, the study reminders, moves from the launch to the pilot and from could to should. |
| 1.6 | 2026-12-21 | Change request for the design of S32 (D-166): the rationale of SYS-046 says that the learner is asked about the reminders the first time that today's session is done, instead of the first time that the learner reaches the daily goal. |
| 1.7 | 2026-12-21 | Change request for D-167: the plan follows the learner's data and never forecasts. SYS-213, the forecast of provklar, SYS-221, moving the test, and SYS-225, the forecast's accuracy, are deprecated. SYS-220 plans the next steps again from all of the learner's answers after each step, with the weak spots before new moments, SYS-222 suggests booking the test once the learner is provklar, and SYS-224 sets its target for the learners whose test is 21 days away or more. |
| 1.8 | 2026-12-24 | D-198: the name is Teoriproffs in place of the working name. The state of a learner who would pass the test is named provklar. No requirement changes its meaning (WP-159). |
| 1.9 | 2026-12-24 | Change request for Framsteg (D-199, D-200): SYS-227 shows the likely score over time, and SYS-028 shows the expected share of right answers in place of the share of the latest answers, so that each test area has one figure. Both are in review until the PO has tested the page on the phone (WP-073). |
| 1.10 | 2026-12-24 | Change request for D-201 and D-202, after the PO's first test of Framsteg on the phone: SYS-228, new questions first in practice, and SYS-229, pages that follow the study. SYS-026, SYS-214, SYS-217 and SYS-227 count answers in place of different questions. They are in review until the PO has tested them on the phone (WP-073, WP-162). |
| 1.11 | 2026-12-24 | Change request for D-202: SYS-019 lets an exam simulation have a second question about a knowledge point when the new questions of the test area are about too few, because a new question goes before one that the learner has met. It is in review until the PO has tested it on the phone (WP-162). |
| 1.12 | 2026-12-24 | The PO approved Framsteg, the mix and the changed SYS-019 in chat: SYS-019, SYS-026, SYS-028, SYS-214, SYS-217 and SYS-227 to SYS-229 are approved (WP-073, WP-162). |
| 1.13 | 2026-12-26 | Change request for D-209: SYS-180 presents a situation in 3D, as the PO approved with the flow. Drafts, which wait for the PO: SYS-236 to SYS-240 for the changes that D-209 approved, SYS-241 to SYS-244 for explaining situations, the learner who drives, the views and the weather, SYS-245 to SYS-249 for a question to the simulator, and SYS-250 to SYS-253 for the learner's own road. After D-210 SYS-236 and SYS-243 say that a situation starts from above and that the learner chooses the view, and the drafts SYS-254 to SYS-259 follow, for the view that stays, the look to the side and the traffic when the learner drives. The design of S34 changes SYS-246, so that a published situation is offered and does not play by itself, and adds SYS-260 for the learner's own scenes and SYS-261 for the free question (WP-102). |
| 1.14 | 2026-12-26 | D-211: the PO approved the design of S34, and with it SYS-245 to SYS-249, SYS-260 and SYS-261 for the question to the simulator. The PO's merge baselines them. Change request for D-212: the drafts SYS-262 to SYS-274 for the teacher who sits beside the learner, for what counts as a fault, for the pace of the traffic, and for the rules to practise, which the new [simulator-rules.md](simulator-rules.md) lists. They wait for the design of S36, as SYS-236 to SYS-244 and SYS-254 to SYS-259 do. SYS-250 to SYS-253 wait for the design of the learner's own road (WP-102). |
| 1.15 | 2026-12-26 | D-213: the PO approved the design of S36 with the end of a round, and with it SYS-236 to SYS-244, SYS-254 to SYS-259 and SYS-262 to SYS-274. Change request in the same approval: the choice from a list in SYS-182 is for the learner who does not drive, and SYS-275 is new, for the order from every view. The PO's merge baselines them. SYS-250 to SYS-253 wait for the design of the learner's own road (WP-102). |
| 1.16 | 2026-12-26 | SYS-276 is new: the learner's own light and weather, which the approved design of S36 has (D-213) and no requirement had (WP-102). |
