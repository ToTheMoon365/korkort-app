---
id: SYRS-001
title: System Requirements Specification
type: specification
status: approved
version: 1.26
date: 2026-12-26
owner: Claude (senior systems engineer)
approver: Product Owner
sources: STRS-001 v1.15, D-001 to D-043, D-102 to D-104, D-107, D-144 to D-156, D-165, D-166, D-203, D-204, D-206, D-207, D-209, ADR-004, ADR-007, ADR-009
---

# System Requirements Specification

## 1. Purpose and scope

This specification states the system requirements (SYS) for Teoriproffs, following ISO/IEC/IEEE 29148. Every system requirement traces to one or more stakeholder requirements in the [StRS](../02-stakeholder/strs.md). The software requirements (SWR) per subsystem trace to these system requirements.

System requirements say what the system shall do and how well, not how it is built. Technology appears only as a constraint with a decision as its source. The architecture decision records (ADRs) choose the solution and allocate each requirement to subsystems.

## 2. Document map

The requirements are split by area. Each file has its own change log.

[simulator-rules.md](simulator-rules.md) is no requirement. It lists the traffic rules that the simulator is for, with the place that shows each one, and SYS-274 points to it.

| File | Area | IDs |
|---|---|---|
| [sys-01-study.md](sys-01-study.md) | Practice, explanations, exam simulation, adaptive practice, misunderstandings, AI coach, study content, learner reports, traffic situations, moments, checks and the plan | SYS-001 to SYS-052, SYS-179 to SYS-202, SYS-205 to SYS-218, SYS-220 to SYS-225, SYS-227 to SYS-229, SYS-236 to SYS-276 |
| [sys-02-language-accessibility-offline.md](sys-02-language-accessibility-offline.md) | Languages, read-aloud, accessibility, offline use | SYS-053 to SYS-069 |
| [sys-03-accounts-purchases.md](sys-03-accounts-purchases.md) | Sign-in without passwords, devices, guardians, settings, purchases, access given by the business owner, pass guarantee | SYS-070 to SYS-101, SYS-163 to SYS-167, SYS-173 to SYS-178, SYS-203, SYS-219, SYS-226, SYS-230 to SYS-234 |
| [sys-04-content-packages.md](sys-04-content-packages.md) | Content management, content delivery, packages and countries | SYS-102 to SYS-117 |
| [sys-05-insight-schools.md](sys-05-insight-schools.md) | Product metrics, driving schools | SYS-118 to SYS-128 |
| [sys-06-quality-security.md](sys-06-quality-security.md) | Platforms, updates over the air, performance, capacity, availability, privacy, security, open-source notices | SYS-129 to SYS-154, SYS-169, SYS-171, SYS-172 |
| [sys-07-pilot.md](sys-07-pilot.md) | Pilot constraints, testing | SYS-155 to SYS-162, SYS-168, SYS-170, SYS-204, SYS-235 |

## 3. System context

The diagram shows the logical parts of the system and its external actors. The parts are not the final subsystems; the architecture decides those.

```mermaid
flowchart LR
  L[Learner] --> APP[Learner apps for iOS and Android]
  G[Guardian or supervisor] --> APP
  APP <--> BE[Teoriproffs backend]
  E[Content editor and approver] --> CT[Content tool]
  CT --> BE
  O[Business owner] --> AD[Admin functions]
  SC[Driving school, later] --> AD
  AD --> BE
  BE <--> PAY[Payment providers: Swish and card]
  APP <--> STORE[App Store and Google Play]
  BE <--> AI[AI model provider in the EU]
  BE --> MSG[Email service]
```

| External system | Used for | Phase |
|---|---|---|
| Payment providers | Swish and card payments outside the stores (D-018) | From the launch. The pilot takes no payments (D-145). |
| App Store and Google Play | Distribution and in-app purchase (D-018) | From the public launch |
| AI model provider | The AI coach and content generation (D-014) | Pilot, within the cost cap (D-042) |
| Email service | Sign-in codes, invitations and receipts. Reminders are local notifications on the device (ADR-009). | Pilot |

## 4. System modes

| Mode | Description |
|---|---|
| Pilot | Closed to invited testers. Car B for Sweden only. Runs only on Android; iPhone comes with the launch (D-110). Testers sign in with a one-time code sent by email (D-102). No payments (D-145) and no store distribution. See [sys-07-pilot.md](sys-07-pilot.md). |
| Production | Public. The same sign-in as in the pilot (D-203), real payments and store distribution. Starts after the PO's launch decision, which requires a company (D-038). |

Learners never have a password in either mode, so there is no "forgot password" flow. A learner with a new phone signs in again and gets everything back (SYS-074), and a lost phone can be signed out from another device (SYS-075).

A requirement applies in both modes unless it says otherwise. The `phase` attribute says when a requirement is first needed (StRS section 1).

## 5. Definitions

| Term | Definition |
|---|---|
| Package | A product that the learner buys access to: one licence category in one country, for example car B in Sweden. |
| Test area | A part of the syllabus that the authority's test is divided into. Each question belongs to exactly one test area. |
| Knowledge point | The single fact or rule that a question or a traffic situation tests. Several questions and situations can test the same knowledge point. |
| Content item | A question, a traffic situation, a road sign, a moment with its lesson and its check, or a cited provision, with all its language versions. |
| Moment | One topic of one test area that the learner studies at one time, with the knowledge points that its questions test, a lesson and a check. The moments of a package cover the authority's course plan for its licence, for car B TSFS 2011:20 (D-151). |
| Lesson | The theory of one moment in Teoriproffs' own words, with animated scenes and pictures, in which every paragraph cites its source (D-152). The lessons of a package together are its book (D-154). |
| Check | Three to five questions at the end of a lesson that show whether the learner has understood it. They are not part of the question bank (D-152). |
| Plan | The package's moments in an order that starts with what a beginner needs first and, once the learner has answered, puts the weakest test area first, with the moment of now: the first moment that the learner has not done, and when every moment is done, the first gap (D-155). |
| Today's session | The steps that the plan gives the learner for one day, starting with the next step, as many as fit the daily goal, and on the test day the warm-up alone (D-165, D-166). The session is done when no further step fits. |
| Plan follower | The part of the plan that reads all of the learner's data again after every step, wherever the learner took it, and plans the next steps from it, with the learner's weak spots first. It says what holds now and never forecasts when the learner will be provklar (D-165, D-167). |
| Weak spot | The wrong answers of the latest exam simulation and the moments behind them, a moment whose check showed that it is not understood or partly understood, and a question whose latest answer was wrong or whose mastery estimate is below the threshold (D-167). |
| Provklar | The state of a learner whose readiness estimate (SYS-025) is at least 0.9, with the answers that the estimate needs (SYS-026): the learner would pass the test 9 times in 10, and the lower end of the range of the likely score has reached the pass mark (D-155). The word comes from the app's Swedish texts (D-198). |
| Likely score | The number of correct answers that the learner would most likely get in an exam simulation today, out of the exam's scored questions (D-155). |
| Traffic situation | An animated scene of road users in 3D, seen from above or from the driver's seat, in which the learner acts: gives the order in which the road users may drive, makes a decision, sets the conditions of a stopping distance, taps a hazard when it appears, or finds the risks in a still scene. It tests one knowledge point (D-144). |
| Misunderstanding | A wrong belief about a rule that choosing a wrong answer option shows, such as mixing up the duty to give way and the duty to stop (D-146). |
| Content release | A set of approved content changes that reaches learners together. |
| Practice mode | Study where the learner gets feedback after each answer. |
| Exam simulation | Study that follows the authority's test format, with feedback only after submission. |
| Mastery estimate | The system's estimate of how well the learner knows a question, from the learner's answer history. |
| Coach | The AI function that answers the learner's follow-up questions. |
| Business owner | The PO in the role of owner of the business. |
| Approver | A person with the right to approve content releases. In the pilot, the PO (D-037). |
| Reference devices | iPhone SE (2nd generation) on iOS 16 and Samsung Galaxy A14 with 4 GB RAM on its original Android version. Performance requirements are measured on these. In the pilot, the Android device is enough (D-103). |
| p95 | The 95th percentile of the measured values. |

## 6. Verification methods

| Method | Used when |
|---|---|
| test | The requirement is verified by executing the system, automated where possible. Test cases are written in `docs/05-test/`. |
| inspection | The requirement is verified by reviewing a design, configuration, content record or document. |
| analysis | The requirement is verified by calculation or by evaluating monitoring data over a period. |
| demonstration | The requirement is verified by showing the function to the PO without measuring it. |

## 7. Summary

276 system requirements, of which SYS-070 to SYS-072, SYS-163 to SYS-168, SYS-213, SYS-221 and SYS-225 are deprecated. SYS-250 to SYS-253 are drafts, which the PO approves with the design of the learner's own road. Of the 260 in force, 202 are for the pilot, 49 for the public launch and 9 for later. 171 are must, 87 should and 2 could. Every stakeholder requirement STK-001 to STK-071 has at least one system requirement, and STK-071 is a draft too.

## Change log

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-12-05 | First version with SYS-001 to SYS-162, approved by the PO's merge. |
| 1.1 | 2026-12-05 | Change request for D-043: SYS-163 to SYS-167 added, SYS-070 and SYS-076 changed. |
| 1.2 | 2026-12-05 | Change request for D-103: the pilot runs on Android. SYS-129 moved to the launch, SYS-161 changed and SYS-168 added. |
| 1.3 | 2026-12-06 | Change request for D-104: SYS-162 allows the managed database from the pilot. |
| 1.4 | 2026-12-07 | Clarifications after ADR-004, ADR-007 and ADR-009: SYS-093 and SYS-094 leave out what only the app stores can do, SYS-139 applies to processors, and the system context has no push service. |
| 1.5 | 2026-12-08 | Change request for D-107: SYS-169 (open-source notices in the learner apps, the web pages and the admin) for STK-059. |
| 1.6 | 2026-12-10 | Change request for D-109 and D-110: SYS-170 (the size of the pilot's question bank) added, and SYS-168 (the pilot on iPhone) deprecated. The scope of the pilot says that it runs only on Android. |
| 1.7 | 2026-12-10 | Change request for D-113 and D-114: SYS-171 to SYS-174 for STK-060 to STK-062, which add updates over the air and the access that the business owner gives and ends. |
| 1.8 | 2026-12-12 | Change request for D-117: SYS-056 switches a question between the primary and the one secondary language that the learner chose, and SYS-057 shows those two languages at the same time. |
| 1.9 | 2026-12-14 | Change request for D-127: SYS-175 for STK-063, which adds payment by Klarna from the launch. |
| 1.10 | 2026-12-14 | Change request for D-132: SYS-130 counts a cold start until the home screen has rendered, even when the launch screen still covers it. |
| 1.11 | 2026-12-20 | Change request for D-144 to D-147: the traffic simulator (SYS-180 to SYS-197, SYS-203, SYS-204), the misunderstandings (SYS-198, SYS-199), the coach's simpler explanation and link to a situation (SYS-200, SYS-201), and the theory lessons read aloud (SYS-202). The pilot takes no payments, so SYS-084, SYS-085 and SYS-088 move to the launch, and the system modes and the system context say so. The definitions add the traffic situation and the misunderstanding, the document map lists the IDs of every file, and the summary counts SYS-176 to SYS-204. |
| 1.12 | 2026-12-20 | Change request for the plan (D-151 to D-155): SYS-205 to SYS-218 add the moments, their coverage of the course plan, the plan moment by moment, the check of a moment and its state, the next step with its reason, the forecast of provklar, the likely score, the sources of a lesson, the practice of a moment, the first result and the warm-up, for STK-068 and STK-069 and as the approved chart of the next step has them. SYS-043, SYS-044, SYS-045, SYS-052 and SYS-202 move to the pilot, and SYS-179 starts a beginner with the plan's first moment. The definitions add the moment, the lesson, the check, the plan, provklar and the likely score. |
| 1.13 | 2026-12-21 | Change request for the plan follower (D-165): SYS-220 to SYS-225 in sys-01, and SYS-046 moves to the pilot. Section 5 defines today's session and the plan follower. The table of files names SYS-219 in sys-03, where D-156 put it, and the summary counts SYS-219 too. |
| 1.14 | 2026-12-21 | Change request for the design of S32 (D-166): section 5 defines today's session as the steps that fit the daily goal, done when no further step fits, and the warm-up alone on the test day. The rationale of SYS-046 in sys-01 says that the learner is asked about the reminders the first time that today's session is done. |
| 1.15 | 2026-12-21 | Change request for D-167: the plan follows the learner's data and never forecasts. SYS-213, SYS-221 and SYS-225 in sys-01 are deprecated, and SYS-220, SYS-222 and SYS-224 change. Section 5 defines the plan follower again and adds the weak spot, and the summary counts the requirements in force. |
| 1.16 | 2026-12-23 | Change request for D-189 and D-193: SYS-226 in sys-03, the free road signs. The table of files and the summary count it. |
| 1.17 | 2026-12-24 | D-198: the name is Teoriproffs in place of the working name. The defined term for a learner who would pass the test is provklar, as the app says. No requirement changes its meaning (WP-159). |
| 1.18 | 2026-12-24 | Change request for Framsteg (D-199, D-200): SYS-227 in sys-01, the likely score over time, and SYS-028 with the expected share of right answers. The table of files and the summary count it. |
| 1.19 | 2026-12-24 | Change request for D-201 and D-202: SYS-228, new questions first, and SYS-229, pages that follow the study, in sys-01, where SYS-026, SYS-214, SYS-217 and SYS-227 count answers in place of different questions. The table of files and the summary count them. |
| 1.20 | 2026-12-24 | Change request for Hela vägen (D-203, D-204): SYS-230 to SYS-232 in sys-03, and SYS-084 and SYS-086 move to the pilot. The table of files and the summary count them. |
| 1.21 | 2026-12-25 | Change request for D-203: no eID broker among the external systems, and the launch keeps the sign-in by email. The changes are in sys-03, sys-06 and sys-07 (WP-080). |
| 1.22 | 2026-12-25 | Change request for the settings (D-206, D-207): SYS-233 and SYS-234 in sys-03 and SYS-235 in sys-07. The table of files and the summary count them, and the summary no longer counts the requirements on eIDs that D-203 deprecated (WP-076, WP-166, WP-167). |
| 1.23 | 2026-12-26 | Change request for D-209: a traffic situation is a scene in 3D, in section 5 and in SYS-180. The drafts SYS-236 to SYS-261 in sys-01, with STK-070 and STK-071, follow D-209, D-210 and the design of S34, and the PO approves them with the design of the simulator. The table of files and the summary name them (WP-102). |
| 1.24 | 2026-12-26 | D-211 and D-212: SYS-245 to SYS-249, SYS-260 and SYS-261 are approved with the design of S34, and the drafts SYS-262 to SYS-274 in sys-01 are for the teacher in the simulator. [simulator-rules.md](simulator-rules.md) lists the traffic rules that the simulator is for. The table of files and the summary count them (WP-102). |
| 1.25 | 2026-12-26 | D-213: the PO approved the design of the situations. SYS-236 to SYS-244, SYS-254 to SYS-259 and SYS-262 to SYS-274 in sys-01 are approved, SYS-182 is changed, and SYS-275 is new. The table of files and the summary count them (WP-102). |
| 1.26 | 2026-12-26 | SYS-276 in sys-01: the learner's own light and weather, which the approved design of S36 has (D-213). The table of files and the summary count it (WP-102). |
