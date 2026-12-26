---
id: STRS-001
title: Stakeholder Requirements Specification
type: specification
status: approved
version: 1.15
date: 2026-12-25
owner: Claude (senior systems engineer)
approver: Product Owner
sources: D-001 to D-042, D-107, D-110, D-140, D-144 to D-148, D-151, D-152, D-154, D-155, D-203, D-209, INC-001, INC-002, INC-004
---

# Stakeholder Requirements Specification

## 1. Purpose and scope

This specification states the business goals (BG) and the stakeholder requirements (STK) for Teoriproffs, following ISO/IEC/IEEE 29148. It is the parent of the system requirements (SyRS) in `docs/03-system/`.

Teoriproffs is a theory practice product for driving licences and other licences with theory tests. Learners buy one, several or all packages and log in on iOS and Android. It starts with a closed pilot for car B in Sweden, then a public launch in Sweden, then Norway, Denmark and Finland. In the long term, it adds a business system for driving schools.

The requirements are derived from the PO's decisions in [decision-log.md](../decisions/decision-log.md), the [market analysis](../00-inception/market-analysis.md) and the [Teoricentralen review](../00-inception/competitor-teoricentralen.md).

### Delivery phases

Every stakeholder requirement has a `phase` attribute that says when it is first needed:

| Phase | Meaning |
|---|---|
| `pilot` | Needed in the closed pilot for car B in Sweden (D-036 to D-039). |
| `launch` | Needed for the public launch in Sweden. |
| `later` | Needed after the public launch, for example for new countries or driving schools. |

A requirement with a later phase can still constrain the design from the start. The rationale says so where it applies.

### Out of scope

- A web version for learners in the first release (D-022).
- A full business system for driving schools with booking, payment and communication. Selling it is a long-term goal (BG-007), but building it is a separate PO decision after the first release (D-035).
- Booking of driving lessons and the practical driving test.
- Training with augmented reality, a road sign scanner with the camera, points, levels, medals and leaderboards, and photorealistic 3D with a game engine. The backlog keeps them as `maybe not`, with their reasons (D-147).

## 2. Stakeholders

| Stakeholder | Description | Main interests |
|---|---|---|
| Learner | A person studying for a theory test, privately or alongside a driving school. Includes learners who study in a second language. | Pass the official test at the first attempt, study anywhere, understand mistakes, pay a fair price. |
| Young learner | A learner aged 15 to 17. | As the learner, plus safe handling of a minor's data. |
| Guardian or supervisor | A parent or an approved supervisor for private practice driving. | See the learner's progress and know when the learner is ready. |
| Business owner | The PO acting as owner of the business. | Revenue, cost control, product metrics, protection against account sharing and refund abuse. |
| Content editor | Prepares and publishes learning content. In the pilot, AI agents write and verify content and the PO approves it (D-037). | A traceable and verifiable content flow. |
| Driving school and instructor | Future customers who buy licences and follow their learners (D-035). | Learners who pass, insight into each learner, little administration. |
| Authorities | Trafikverket sets the test format. Transportstyrelsen sets the rules and syllabi. Their equivalents in the other Nordic countries. Not users. | Correct and current content. |
| External services | App stores, payment providers and the AI provider. Not users. | Their terms and interfaces constrain the product. |
| Regulators | The data protection authority (IMY) and the authorities supervising accessibility and consumer law. Not users. | GDPR, the Accessibility Act and consumer protection. |

## 3. Operational scenarios

**S-1 Private learner preparing for the B test.** Sara, 17, signs in with her email address, buys three months of car B and practises on the bus without a connection. After each answer she sees why her choice was right or wrong and which provision of the rules it comes from. The app gives her more questions from her weak areas. A week before the test, the readiness view shows that she is ready in every area except right of way, so she practises that. After the test she reports that she passed.

**S-2 Learner who studies in a second language.** Abdi takes the official test in Swedish but understands traffic rules better in Somali. He reads each question in Swedish and switches a hard question to Somali without leaving it. He has explanations read aloud and asks the AI coach a follow-up question about one he does not understand.

**S-3 Supervisor.** Sara's father is her supervisor for practice driving. Sara gives him access to her progress, and he can see which areas she still needs to practise before they book the test.

**S-4 Content update.** Transportstyrelsen changes a rule. The content editor updates the affected questions and their sources, the change is verified and approved, and learners get the new content without updating the app.

**S-5 Pilot.** The PO invites 30 testers. They install the pilot without store accounts, sign in with a one-time code sent by email and get the car B package through their invitation. The pilot takes no payments, because the PO decides how Teoriproffs is sold when all its functions work well (D-145). The PO follows activity and reasons for stopping, and decides after the pilot whether to form the company and launch.

**S-6 Private learner in the traffic simulator.** Noah, 18, studies without a driving school. At a crossroads without signs, he taps the cars in the order in which he thinks they may drive. The app plays his order, and the scene stops just before a car from his right reaches his own. He sees why the right-hand rule gave that car priority and which provision says so, and then solves the same crossroads mirrored and with a cyclist. In the stopping-distance exercise, he sees that on a wet road at night his car does not stop within the reach of its dipped headlights at his speed, and how much slower he must drive.

**S-7 Private learner who follows Din plan.** Elin, 17, has her test in 47 days. Home says that she will be provklar around 20 January, and that her next step is Väjningsplikt, because she knows some of its answers but not the rule yet. She reads the lesson with its animated pictures and has a paragraph read aloud. She answers three of the four questions of the check right, so the moment turns orange, and the plan goes on and comes back to it when every moment is done. Before her next driving lesson, she opens Boken and reads about roundabouts.

## 4. Business goals

### BG-001 Validated product in a closed pilot

Teoriproffs shall be validated with invited testers in a closed pilot for car B before the public launch, so that the PO can decide on launch, company formation and costs based on evidence.

```req
id: BG-001
title: Validated product in a closed pilot
status: approved
measure: Pilot exit criteria for tester activity, willingness to pay, tester rating and handling of reported content errors.
target: All five criteria in D-040: at least 20 invited testers use the app for at least four weeks; at least 50% of them still use it every week in week four; at least 60% would pay for it; an average tester rating of at least 4 out of 5; every reported content error resolved within 7 days.
sources: D-001, D-003, D-036, D-038, D-039, D-040
```

### BG-002 Paying learners

Teoriproffs shall gain paying learners in Sweden during the first 12 months after the public launch.

```req
id: BG-002
title: Paying learners
status: approved
measure: Number of learners who have bought at least one package in the first 12 months after the public launch.
target: 3,000 paying learners in the first 12 months after the Swedish public launch (D-041).
sources: D-002, D-016, D-041
```

### BG-003 Learners pass the official test

Learners who use Teoriproffs shall pass the official theory test at the first attempt more often than the national average.

```req
id: BG-003
title: Learners pass the official test
status: approved
measure: First-attempt pass rate among users who report their official result, compared with Trafikverket's national pass rate for the same year and category (40.6% for B in 2025).
target: At least 60% first-attempt pass rate among users who report their result (D-041).
sources: D-002, D-009, D-041
```

### BG-004 Highly rated product

Teoriproffs shall be among the highest-rated theory apps in the stores of the countries where it is sold.

```req
id: BG-004
title: Highly rated product
status: approved
measure: Average rating in the App Store and Google Play per country.
target: An average rating of at least 4.6 in both the App Store and Google Play (D-041).
sources: D-002, D-041
```

### BG-005 Reach through the free tier

Teoriproffs shall attract learners through a free tier and convert them to paying learners.

```req
id: BG-005
title: Reach through the free tier
status: approved
measure: Downloads, monthly active free users, the share of free users who buy within 30 days and the reasons users give for stopping.
target: 30,000 downloads and at least 8% of free users buying within 30 days, in the first 12 months after the Swedish public launch (D-041, D-002).
sources: D-002, D-017, D-041
```

### BG-006 Nordic expansion

Teoriproffs shall be sold in Norway, Denmark and Finland after Sweden, in that order, with country-specific packages.

```req
id: BG-006
title: Nordic expansion
status: approved
measure: Countries with a launched package and paying learners.
target: Norway launched within 12 months after the Swedish public launch (D-041).
sources: D-006, D-041
```

### BG-007 Driving school channel

Teoriproffs shall win driving schools as customers, so that schools choose Teoriproffs over Teoricentralen in the long term.

```req
id: BG-007
title: Driving school channel
status: approved
measure: Number of driving schools with active licences and the number of their learners.
target: 5 driving schools with active licences within 24 months after the Swedish public launch (D-041).
sources: D-005, D-035, D-041
```

## 5. Stakeholder requirements

### 5.1 Study and practice

### STK-001 Practice questions

The learner shall be able to practise multiple-choice theory questions from a purchased package.

```req
id: STK-001
title: Practice questions
type: functional
status: approved
priority: must
phase: pilot
parents: BG-003
sources: D-011
rationale: Practising questions is the core activity of theory study and the main reason learners buy a package.
```

### STK-002 Immediate feedback in practice

The learner shall see whether an answer is correct immediately after answering in practice mode.

```req
id: STK-002
title: Immediate feedback in practice
type: functional
status: approved
priority: must
phase: pilot
parents: BG-003
sources: D-011
rationale: Immediate feedback strengthens learning. The exam simulation withholds feedback until the end to mirror the official test, see STK-005.
```

### STK-003 Explanation for the chosen option

The learner shall get an explanation of why the chosen answer option is right or wrong, specific to that option.

```req
id: STK-003
title: Explanation for the chosen option
type: functional
status: approved
priority: must
phase: pilot
parents: BG-003
sources: D-011, D-014, OPP-04
rationale: One shared explanation for all wrong options does not address the misunderstanding behind a specific choice. The competitor review found this gap.
```

### STK-004 Legal source for every question

The learner shall be able to see the provision in a statute, ordinance or agency regulation that each question and its explanation are based on.

```req
id: STK-004
title: Legal source for every question
type: functional
status: approved
priority: must
phase: pilot
parents: BG-003, BG-004
sources: D-037, OPP-01, A-002
rationale: A cited source makes AI-written content verifiable and explanations credible. No reviewed competitor cites sources.
```

### STK-005 Exam simulation

The learner shall be able to take an exam simulation that follows the authority's current test format for the package, including the number of questions, the pass mark and the time limit.

```req
id: STK-005
title: Exam simulation
type: functional
status: approved
priority: must
phase: pilot
parents: BG-003
sources: D-011, A-004, OPP-03
rationale: Realistic rehearsal prepares learners for the conditions of the official test.
```

### STK-006 Adaptive practice

The learner shall get practice questions selected from their own results, so that weak areas are practised more and mastered questions return less often.

```req
id: STK-006
title: Adaptive practice
type: functional
status: approved
priority: must
phase: pilot
parents: BG-003
sources: D-009, D-014, OPP-04
rationale: The PO's main complaint about existing apps is static questions that repeat themselves (D-009).
```

### STK-007 AI coach

The learner shall be able to ask a follow-up question about a question or an explanation and get an answer based on the cited source.

```req
id: STK-007
title: AI coach
type: functional
status: approved
priority: must
phase: pilot
parents: BG-003, BG-002
sources: D-008, D-014, D-042, OPP-04
rationale: AI is the key differentiator (D-008, D-014), so the pilot shall show it. The PO approved the live coach in the pilot within a monthly cost cap (D-042), see STK-055.
```

### STK-008 Readiness estimate

The learner shall be able to see an estimate of their readiness to pass the official test, overall and per test area.

```req
id: STK-008
title: Readiness estimate
type: functional
status: approved
priority: should
phase: pilot
parents: BG-003
sources: OPP-03
rationale: Learners and supervisors want to know when to book the test. Each failed attempt costs SEK 420 to 520.
```

### STK-009 Progress per test area

The learner shall be able to see their results per test area over time.

```req
id: STK-009
title: Progress per test area
type: functional
status: approved
priority: must
phase: pilot
parents: BG-003
sources: OPP-03
rationale: Results per area show the learner where to focus and form the basis of the readiness estimate.
```

### STK-010 Road signs

The learner shall be able to study the road signs that the package's test covers.

```req
id: STK-010
title: Road signs
type: functional
status: approved
priority: must
phase: pilot
parents: BG-003
sources: D-011
rationale: Road signs are a core part of the test. Swedish road signs are set in regulations and are free to use.
```

### STK-011 Theory lessons

The learner shall be able to learn the theory that the package's test covers in lessons with text and animated scenes, organised by test area.

```req
id: STK-011
title: Theory lessons
type: functional
status: approved
priority: must
phase: pilot
parents: BG-003
sources: D-011, D-146, D-152, D-154
rationale: Learners need theory to understand the questions, and driving schools expect a theory book. Animated scenes from the traffic simulator show what the text says, cost little to make and change with a content release, so they take the place of video lessons for now (D-146). The pilot has the lessons too, in Teoriproffs' own words, one for each moment of the theory, as a book with a door of its own on Home (D-152, D-154).
```

### STK-012 Study plan

The learner shall be able to enter a planned test date and get a daily study plan that leads to readiness by that date.

```req
id: STK-012
title: Study plan
type: functional
status: approved
priority: should
phase: pilot
parents: BG-003
sources: OPP-03, D-148, D-155
rationale: A plan towards a date keeps learners active. The competitor offers only a fixed study order. Din plan on Home is this plan from the pilot, moment by moment (D-148, D-155).
```

### STK-013 Video content

The learner shall be able to study with video questions and video explanations.

```req
id: STK-013
title: Video content
type: functional
status: approved
priority: could
phase: later
parents: BG-003
sources: D-011
rationale: D-011 defers video. Video makes it possible to train hazard perception, which the competitor and British apps offer.
```

### STK-014 Report a suspected error

The learner shall be able to report a suspected error in a question or an explanation from the question itself.

```req
id: STK-014
title: Report a suspected error
type: functional
status: approved
priority: must
phase: pilot
parents: BG-004, BG-001
sources: OPP-01
rationale: Errors in questions are the most common criticism of competitors. Reports feed the content quality loop and a pilot exit criterion.
```

### STK-015 Report the official test result

The learner shall be able to report the date and the result of their official theory test.

```req
id: STK-015
title: Report the official test result
type: functional
status: approved
priority: must
phase: pilot
parents: BG-003, BG-001
sources: D-002, D-015
rationale: The pass rate of our users is a year-one goal (D-002), and the pass guarantee needs the result (D-015).
```

### STK-064 A start that knows the learner

When their account is new, the learner shall be able to tell the product what to call them, which picture shows them, which licence they study for, how far they have come and when their test is.

```req
id: STK-064
title: A start that knows the learner
type: functional
status: approved
priority: should
phase: pilot
parents: BG-003, BG-004
sources: D-140
rationale: The PO wants the app to know the learner after the first sign-in, so that it greets them by name and starts their practice where they stand (D-140). Every answer is optional, so that the product collects only what the learner wants to tell (STK-045).
```

### STK-065 Traffic situations with consequences

The learner shall be able to act in animated traffic situations, see the consequence of their choice, and get an explanation of the right action with its legal source.

```req
id: STK-065
title: Traffic situations with consequences
type: functional
status: approved
priority: must
phase: pilot
parents: BG-003, BG-002
sources: D-144
rationale: A learner understands a rule better after acting in a situation and seeing what the choice leads to than after only reading about it. No app in the market analysis lets the learner act in a traffic situation and see the consequence, so the situations are what makes Teoriproffs groundbreaking and worth paying for (D-144).
```

### STK-066 Hazard perception

The learner shall be able to train detecting hazards in traffic situations before they become dangerous.

```req
id: STK-066
title: Hazard perception
type: functional
status: approved
priority: should
phase: launch
parents: BG-003
sources: D-144
rationale: Directive (EU) 2025/2205 names hazard perception among the subjects of the theory test from November 2029 (D-144). Detecting hazards early is also what makes a new driver safe.
```

### STK-070 A question answered by a scene

The learner shall be able to ask in their own words how something works in traffic, and see it happen in a traffic situation.

```req
id: STK-070
title: A question answered by a scene
type: functional
status: approved
priority: should
phase: pilot
parents: BG-003, BG-002
sources: D-209, D-210
rationale: Each learner is unsure about other places than the next one, and a scene of exactly that place shows what a text can only describe. The PO asked for it, with about five questions a day (D-209). No theory app that we found makes a scene from a question.
```

### STK-071 The learner's own road

The learner shall be able to write where they want to drive, and meet traffic situations from the places on that way.

```req
id: STK-071
title: The learner's own road
type: functional
status: draft
priority: should
phase: pilot
parents: BG-003, BG-002
sources: D-147, D-209, D-210
rationale: The learner prepares a practice drive, or the road to the driving test, before sitting in the car, and sees that the theory is about their own streets (D-147, D-209).
```

### STK-067 Misunderstandings named

The learner shall be told which misunderstanding their wrong answers show, and be offered an exercise for it.

```req
id: STK-067
title: Misunderstandings named
type: functional
status: approved
priority: should
phase: launch
parents: BG-003
sources: D-146
rationale: A private learner has no teacher who notices what they misunderstand. Naming the misunderstanding, such as mixing up the duty to give way and the duty to stop, targets the cause of many wrong answers at once (D-146).
```

### STK-068 Understanding of each moment

The learner shall be able to find out which moments of the theory they have understood.

```req
id: STK-068
title: Understanding of each moment
type: functional
status: approved
priority: must
phase: pilot
parents: BG-003
sources: D-152
rationale: The course plan for B makes self-evaluation part of every moment of the education (TSFS 2011:20), and a private learner has no teacher who notices what they have missed. A few questions after each lesson show the learner, and the plan, what is understood and what needs another reading (D-152).
```

### STK-069 Theory that covers the course plan

The learner shall be able to study every goal of the authority's course plan for their licence.

```req
id: STK-069
title: Theory that covers the course plan
type: functional
status: approved
priority: must
phase: pilot
parents: BG-003, BG-007
sources: D-151
rationale: The PO wants the moments to come from real course literature (D-151). The official course plan for B, Transportstyrelsen's TSFS 2011:20, sets the goals that every course book follows, so a theory that covers each goal leaves no gap before the test, and a driving school can trust it (BG-007).
```

### 5.2 Language and accessibility

### STK-016 Launch languages

The learner shall be able to use the interface and all package content in Swedish, English, Arabic and Somali.

```req
id: STK-016
title: Launch languages
type: functional
status: approved
priority: must
phase: pilot
parents: BG-003, BG-002
sources: D-007, OPP-02
rationale: Many learners study in a second language, and the PO chose these launch languages (D-007). Arabic requires right-to-left layout.
```

### STK-017 Language per question

The learner shall be able to switch the language of the current question and its explanation without leaving the question.

```req
id: STK-017
title: Language per question
type: functional
status: approved
priority: must
phase: pilot
parents: BG-003, BG-002
sources: D-007, OPP-02
rationale: Learners often take the official test in one language but understand a hard question better in another. The competitor switches the whole material in settings, and only for B.
```

### STK-018 Read-aloud

The learner shall be able to have questions, answer options, explanations and theory lessons read aloud in the selected language.

```req
id: STK-018
title: Read-aloud
type: functional
status: approved
priority: must
phase: pilot
parents: BG-003
sources: D-007, D-011, D-146
rationale: Read-aloud helps learners with dyslexia or limited reading skills, and the official test offers Swedish read-aloud.
```

### STK-019 Accessibility

The learner apps shall conform to WCAG 2.2 level AA.

```req
id: STK-019
title: Accessibility
type: constraint
status: approved
priority: must
phase: pilot
parents: BG-003, BG-004
sources: D-024
rationale: The PO chose WCAG 2.2 AA regardless of the Accessibility Act's exemption for microenterprises (D-024). The competitor's image answer options have no text for screen readers.
```

### STK-020 Offline use

The learner shall be able to use a purchased package without a network connection.

```req
id: STK-020
title: Offline use
type: functional
status: approved
priority: must
phase: launch
parents: BG-003, BG-004
sources: D-023
rationale: Learners often study on buses, trains and in cars (D-023).
```

### 5.3 Accounts and purchases

### STK-021 Paid access with only an account

Access to a paid package shall be tied to the learner's account alone, without BankID or another eID.

```req
id: STK-021
title: Paid access with only an account
type: constraint
status: approved
priority: must
phase: launch
parents: BG-002
sources: D-203
rationale: Learners who are new in Sweden may not have BankID, so the PO decided that the account is enough to buy and use a package (D-203). The limit on signed-in devices makes an account harder to share instead (SYS-076). Until then, access was tied to a person verified with BankID (D-019).
```

### STK-022 One account on all devices

The learner shall be able to use the same account and purchases on all their devices.

```req
id: STK-022
title: One account on all devices
type: functional
status: approved
priority: must
phase: pilot
parents: BG-002
sources: D-020
rationale: Learners switch between phone and tablet, and the PO decided one account across devices (D-020).
```

### STK-023 Own account from age 15

A learner aged 15 or older shall be able to have their own account.

```req
id: STK-023
title: Own account from age 15
type: functional
status: approved
priority: must
phase: pilot
parents: BG-002
sources: D-021
rationale: Many learners start studying at 15 to 17. In Sweden, a child can consent to information society services from age 13.
```

### STK-024 Guardian or supervisor link

The learner shall be able to give a guardian or supervisor read access to their progress.

```req
id: STK-024
title: Guardian or supervisor link
type: functional
status: approved
priority: should
phase: launch
parents: BG-003, BG-002
sources: D-021, OPP-05
rationale: The mandatory introductory course for supervisors was abolished in August 2026, so supervisors need other insight into the learner's progress.
```

### STK-025 Free tier

A prospective learner shall be able to try a limited set of questions, one exam simulation and a limited set of traffic situations free of charge.

```req
id: STK-025
title: Free tier
type: functional
status: approved
priority: must
phase: launch
parents: BG-005
sources: D-017, D-146
rationale: A free sample lets learners judge the quality before buying (D-017). The traffic situations are part of the sample, because they are what makes Teoriproffs different (D-146).
```

### STK-026 Time-limited packages

The learner shall be able to buy access to a package for 1, 3 or 12 months, without automatic renewal.

```req
id: STK-026
title: Time-limited packages
type: functional
status: approved
priority: must
phase: launch
parents: BG-002
sources: D-016, D-039, D-145, D-203, OPP-10
rationale: This is the PO's pricing model for private learners (D-016), with one month for a test that is near, and without a purchase of several packages until there is more than one to sell (D-203). No hidden renewal builds trust. Payments wait until all functions work well, so the pilot takes no payments, and the PO evaluates how Teoriproffs is sold before the launch (D-145).
```

### STK-027 Swish and card payment

The learner shall be able to pay with Swish or card outside the app stores.

```req
id: STK-027
title: Swish and card payment
type: functional
status: approved
priority: must
phase: launch
parents: BG-002
sources: D-018, D-039, D-145
rationale: Web checkout is the cheapest channel, and Swish is a common way to pay in Sweden (D-018). The pilot takes no payments (D-145).
```

### STK-028 In-app purchase

The learner shall be able to buy a package inside the iOS and Android apps.

```req
id: STK-028
title: In-app purchase
type: functional
status: approved
priority: must
phase: launch
parents: BG-002
sources: D-018, D-038
rationale: The stores require in-app purchase for consumer digital content (D-018). Store developer accounts need a company, so this comes at the public launch (D-038).
```

### STK-029 Pass guarantee

A learner whom the app has called provklar in the last 7 days before an official theory test, and who does not pass that test, shall get 60 more days of access for free.

```req
id: STK-029
title: Pass guarantee
type: functional
status: approved
priority: must
phase: launch
parents: BG-002, BG-003
sources: D-015, D-203, OPP-10
rationale: Pass guarantees are standard among the Nordic leaders and lower the risk of buying (D-015). The PO chose more time in place of money back. It holds for every access period, and again at each new try until the learner passes (D-203).
```

### STK-030 Guarantee check

The business owner shall be able to check the result of the official test that a learner has uploaded for the guarantee.

```req
id: STK-030
title: Guarantee check
type: functional
status: approved
priority: must
phase: launch
parents: BG-002
sources: D-015, D-203
rationale: The extra time opens as soon as the result is uploaded, so a person looks at the picture afterwards (D-203).
```

### STK-031 Gift codes

A buyer shall be able to give a package to another person through a gift code.

```req
id: STK-031
title: Gift codes
type: functional
status: approved
priority: could
phase: later
parents: BG-002
sources: D-020
rationale: Parents and relatives often pay for a licence. D-020 defers gift codes.
```

### STK-054 Consumer law in purchases

The purchase flow shall comply with Swedish consumer law for digital content, including the rules on the right of withdrawal.

```req
id: STK-054
title: Consumer law in purchases
type: constraint
status: approved
priority: must
phase: launch
parents: BG-002
rationale: The Distance Contracts Act (2005:59) gives consumers a 14-day right of withdrawal. For digital content, the right ends only if the consumer agrees to immediate delivery and confirms that the right is lost. The pilot has no real purchases.
```

### STK-058 Purchase by a guardian

A guardian shall be able to buy access to a package for a learner.

```req
id: STK-058
title: Purchase by a guardian
type: functional
status: approved
priority: must
phase: launch
parents: BG-002
sources: D-021, D-203
rationale: A parent often pays for a learner under 18. In the app, the family group of the store asks a parent to approve the purchase, and on the web a parent buys a gift code (D-203).
```

### STK-061 Access given by the business owner

The business owner shall be able to give a person access to a package without payment.

```req
id: STK-061
title: Access given by the business owner
type: functional
status: approved
priority: must
phase: pilot
parents: BG-001, BG-002
sources: D-114
rationale: In the pilot, the business owner gives the testers access through their invitations (STK-050). After the launch, the business owner gives access to partners, reviewers and others of their choice (D-114).
```

### STK-062 Ending given access

The business owner shall be able to end an access that the business owner gave without payment.

```req
id: STK-062
title: Ending given access
type: functional
status: approved
priority: must
phase: pilot
parents: BG-001, BG-002
sources: D-114
rationale: Access that was given by mistake or misused, for example to spread the questions, must stop before its end date (D-114).
```

### STK-063 Klarna payment

The learner shall be able to pay with Klarna outside the app stores.

```req
id: STK-063
title: Klarna payment
type: functional
status: approved
priority: must
phase: launch
parents: BG-002
sources: D-127
rationale: The PO wants Klarna as a way to pay next to Swish and card (D-127). The pilot takes no money (D-039), so Klarna comes at the launch.
```

### 5.4 Content

### STK-032 Content verified against its source

No question or explanation shall reach learners before it has been verified against its cited source.

```req
id: STK-032
title: Content verified against its source
type: quality
status: approved
priority: must
phase: pilot
parents: BG-003, BG-004
sources: D-014, D-037
rationale: AI-written content can be wrong. D-037 requires a second AI agent to verify each question against its source.
```

### STK-033 Approved content releases

A responsible person shall approve each content release before learners can see it.

```req
id: STK-033
title: Approved content releases
type: quality
status: approved
priority: must
phase: pilot
parents: BG-003, BG-004
sources: D-037
rationale: D-037 requires the PO to approve samples before publication. A driving instructor takes over this role when revenue allows.
```

### STK-034 Original content

All learning content shall be original work or material that is free to use, such as statutes and agency regulations.

```req
id: STK-034
title: Original content
type: constraint
status: approved
priority: must
phase: pilot
parents: BG-002
sources: D-012, D-037, A-002
rationale: Competitors' questions are protected by copyright and as a compilation under section 49 of the Swedish Copyright Act. Statutes and agency regulations are free to use under section 9.
```

### STK-035 Web-based content tool

The content editor shall be able to create, review, version and publish content in a web-based tool.

```req
id: STK-035
title: Web-based content tool
type: functional
status: approved
priority: must
phase: launch
parents: BG-003, BG-006
sources: D-013
rationale: The content flow must be traceable and scale to more packages and countries (D-013). In the pilot, content is kept as files in the repository and reviewed through pull requests.
```

### STK-036 Content updates without an app release

The content editor shall be able to publish new or changed content to learners without a new app release.

```req
id: STK-036
title: Content updates without an app release
type: functional
status: approved
priority: must
phase: launch
parents: BG-003
sources: OPP-09, A-004
rationale: Rules and test formats change, for example through directive (EU) 2025/2205. Learners shall not study outdated rules while waiting for store review.
```

### 5.5 Business insight

### STK-037 Product metrics

The business owner shall be able to see downloads, active users, free-tier use, conversion to paid and paying users over time.

```req
id: STK-037
title: Product metrics
type: functional
status: approved
priority: must
phase: pilot
parents: BG-001, BG-002, BG-005
sources: D-002
rationale: These are the year-one measures the PO asked for (D-002), and the pilot exit criteria build on them.
```

### STK-038 Reasons for stopping

The business owner shall be able to learn why users stop using the product.

```req
id: STK-038
title: Reasons for stopping
type: functional
status: approved
priority: must
phase: pilot
parents: BG-001, BG-005
sources: D-002
rationale: The PO asked to know why people choose not to continue (D-002).
```

### 5.6 Driving schools

### STK-039 School licences

A driving school shall be able to buy licences for its learners and give them access with activation codes.

```req
id: STK-039
title: School licences
type: functional
status: approved
priority: should
phase: later
parents: BG-007
sources: D-035, OPP-07
rationale: The school channel is the long-term goal (D-005, D-035). The account and entitlement model shall allow school licences from the start so that the channel does not need a rebuild.
```

### STK-040 Teacher view

A driving instructor shall be able to see the progress of the learners in their school.

```req
id: STK-040
title: Teacher view
type: functional
status: approved
priority: should
phase: later
parents: BG-007
sources: D-035, OPP-07
rationale: Schools choose a platform that shows them how their learners are doing (D-035).
```

### 5.7 Platform and quality

### STK-041 iOS and Android

The learner apps shall run on iOS and Android phones.

```req
id: STK-041
title: iOS and Android
type: constraint
status: approved
priority: must
phase: launch
parents: BG-002
sources: D-026, D-038, D-103, D-110
rationale: The product vision targets both platforms. The SyRS sets the supported operating system versions. The pilot runs only on Android, and iPhone comes with the launch (D-110).
```

### STK-042 Country-specific packages

The business owner shall be able to add packages for another country, with that country's test format and languages, without changing the app code.

```req
id: STK-042
title: Country-specific packages
type: functional
status: approved
priority: must
phase: later
parents: BG-006
sources: D-006, OPP-06
rationale: The country order is Sweden, Norway, Denmark and Finland (D-006), and each country has its own test format and languages. The content model shall allow this from the start.
```

### STK-043 More licence packages

The business owner shall be able to add a package for another licence with a theory test, such as moped, motorcycle, truck, bus or taxi, without changing the app code.

```req
id: STK-043
title: More licence packages
type: functional
status: approved
priority: must
phase: later
parents: BG-002
sources: D-010, D-036, OPP-08
rationale: D-010 lists the categories in demand and requires a generic platform. D-036 sets the order after the pilot.
```

### STK-044 Personal data in the EU/EEA

All personal data shall be stored and processed within the EU/EEA.

```req
id: STK-044
title: Personal data in the EU/EEA
type: constraint
status: approved
priority: must
phase: pilot
parents: BG-002, BG-007
sources: D-027, A-001
rationale: GDPR and the trust of learners and schools. This includes AI processing of what learners write to the coach (D-027).
```

### STK-045 Data minimisation

The product shall collect only the personal data that the functions used by the person need.

```req
id: STK-045
title: Data minimisation
type: constraint
status: approved
priority: must
phase: pilot
parents: BG-002
sources: A-001
rationale: Data minimisation is a GDPR principle. Private learners give only what their functions need. School enrolment data comes with the school model.
```

### STK-053 Personal data rights

The user shall be able to access, correct and delete their personal data from within the product.

```req
id: STK-053
title: Personal data rights
type: constraint
status: approved
priority: must
phase: launch
parents: BG-002, BG-004
sources: A-001
rationale: GDPR gives these rights to every user, and Apple requires that an account created in an app can be deleted in the app. During the pilot, the PO handles requests manually.
```

### STK-046 Capacity

The product shall serve 50,000 monthly active users and shall be able to grow to 500,000 without a redesign.

```req
id: STK-046
title: Capacity
type: quality
status: approved
priority: must
phase: launch
parents: BG-002, BG-005
sources: D-025
rationale: This is the PO's capacity target (D-025). The SyRS sets response times at this load.
```

### STK-047 Practice without AI

The learner shall be able to practise and take exam simulations when the AI functions are unavailable.

```req
id: STK-047
title: Practice without AI
type: quality
status: approved
priority: must
phase: pilot
parents: BG-003, BG-004
sources: D-014
rationale: AI is business-critical (D-014), so an AI outage shall not stop core study.
```

### STK-055 AI cost cap

The product shall stop making paid AI calls for the rest of the month when their cost reaches the monthly cap approved by the business owner.

```req
id: STK-055
title: AI cost cap
type: constraint
status: approved
priority: must
phase: pilot
parents: BG-001
sources: D-039, D-042
rationale: The PO approved live AI calls in the pilot only within a hard cap of at most SEK 500 per month (D-042). When the cap is reached, practice continues without the coach, see STK-047.
```

### STK-048 No advertising

The product shall show no advertising.

```req
id: STK-048
title: No advertising
type: constraint
status: approved
priority: must
phase: pilot
parents: BG-004
sources: D-017, A-003
rationale: Ads disturb concentration and lower trust. The free tier is ad-free too (D-017).
```

### STK-056 Responsive and stable apps

The learner shall be able to use the learner apps without delays or crashes that interrupt their study.

```req
id: STK-056
title: Responsive and stable apps
type: quality
status: approved
priority: must
phase: pilot
parents: BG-004, BG-001
rationale: Recent reviews of the leading competitor describe instability and screens that stay empty while loading. Stability drives the store rating (BG-004). The SyRS sets the measurable limits.
```

### STK-057 Protection of accounts and personal data

The product shall protect accounts and personal data against unauthorised access.

```req
id: STK-057
title: Protection of accounts and personal data
type: constraint
status: approved
priority: must
phase: pilot
parents: BG-002, BG-007
sources: A-001
rationale: GDPR requires appropriate security for personal data, and learners, guardians and schools must be able to trust the product with identity and payment-related data.
```

### STK-059 Licence terms of third-party software

The product shall meet the licence terms of the third-party software that it contains.

```req
id: STK-059
title: Licence terms of third-party software
type: constraint
status: approved
priority: must
phase: pilot
parents: BG-001, BG-002
sources: D-107
rationale: Open-source licences such as MIT, BSD and Apache-2.0 require the copyright and licence notices to come with every copy of the software, and the pilot APK for the testers is already a copy (D-107).
```

### STK-060 Corrections without a new installation

The business owner shall be able to deliver corrections of the learner app and its content to the installed apps without the users installing a new version.

```req
id: STK-060
title: Corrections without a new installation
type: functional
status: approved
priority: must
phase: pilot
parents: BG-001, BG-004
sources: D-113
rationale: Content errors must be fixed within 7 days in the pilot (D-040), and a new version in a store waits for the store's review. The PO asked for over-the-air updates (D-113).
```

### 5.8 Pilot constraints

### STK-049 Pilot scope

The pilot shall contain the car B package for Sweden only.

```req
id: STK-049
title: Pilot scope
type: constraint
status: approved
priority: must
phase: pilot
parents: BG-001
sources: D-036
rationale: One package shortens the time to the pilot (D-036).
```

### STK-050 Closed pilot

The pilot shall be available only to testers invited by the PO.

```req
id: STK-050
title: Closed pilot
type: constraint
status: approved
priority: must
phase: pilot
parents: BG-001
sources: D-038
rationale: A closed pilot needs no company and no store accounts, and lets us fix errors before the public sees them (D-038).
```

### STK-051 Pilot installation without store accounts

Invited testers shall be able to install the pilot on Android phones without the business owner paying for store developer accounts.

```req
id: STK-051
title: Pilot installation without store accounts
type: constraint
status: approved
priority: must
phase: pilot
parents: BG-001
sources: D-038, D-039, D-103, D-110
rationale: An installable package on Android avoids the store fees during the pilot (D-038). The pilot runs only on Android (D-110).
```

### STK-052 Pilot at zero cost

The pilot shall run without recurring or one-off costs, except costs that the PO has approved in advance.

```req
id: STK-052
title: Pilot at zero cost
type: constraint
status: approved
priority: must
phase: pilot
parents: BG-001
sources: D-039, D-042
rationale: The PO decided that the pilot starts free (D-039). The live AI coach is the first approved cost, within a cap (D-042).
```

## 6. Answered questions

The PO's answers to these questions completed the business goals. The questions are in section I of [questions-iteration-0.md](../00-inception/questions-iteration-0.md).

| ID | Question | Decision | Affects |
|---|---|---|---|
| Q-040 | Pilot exit criteria | D-040 | BG-001 |
| Q-041 | Targets for the business goals | D-041 | BG-002 to BG-007 |
| Q-042 | Live AI coach in the pilot | D-042 | STK-007, STK-052, STK-055 |

## Change log

| Version | Date | Change |
|---|---|---|
| 0.1 | 2026-12-05 | First draft with BG-001 to BG-007 and STK-001 to STK-054. |
| 1.0 | 2026-12-05 | Baseline. Targets for BG-001 to BG-007 from D-040 and D-041. STK-007 moved to the pilot and STK-055 added (D-042). All requirements approved. |
| 1.1 | 2026-12-05 | Change request from the SyRS work: STK-056 (responsive and stable apps) and STK-057 (protection of accounts and personal data) added, because performance, stability and security requirements had no stakeholder parent. STK-021 moved from the pilot to the public launch and scenario S-5 updated, because the pilot has no BankID (D-102). Approved by the PO's merge. |
| 1.2 | 2026-12-05 | Change request for D-043: STK-021 now covers other Swedish eIDs, and STK-058 lets a guardian buy for a learner under 18 without BankID. Approved by the PO's merge. |
| 1.3 | 2026-12-05 | Change request for D-103: the pilot runs on Android. STK-041 moved to the launch and STK-051 limited to Android. Approved by the PO's merge. |
| 1.4 | 2026-12-08 | Change request for D-107: STK-059 requires the product to meet the licence terms of the third-party software that it contains. |
| 1.5 | 2026-12-10 | Change request for D-110: the rationales of STK-041 and STK-051 say that the pilot runs only on Android. No statement changes. |
| 1.6 | 2026-12-10 | Change request for D-113 and D-114: STK-060 lets the business owner deliver corrections without a new installation. STK-061 and STK-062 let the business owner give access without payment and end it. |
| 1.7 | 2026-12-14 | Change request for D-127: STK-063 lets the learner pay with Klarna from the launch. |
| 1.8 | 2026-12-18 | Change request for D-140: STK-064 lets a learner whose account is new tell the product what to call them, their picture, their licence, how far they have come and when their test is. |
| 1.9 | 2026-12-20 | Change request for D-144 to D-147: STK-065 lets the learner act in traffic situations and see the consequence, STK-066 trains hazard perception from the launch, and STK-067 names the misunderstandings that wrong answers show. STK-011 makes the theory lessons with animated scenes, STK-018 reads them aloud, and STK-025 puts traffic situations in the free tier. STK-026 and STK-027 move from the pilot to the launch, because payments wait until all functions work well (D-145). Scenario S-5 takes no payments, scenario S-6 shows the simulator, and the scope leaves out what D-147 says no to. |
| 1.10 | 2026-12-20 | Change request for the plan (D-151 to D-155): STK-068 lets the learner find out which moments of the theory they have understood, and STK-069 lets them study every goal of the authority's course plan. STK-011, the theory lessons, and STK-012, the study plan, move from the launch to the pilot, because Din plan and the book are part of the pilot's Home (D-148, D-154). Scenario S-7 follows a learner through Din plan and the book. |
| 1.11 | 2026-12-24 | D-198: the name is Teoriproffs in place of the working name. The state of a learner who would pass the test is named provklar. No requirement changes its meaning (WP-159). |
| 1.12 | 2026-12-24 | Change request for D-203: STK-026 sells a package for 1, 3 or 12 months in place of 3, 6 or 12, and a purchase of all packages waits until there is more than one. It is in review until the PO has accepted it (WP-080). |
| 1.13 | 2026-12-25 | Change request for D-203, which the PO decided in chat: the account is enough to buy and use a package, without BankID or another eID, and the pass guarantee gives more time in place of money back. STK-021 ties paid access to the account alone, STK-029 gives 60 free days, STK-030 checks the uploaded result, and a guardian of STK-058 needs no BankID. The PO's merge approves them (WP-080). |
| 1.14 | 2026-12-25 | STK-026 is approved, as the PO decided the access periods in chat (D-203). The PO's merge baselines it (WP-080). |
| 1.15 | 2026-12-25 | Drafts for D-209: STK-070 lets the learner ask how something works in traffic and see it happen, and STK-071 lets the learner meet the places on their own road. The PO approved the two flows the same day (D-210) and approves the wording with the design of the simulator (WP-102). |
| 1.16 | 2026-12-26 | STK-070 is approved with the design of S34 (D-211), and the PO's merge baselines it. STK-071 waits for the design of the learner's own road (WP-102). |
