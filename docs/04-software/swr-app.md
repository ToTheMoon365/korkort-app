---
id: SRS-001.APP
title: Software Requirements - Learner App (APP)
type: specification
part of: SRS-001
status: approved
version: 1.0
date: 2026-12-07
owner: Claude (senior systems engineer)
approver: Product Owner
---

# Software Requirements: Learner App (APP)

The learner app runs on iOS and Android and is built with Expo (ADR-002). All study logic runs on the device, on the local store, so study is fast and works offline (ADR-001, principle 1). Where a requirement says "the core", it is implemented in the shared domain core in `packages/core`, which the app uses (ADR-001, principle 7).

Definitions are in the [SyRS](../03-system/syrs.md), section 5, and the conventions in [srs.md](srs.md).

This file has 80 software requirements: 65 for the pilot, 14 for the launch and 1 for later.

## 1. Practice

### SWR-APP-001 Practice session scope

The app shall let the learner start a practice session in a package with a valid entitlement, with questions from all test areas or from one test area that the learner selects.

```req
id: SWR-APP-001
title: Practice session scope
type: functional
status: approved
priority: must
phase: pilot
parents: SYS-001
sources: ADR-001
verification: test
rationale: Learners practise either broadly or focus on one area.
```

### SWR-APP-002 Questions from the local store

The app shall draw practice questions only from the published questions of the package's newest content release stored on the device, without a network request.

```req
id: SWR-APP-002
title: Questions from the local store
type: constraint
status: approved
priority: must
phase: pilot
parents: SYS-001, SYS-131
sources: ADR-001
verification: test
rationale: Study logic runs on the device, which keeps study fast and offline (ADR-001, principle 1).
```

### SWR-APP-003 Question screen

The question screen shall show the question text, the question image when the question has one, and all answer options of the question, of which the learner can select exactly one.

```req
id: SWR-APP-003
title: Question screen
type: functional
status: approved
priority: must
phase: pilot
parents: SYS-002
verification: test
rationale: This matches the multiple-choice format of the Swedish theory test.
```

### SWR-APP-004 Image zoom

When the learner taps a question image, the app shall open it in full screen, where the learner can zoom it to at least three times its size and pan it.

```req
id: SWR-APP-004
title: Image zoom
type: functional
status: approved
priority: should
phase: pilot
parents: SYS-003
verification: test
rationale: Details such as distant signs or road markings decide many answers.
```

### SWR-APP-005 Feedback time

In practice mode, the app shall mark the chosen option as correct or incorrect and highlight the correct option within 300 ms at p95 of the learner's answer on the reference devices.

```req
id: SWR-APP-005
title: Feedback time
type: quality
status: approved
priority: must
phase: pilot
parents: SYS-004
verification: test
rationale: Feedback that arrives at once ties the result to the learner's reasoning.
```

### SWR-APP-006 Save a question

The app shall let the learner add the current question to the saved list of the package, or remove it, with one action on the question screen and on the explanation screen.

```req
id: SWR-APP-006
title: Save a question
type: functional
status: approved
priority: should
phase: pilot
parents: SYS-005
verification: test
rationale: Learners return to questions they find hard or interesting.
```

### SWR-APP-007 Practise saved questions

The app shall let the learner start a practice session that contains only the questions in the saved list of the package.

```req
id: SWR-APP-007
title: Practise saved questions
type: functional
status: approved
priority: should
phase: pilot
parents: SYS-005
verification: test
rationale: The saved list is only useful if it can be practised.
```

### SWR-APP-008 Practise mistakes

The app shall let the learner start a practice session that contains only the questions of the package whose most recent answer by the learner was wrong.

```req
id: SWR-APP-008
title: Practise mistakes
type: functional
status: approved
priority: must
phase: pilot
parents: SYS-006
verification: test
rationale: Targeted repetition of mistakes is the simplest form of adaptive practice.
```

## 2. Explanations and sources

### SWR-APP-009 Explanation for the chosen option

After each answer in practice mode, the app shall show the explanation of the option that the learner chose, in the content language shown.

```req
id: SWR-APP-009
title: Explanation for the chosen option
type: functional
status: approved
priority: must
phase: pilot
parents: SYS-007
verification: test
rationale: An explanation of the specific choice addresses the learner's actual misunderstanding.
```

### SWR-APP-010 Source with the explanation

The app shall show every source reference of the current question with its explanation, as the name of the statute, ordinance or regulation, its number and the section.

```req
id: SWR-APP-010
title: Source with the explanation
type: functional
status: approved
priority: must
phase: pilot
parents: SYS-010
verification: test
rationale: The learner sees why the answer is right, not only that it is right.
```

### SWR-APP-011 Provision wording

The app shall open the wording of a cited provision when the learner taps its source reference, from the package data on the device, also without a network connection.

```req
id: SWR-APP-011
title: Provision wording
type: functional
status: approved
priority: should
phase: pilot
parents: SYS-011
verification: test
rationale: Statutes and regulations are free to use and can be read offline.
```

## 3. Exam simulation

### SWR-APP-012 Exam assembly

The core shall assemble an exam simulation with exactly the number of questions per test area that the package's exam format defines, drawn from the package's published questions.

```req
id: SWR-APP-012
title: Exam assembly
type: functional
status: approved
priority: must
phase: pilot
parents: SYS-012
sources: ADR-001
verification: test
rationale: Each country and licence has its own format, and formats change.
```

### SWR-APP-013 Scored questions

The core shall mark as scored exactly the number of questions that the exam format defines as scored, chosen at random, without showing the learner which questions are scored.

```req
id: SWR-APP-013
title: Scored questions
type: functional
status: approved
priority: must
phase: pilot
parents: SYS-012
verification: test
rationale: The official test contains questions that are not scored, and the learner does not know which.
```

### SWR-APP-014 Pass mark

The core shall count an exam simulation as passed when the number of correct scored answers is at least the pass mark of the exam format.

```req
id: SWR-APP-014
title: Pass mark
type: functional
status: approved
priority: must
phase: pilot
parents: SYS-012
verification: test
rationale: The result must follow the authority's rule.
```

### SWR-APP-015 No feedback during the exam

During an exam simulation, the app shall not show whether any answer is correct, on any screen and through no sound or haptic signal, until the exam has been submitted or the time has run out.

```req
id: SWR-APP-015
title: No feedback during the exam
type: functional
status: approved
priority: must
phase: pilot
parents: SYS-014
verification: test
rationale: The official test gives no feedback during the test.
```

### SWR-APP-016 Remaining time

The app shall show the remaining time on every screen of an exam simulation, in minutes and seconds.

```req
id: SWR-APP-016
title: Remaining time
type: functional
status: approved
priority: must
phase: pilot
parents: SYS-015
verification: test
rationale: Learners must practise managing their time.
```

### SWR-APP-017 Submission at the time limit

The app shall submit an exam simulation with the answers given so far when its time limit is reached, measured from the start of the exam, also when the app was in the background or closed in the meantime.

```req
id: SWR-APP-017
title: Submission at the time limit
type: functional
status: approved
priority: must
phase: pilot
parents: SYS-015
verification: test
rationale: The time limit must hold even if the learner leaves the app.
```

### SWR-APP-018 Exam saved during the exam

The app shall store every answer of an ongoing exam simulation on the device when it is given, so that an exam in progress survives a restart of the app.

```req
id: SWR-APP-018
title: Exam saved during the exam
type: quality
status: approved
priority: must
phase: pilot
parents: SYS-015, SYS-016
verification: test
rationale: A crash or a phone call must not lose an exam.
```

### SWR-APP-019 Exam navigation

The app shall let the learner go to any question of an exam simulation from an overview that shows which questions are answered, and change any answer until submission.

```req
id: SWR-APP-019
title: Exam navigation
type: functional
status: approved
priority: must
phase: pilot
parents: SYS-016
verification: test
rationale: The official test allows it.
```

### SWR-APP-020 Exam result summary

After an exam simulation, the app shall show pass or fail, the number of correct scored answers together with the pass mark, and the share of correct answers per test area.

```req
id: SWR-APP-020
title: Exam result summary
type: functional
status: approved
priority: must
phase: pilot
parents: SYS-017
verification: test
rationale: The result tells the learner where to practise next.
```

### SWR-APP-021 Exam review

After an exam simulation, the app shall let the learner go through every question with the learner's answer, the correct answer and the explanation.

```req
id: SWR-APP-021
title: Exam review
type: functional
status: approved
priority: must
phase: pilot
parents: SYS-017
verification: test
rationale: Learners learn most from the questions they got wrong.
```

### SWR-APP-022 Extended time

Before an exam simulation in a package whose exam format lists extended time limits, the app shall let the learner choose the normal time limit or one of the extended limits, and shall run the exam with the chosen limit.

```req
id: SWR-APP-022
title: Extended time
type: functional
status: approved
priority: should
phase: pilot
parents: SYS-018
verification: test
rationale: Trafikverket offers adapted tests with extended time, for example for dyslexia.
```

### SWR-APP-023 One question per knowledge point

The core shall not select two questions with the same knowledge point for one exam simulation.

```req
id: SWR-APP-023
title: One question per knowledge point
type: functional
status: approved
priority: should
phase: pilot
parents: SYS-019
verification: test
rationale: Two questions about the same fact waste test coverage.
```

## 4. Adaptive practice and readiness

### SWR-APP-024 Mastery estimate

The core shall keep a mastery estimate between 0 and 1 for each question that the learner has answered, computed only from the learner's answer events for that question, so that a correct answer never lowers it and a wrong answer never raises it.

```req
id: SWR-APP-024
title: Mastery estimate
type: functional
status: approved
priority: must
phase: pilot
parents: SYS-020
verification: test
rationale: Adaptive selection and readiness both build on knowing what the learner has mastered.
```

### SWR-APP-025 Adaptive selection

In adaptive practice, the core shall select the next question from the questions due for repetition and the questions with a mastery estimate below a configured threshold, with a default of 0.8, whenever such questions are available, and from the other questions only when none are.

```req
id: SWR-APP-025
title: Adaptive selection
type: functional
status: approved
priority: must
phase: pilot
parents: SYS-021
sources: D-009
verification: test
rationale: Practice time goes to what the learner does not yet know.
```

### SWR-APP-026 Repetition after a correct answer

After a correct answer, the core shall schedule the question for repetition after a longer interval than the previous interval for that question.

```req
id: SWR-APP-026
title: Repetition after a correct answer
type: functional
status: approved
priority: must
phase: pilot
parents: SYS-022
verification: test
rationale: Spaced repetition counters forgetting.
```

### SWR-APP-027 Repetition after a wrong answer

After a wrong answer in adaptive practice, the core shall make the question due again after 20 further questions in the same session, or at the start of the next session if the session ends first.

```req
id: SWR-APP-027
title: Repetition after a wrong answer
type: functional
status: approved
priority: must
phase: pilot
parents: SYS-022, SYS-023
verification: test
rationale: Mistakes come back soon, without breaking the rule against immediate repeats.
```

### SWR-APP-028 No immediate repeats

In adaptive practice, the core shall not select a question that was shown among the previous 20 questions of the session, unless fewer than 20 questions are available in the session's scope.

```req
id: SWR-APP-028
title: No immediate repeats
type: functional
status: approved
priority: must
phase: pilot
parents: SYS-023
sources: D-009
verification: test
rationale: Repetitive questions are the PO's main complaint about existing apps (D-009).
```

### SWR-APP-029 Mark a guess

The app shall let the learner mark an answer as a guess on the question screen, and shall store the mark with the answer event.

```req
id: SWR-APP-029
title: Mark a guess
type: functional
status: approved
priority: should
phase: launch
parents: SYS-024
verification: test
rationale: Lucky guesses otherwise look like knowledge.
```

### SWR-APP-030 Weight of a guess

The core shall raise the mastery estimate less for a correct answer marked as a guess than for the same correct answer without the mark.

```req
id: SWR-APP-030
title: Weight of a guess
type: functional
status: approved
priority: should
phase: launch
parents: SYS-024
verification: test
rationale: A correct guess is weaker evidence of knowledge.
```

### SWR-APP-031 Readiness estimate

The core shall estimate the probability that the learner passes an exam assembled by the package's exam format, from the learner's mastery estimates and the results of the learner's exam simulations in the last 30 days.

```req
id: SWR-APP-031
title: Readiness estimate
type: functional
status: approved
priority: should
phase: pilot
parents: SYS-025
verification: test
rationale: Learners want to know when to book the test.
```

### SWR-APP-032 Readiness per test area

The core shall estimate, for each test area, the expected share of correct answers in an exam simulation, and the app shall show it next to the overall readiness estimate.

```req
id: SWR-APP-032
title: Readiness per test area
type: functional
status: approved
priority: should
phase: pilot
parents: SYS-025
verification: test
rationale: The learner sees which areas hold the result back.
```

### SWR-APP-033 Minimum data for readiness

The app shall show the readiness estimate only when the learner has answered at least 150 questions of the package, including at least 10 in each test area, and shall otherwise show how many more answers are needed.

```req
id: SWR-APP-033
title: Minimum data for readiness
type: functional
status: approved
priority: should
phase: pilot
parents: SYS-026
verification: test
rationale: An estimate based on too few answers would mislead the learner.
```

### SWR-APP-034 Progress per test area

For each test area, the app shall show the number of questions answered, the share of them whose most recent answer was correct, and the change in that share compared with 30 days earlier.

```req
id: SWR-APP-034
title: Progress per test area
type: functional
status: approved
priority: must
phase: pilot
parents: SYS-028
verification: test
rationale: Learners see where they improve and where they need more practice.
```

## 5. AI coach

### SWR-APP-035 Ask the coach

On the explanation of a practice question and in the review of an exam simulation, the app shall let the learner send the coach a free-text question of up to 500 characters about that question.

```req
id: SWR-APP-035
title: Ask the coach
type: functional
status: approved
priority: must
phase: pilot
parents: SYS-029
sources: ADR-005
verification: test
rationale: Learners can ask exactly what they do not understand.
```

### SWR-APP-036 Content language in coach requests

The app shall send the content language shown for the question with every coach question.

```req
id: SWR-APP-036
title: Content language in coach requests
type: functional
status: approved
priority: must
phase: pilot
parents: SYS-032
sources: ADR-005
verification: test
rationale: The coach answers in the language the learner studies in.
```

### SWR-APP-037 Streaming answer

The app shall show the coach's answer text as it arrives, starting with the first part received.

```req
id: SWR-APP-037
title: Streaming answer
type: functional
status: approved
priority: should
phase: pilot
parents: SYS-036
sources: ADR-005
verification: test
rationale: Showing text as it streams makes the coach feel immediate.
```

### SWR-APP-038 Cited provisions under the answer

The app shall show the provisions that a coach answer cites under the answer, and open the wording of each provision when the learner taps it.

```req
id: SWR-APP-038
title: Cited provisions under the answer
type: functional
status: approved
priority: must
phase: pilot
parents: SYS-030
sources: ADR-005
verification: test
rationale: The learner can check the answer against its source.
```

### SWR-APP-039 AI notice before the first question

Before the learner's first coach question, the app shall show a notice that the coach's answers are generated by AI, which the learner must acknowledge.

```req
id: SWR-APP-039
title: AI notice before the first question
type: functional
status: approved
priority: must
phase: pilot
parents: SYS-035
verification: test
rationale: The EU AI Act requires that people are told when they interact with an AI system.
```

### SWR-APP-040 AI label on every answer

The app shall show a label stating that the answer is generated by AI next to every coach answer.

```req
id: SWR-APP-040
title: AI label on every answer
type: functional
status: approved
priority: must
phase: pilot
parents: SYS-035
verification: test
rationale: The disclosure must stay visible with each answer.
```

### SWR-APP-041 Coach questions left

The app shall show the number of coach questions the learner has left today, and shall tell the learner when the daily limit is reached.

```req
id: SWR-APP-041
title: Coach questions left
type: functional
status: approved
priority: must
phase: pilot
parents: SYS-037
verification: test
rationale: The learner understands why the coach stops answering.
```

### SWR-APP-042 Coach unavailable

When a coach question fails because of the network, the gateway, the cost cap or the AI service, the app shall tell the learner that the coach is temporarily unavailable, and all other functions shall keep working.

```req
id: SWR-APP-042
title: Coach unavailable
type: functional
status: approved
priority: must
phase: pilot
parents: SYS-040
verification: test
rationale: An AI outage shall not stop core study (STK-047).
```

## 6. Study content

### SWR-APP-043 Road sign library

The app shall show all road signs of the package, grouped by sign category, each with its image, name and meaning in the content language shown.

```req
id: SWR-APP-043
title: Road sign library
type: functional
status: approved
priority: must
phase: pilot
parents: SYS-041
verification: test
rationale: Road signs are a core part of the test.
```

### SWR-APP-044 Sign to name practice

The app shall offer road sign practice in which the learner sees a sign and chooses its name among four names.

```req
id: SWR-APP-044
title: Sign to name practice
type: functional
status: approved
priority: should
phase: pilot
parents: SYS-042
verification: test
rationale: Learners must recognise signs.
```

### SWR-APP-045 Name to sign practice

The app shall offer road sign practice in which the learner sees a sign's name and chooses the sign among four signs.

```req
id: SWR-APP-045
title: Name to sign practice
type: functional
status: approved
priority: should
phase: pilot
parents: SYS-042
verification: test
rationale: Learners must also recall what a named sign looks like.
```

### SWR-APP-046 Correct sign after a mistake

After a wrong choice in road sign practice, the app shall show the correct sign together with its name and meaning.

```req
id: SWR-APP-046
title: Correct sign after a mistake
type: functional
status: approved
priority: should
phase: pilot
parents: SYS-042
verification: test
rationale: The learner learns from the mistake at once.
```

### SWR-APP-047 Theory sections

The app shall show the package's theory sections, grouped by test area, from the package data on the device.

```req
id: SWR-APP-047
title: Theory sections
type: functional
status: approved
priority: must
phase: launch
parents: SYS-043
sources: D-011
verification: test
rationale: Learners need theory to understand the questions.
```

### SWR-APP-048 From question to theory

When the current question is linked to a theory section, the app shall show a link to that section with the explanation and open the section with one tap.

```req
id: SWR-APP-048
title: From question to theory
type: functional
status: approved
priority: should
phase: launch
parents: SYS-044
verification: test
rationale: The learner reads the theory exactly where a question shows a gap.
```

### SWR-APP-049 Planned test date

The app shall let the learner set, change and remove a planned date for the official theory test.

```req
id: SWR-APP-049
title: Planned test date
type: functional
status: approved
priority: should
phase: launch
parents: SYS-045, SYS-052
verification: test
rationale: The study plan and the result prompt depend on the date.
```

### SWR-APP-050 Study plan

The core shall compute a daily study plan with the number of questions to practise each day until the planned test date, from the questions not yet answered and the questions due for repetition, and the app shall recompute the plan at the first start of each day.

```req
id: SWR-APP-050
title: Study plan
type: functional
status: approved
priority: should
phase: launch
parents: SYS-045
verification: test
rationale: A plan towards a date keeps learners active.
```

### SWR-APP-051 Study reminders

When the learner has turned on reminders and allowed notifications, the app shall schedule a local notification at the learner's chosen time on each day with a planned session, and shall cancel it for a day when the learner starts a session that day.

```req
id: SWR-APP-051
title: Study reminders
type: functional
status: approved
priority: could
phase: launch
parents: SYS-046
sources: ADR-009
verification: test
rationale: Reminders help learners keep to the plan, and local notifications need no push service (ADR-009).
```

### SWR-APP-052 Video media

The app shall play a video that is the media of a question or part of an explanation, with play, pause and full-screen controls.

```req
id: SWR-APP-052
title: Video media
type: functional
status: approved
priority: could
phase: later
parents: SYS-047
sources: D-011
verification: test
rationale: Video is deferred (D-011), but the app shall support it when the content has it.
```

## 7. Reports from learners

### SWR-APP-053 Error report from a question

The app shall let the learner report a suspected error from every question screen and explanation, with one category from a fixed list and an optional comment of up to 500 characters.

```req
id: SWR-APP-053
title: Error report from a question
type: functional
status: approved
priority: must
phase: pilot
parents: SYS-048
verification: test
rationale: Reports from learners find errors that verification missed.
```

### SWR-APP-054 Error report sent later when offline

The app shall store an error report on the device when there is no connection and send it with the next sync, together with the question ID, the content version and the content language shown.

```req
id: SWR-APP-054
title: Error report sent later when offline
type: functional
status: approved
priority: must
phase: pilot
parents: SYS-048
sources: ADR-001
verification: test
rationale: The report must point to the exact text the learner saw.
```

### SWR-APP-055 Resolution notice

At the first start after the API reports that an error the learner reported is resolved, the app shall show the learner a notice with the question and the outcome.

```req
id: SWR-APP-055
title: Resolution notice
type: functional
status: approved
priority: could
phase: launch
parents: SYS-050
sources: ADR-009
verification: test
rationale: Learners who see their reports acted on keep reporting. The notice needs no push service (ADR-009).
```

### SWR-APP-056 Official result report

The app shall let the learner report the date, the licence category, the attempt number and the result, pass or fail, of an official theory test, and shall send the report with the learner's readiness estimate on the test date.

```req
id: SWR-APP-056
title: Official result report
type: functional
status: approved
priority: must
phase: pilot
parents: SYS-051
sources: D-015
verification: test
rationale: The data measures BG-003, supports guarantee claims and calibrates the readiness estimate (SYS-027).
```

### SWR-APP-057 Result prompt

When the learner has set a planned test date, the app shall ask for the result of the official test at the first start after that date.

```req
id: SWR-APP-057
title: Result prompt
type: functional
status: approved
priority: should
phase: launch
parents: SYS-052
verification: test
rationale: Asking at the right time increases the number of reported results.
```

## 8. Languages

### SWR-APP-058 Interface language

The app shall show all interface texts in the interface language that the learner chooses among Swedish, English, Arabic and Somali, and shall start in the device language when it is one of them and in Swedish otherwise.

```req
id: SWR-APP-058
title: Interface language
type: functional
status: approved
priority: must
phase: pilot
parents: SYS-053
sources: D-007
verification: test
rationale: Learners study in the language they read best.
```

### SWR-APP-059 Complete interface translations

The app's build shall fail when an interface text lacks a translation in Swedish, English, Arabic or Somali, including every plural form of the language.

```req
id: SWR-APP-059
title: Complete interface translations
type: constraint
status: approved
priority: must
phase: pilot
parents: SYS-053
sources: D-007
verification: test
rationale: A missing text would show a key or another language to the learner.
```

### SWR-APP-060 Right-to-left interface

When Arabic is the interface language, the app shall lay out every screen from right to left, with mirrored navigation and direction-dependent icons.

```req
id: SWR-APP-060
title: Right-to-left interface
type: functional
status: approved
priority: must
phase: pilot
parents: SYS-055
sources: D-007
verification: test
rationale: Arabic is read from right to left.
```

### SWR-APP-061 Right-to-left content

The app shall show Arabic content text right-aligned in right-to-left direction, also when the interface language reads from left to right.

```req
id: SWR-APP-061
title: Right-to-left content
type: functional
status: approved
priority: must
phase: pilot
parents: SYS-055, SYS-056
sources: D-007
verification: test
rationale: A learner can switch a single question to Arabic without changing the interface language.
```

### SWR-APP-062 Language switch per question

The app shall let the learner switch the current question, its answer options and its explanation to another content language with one action, keeping the answer already given.

```req
id: SWR-APP-062
title: Language switch per question
type: functional
status: approved
priority: must
phase: pilot
parents: SYS-056
sources: D-007, OPP-02
verification: test
rationale: Learners check a word or a rule in another language without losing their place.
```

### SWR-APP-063 Two languages side by side

The app shall let the learner show the current question and its answer options in a second content language at the same time, below the first.

```req
id: SWR-APP-063
title: Two languages side by side
type: functional
status: approved
priority: should
phase: launch
parents: SYS-057
sources: OPP-02
verification: test
rationale: Learners who study in a second language compare the two versions.
```

## 9. Read-aloud

### SWR-APP-064 Read-aloud control

The app shall offer a read-aloud control on the question screen and with the explanation, which reads the question, each answer option and the explanation in the content language shown.

```req
id: SWR-APP-064
title: Read-aloud control
type: functional
status: approved
priority: must
phase: pilot
parents: SYS-059
sources: D-007, ADR-006
verification: test
rationale: Read-aloud helps learners with dyslexia or limited reading skills.
```

### SWR-APP-065 Device voices

The app shall read Swedish, English and Arabic content with a device voice for that language, and shall tell the learner how to install a voice when the device has none, instead of reading with a voice for another language.

```req
id: SWR-APP-065
title: Device voices
type: functional
status: approved
priority: must
phase: pilot
parents: SYS-059
sources: ADR-006
verification: test
rationale: A text read with a voice for another language is not understandable.
```

### SWR-APP-066 Somali audio

The app shall read Somali content by playing the audio files that belong to the content version shown.

```req
id: SWR-APP-066
title: Somali audio
type: functional
status: approved
priority: must
phase: pilot
parents: SYS-059
sources: ADR-006
verification: test
rationale: Many devices have no Somali voice (ADR-006).
```

### SWR-APP-067 Read-aloud speed

The app shall let the learner set the read-aloud speed in steps of 0.25 from 0.75 to 1.5 times normal speed, and shall use the setting for device voices and audio files alike.

```req
id: SWR-APP-067
title: Read-aloud speed
type: functional
status: approved
priority: should
phase: pilot
parents: SYS-060
sources: ADR-006
verification: test
rationale: Learners need different speeds to follow.
```

### SWR-APP-068 Somali audio offline

The app shall let the learner download the Somali audio of a package after showing its size, and shall play the downloaded audio without a network connection.

```req
id: SWR-APP-068
title: Somali audio offline
type: functional
status: approved
priority: must
phase: launch
parents: SYS-061
sources: ADR-006
verification: test
rationale: Offline use covers the whole package, including read-aloud (D-023).
```

## 10. Accessibility

### SWR-APP-069 WCAG 2.2 AA conformance

Every screen of the app shall meet the WCAG 2.2 level A and AA success criteria, as applied to mobile apps by EN 301 549 clause 11, verified with TalkBack and automated checks before each delivery, and with VoiceOver from the launch.

```req
id: SWR-APP-069
title: WCAG 2.2 AA conformance
type: quality
status: approved
priority: must
phase: pilot
parents: SYS-062
sources: D-024
verification: inspection
rationale: The PO chose WCAG 2.2 AA (D-024).
```

### SWR-APP-070 Accessible controls

Every interactive element of the app shall have an accessible name, role and state that TalkBack and VoiceOver announce.

```req
id: SWR-APP-070
title: Accessible controls
type: functional
status: approved
priority: must
phase: pilot
parents: SYS-062
sources: D-024
verification: test
rationale: Screen reader users must know what each control does.
```

### SWR-APP-071 Touch target size

Every interactive element of the app shall have a touch target of at least 44 by 44 density-independent pixels.

```req
id: SWR-APP-071
title: Touch target size
type: constraint
status: approved
priority: must
phase: pilot
parents: SYS-062
sources: D-024
verification: test
rationale: Large targets help users with limited motor control, and exceed the WCAG 2.2 minimum.
```

### SWR-APP-072 Image text alternatives

The app shall give every image answer option, and every question image that carries information needed to answer, the text alternative from the content as its accessible label.

```req
id: SWR-APP-072
title: Image text alternatives
type: functional
status: approved
priority: must
phase: pilot
parents: SYS-063
verification: test
rationale: Screen reader users must be able to answer image questions.
```

### SWR-APP-073 Text size up to 200%

The app shall scale all text with the system text size setting up to 200%, and every screen shall keep all its content and functions reachable at 200%.

```req
id: SWR-APP-073
title: Text size up to 200%
type: functional
status: approved
priority: must
phase: pilot
parents: SYS-064
verification: test
rationale: Many users need larger text, and WCAG requires text that can be resized to 200%.
```

### SWR-APP-074 Light and dark appearance

The app shall offer a light and a dark appearance, follow the system setting by default and let the learner choose one in the app.

```req
id: SWR-APP-074
title: Light and dark appearance
type: functional
status: approved
priority: should
phase: pilot
parents: SYS-065
verification: test
rationale: Some users read better in dark mode.
```

### SWR-APP-075 Contrast in both appearances

Every text and every control boundary of the app shall meet the WCAG 2.2 AA contrast ratios in both the light and the dark appearance.

```req
id: SWR-APP-075
title: Contrast in both appearances
type: quality
status: approved
priority: should
phase: pilot
parents: SYS-065, SYS-062
sources: D-024
verification: test
rationale: Both appearances must be readable.
```

## 11. Offline use and sync

### SWR-APP-076 Offline package

The app shall keep the package data of every package with a valid entitlement on the device, so that practice, exam simulations, explanations, road signs, theory sections and progress work without a network connection.

```req
id: SWR-APP-076
title: Offline package
type: functional
status: approved
priority: must
phase: launch
parents: SYS-066
sources: D-023
verification: test
rationale: Learners often study on buses, trains and in cars (D-023).
```

### SWR-APP-077 Answers as events

The app shall store every answer as an immutable event with an ID created on the device, the question ID, the content version, the answer and the time, before it shows the feedback.

```req
id: SWR-APP-077
title: Answers as events
type: functional
status: approved
priority: must
phase: pilot
parents: SYS-067
sources: ADR-001
verification: test
rationale: Progress is computed from events that can be synchronised safely (ADR-001, principle 3).
```

### SWR-APP-078 Event upload

When a connection is available, the app shall upload the answer events that the API has not yet confirmed, and shall mark an event as confirmed only after the API has confirmed it.

```req
id: SWR-APP-078
title: Event upload
type: functional
status: approved
priority: must
phase: pilot
parents: SYS-067
sources: ADR-001
verification: test
rationale: No answer is lost when the connection drops during an upload.
```

### SWR-APP-079 Offline access period

The app shall keep a package usable without a connection for 30 days after the last successful entitlement check, but never after the end of its access period.

```req
id: SWR-APP-079
title: Offline access period
type: functional
status: approved
priority: must
phase: launch
parents: SYS-068
verification: test
rationale: Access needs an occasional check with the backend, and 30 days balances offline use against misuse.
```

### SWR-APP-080 Package storage size

The car B package in one content language shall take at most 150 MB of storage on the device, including images and excluding read-aloud audio.

```req
id: SWR-APP-080
title: Package storage size
type: quality
status: approved
priority: should
phase: launch
parents: SYS-069
verification: test
rationale: Many learners have phones with little free storage.
```

## Change log

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-12-07 | First version, approved by the PO's merge. |
