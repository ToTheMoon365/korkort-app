---
id: INC-002
title: Questions and Assumptions for the System Requirements
type: input
iteration: 0
status: answered
version: 0.9
date: 2026-12-05
author: Claude (draft)
reviewer: Product Owner
---

# Questions and Assumptions for the System Requirements

All answers from 2026-12-05 are recorded, including the follow-up in section H, and the decisions are in [decision-log.md](../decisions/decision-log.md). The Product Owner answers in the chat with the question number: "ok" accepts the proposal, otherwise the PO gives their own answer. Answers are recorded under **Answer** and become traceable decisions with the ID D-nnn that the system requirements cite.

The PO answered in Swedish. The answers below are faithful English translations.

Questions Q-005, Q-006, Q-010, Q-012, Q-016, Q-019 and Q-035 drive the system requirements the most.

## A. Vision and business

### Q-001 Product name and company
- **Question:** Do you have a product name and a company, or do we use a working name for now?
- **Why:** A publisher account as an organisation in the App Store requires a D-U-N-S number. The company also affects payment solutions, VAT and contracts.
- **Proposal:** Kortklar as the umbrella brand, see [name-proposals.md](name-proposals.md). The working name korkort-app applies until a decision is made.
- **Answer (2026-12-05):** A company can be started at any time. The goal is to run a pilot. We go with Kortklar, but the name is not final. Decision: D-001.

### Q-002 Goals for the first year
- **Question:** Which goals shall we steer towards during the first year?
- **Why:** The business goals are the top of the traceability chain. Every requirement shall be justified by a goal.
- **Proposal:** Three measurable goals, for example the number of paying users, the share of our users who pass the test and the rating in the stores.
- **Answer (2026-12-05):** Agreed. Also add the number of downloads, use of the free version and why people choose not to continue. Decision: D-002.

### Q-003 Timeline
- **Question:** Is there a date you are aiming for with the first store release?
- **Why:** The date determines how large the first release can be.
- **Proposal:** We set a date when the system requirements are prioritised.
- **Answer (2026-12-05):** As soon as possible. The project is not complicated, but it shall be delivered with quality. Decision: D-003.

### Q-004 Resources and budget
- **Question:** Is it just you and me, or is there a budget for driving instructors, an illustrator, translators, a designer and a lawyer?
- **Why:** Content is the largest cost and the most important quality factor.
- **Proposal:** None.
- **Answer (2026-12-05):** You and me and many other AI agents. Decision: D-004.

## B. Target group and market

### Q-005 Target groups in the first release
- **Question:** Which target groups does the first release serve: private learners, learners through a driving school, supervisors and parents, driving schools or professional drivers?
- **Why:** Each target group brings its own roles, permissions and flows.
- **Proposal:** Private learners and supervisors first. The architecture shall support driving schools later.
- **Answer (2026-12-05):** The long-term goal is to sell the product as a business system to driving schools. I want to challenge Teoricentralen and make schools choose us. It is an important long-term goal. Decision: D-005.

### Q-006 Countries and order
- **Question:** In which order shall we enter the countries?
- **Why:** Test formats, rules, languages and payment habits differ between the countries.
- **Proposal:** Sweden first, then Norway, Denmark and Finland. Each country gets its own packages.
- **Answer (2026-12-05):** Agreed. Decision: D-006.

### Q-007 Languages
- **Question:** Which languages shall be in the first release and in which order afterwards?
- **Why:** Language support affects the content model, the translation flow and the cost.
- **Proposal:** Swedish and English first. Then Arabic, Persian, Somali and Tigrinya, then the other test languages. Read-aloud and per-question language switching are built in from the start.
- **Answer (2026-12-05):** Swedish and English, and Arabic and Somali primarily. Decision: D-007.

### Q-008 Main competitive advantage
- **Question:** What shall be our main competitive advantage?
- **Why:** The competitive advantage drives the backlog priorities.
- **Proposal:** Content quality, language breadth and an AI coach.
- **Answer (2026-12-05):** Agreed. AI is the key to success. Decision: D-008.

### Q-009 Competitors' weaknesses
- **Question:** What do you think iKörkort, Trafiko and the others do badly today?
- **Why:** Your experience of the products is important input for the stakeholder needs.
- **Proposal:** None.
- **Answer (2026-12-05):** I don't know, but personally I get bored by static questions that repeat themselves. The lack of AI makes you lose interest. Decision: D-009.

### Q-035 The driving school channel and business system
- **Question:** Shall we eventually sell through driving schools and build a business system for them, as Teoricentralen does?
- **Why:** Teoricentralen had revenue of SEK 31.0 million in 2025 with a 37% profit margin by combining the theory app with booking, payment and communication for driving schools. The consumer app iKörkort had revenue of SEK 8.3 million. The choice affects the system boundary and the architecture from the start. See [competitor-teoricentralen.md](competitor-teoricentralen.md).
- **Proposal:** Start with direct sales to learners, but build in support for school licences, activation codes and a basic teacher view from the start. A full business system for driving schools becomes a separate decision after the first release.
- **Answer (2026-12-05):** Answered in Q-005: yes, in the long term. In the short term, direct sales to private learners. Decision: D-035.

## C. Content and packages

### Q-010 Packages
- **Question:** Which packages shall be in the first release and which later?
- **Why:** The packages drive content production and how generic the platform must be.
- **Proposal:** Car B first, then moped AM and motorcycle. The platform is built generic so that any theory test can become a package, for example heavy vehicles, taxi, YKB (professional driver competence), boat or hunting.
- **Answer (2026-12-05):** Car, moped, motorcycle, bus and truck are the categories most in demand. Decision: D-010.

### Q-011 Package contents
- **Question:** What shall a package contain?
- **Why:** Each content type brings its own requirements on editor tools, storage and download.
- **Proposal:** Questions with explanations, theory sections, road signs, images, read-aloud and an exam simulation that mirrors the authority's test. Video comes later.
- **Answer (2026-12-05):** Agreed. Decision: D-011.

### Q-012 Content production
- **Question:** Who writes the questions and who reviews them?
- **Why:** Trafikverket's test questions are not public, so we must write our own. Errors in questions are the most common criticism of the competitors.
- **Proposal:** A certified driving instructor reviews every question before publication. Every question is linked to an element of Transportstyrelsen's syllabus.
- **Answer (2026-12-05):** I cannot afford to hire a driving instructor. We shall use all the free material we can get hold of for the pilot, and then we have the architecture when real data comes in. I have an account with Teoricentralen that has all the content we can use. Comment: Teoricentralen's content must not be used, see Q-037. Decision: D-012.

### Q-013 Editor tool
- **Question:** Do we need our own web tool to write, review, version and publish content?
- **Why:** Without a tool, the content flow is neither traceable nor scalable.
- **Proposal:** Yes, as a separate subsystem with a review flow.
- **Answer (2026-12-05):** Yes, in addition to the app. Decision: D-013.

### Q-014 AI
- **Question:** How shall AI be used in the product?
- **Why:** AI can give the learner great value but also incorrect content.
- **Proposal:** An AI coach that explains mistakes and creates adaptive tests. AI may propose content but never publish anything without human review.
- **Answer (2026-12-05):** AI is our key player. If it fails, everything else fails. We shall have something the others do not have. Decision: D-014.

### Q-015 Pass guarantee
- **Question:** Shall we offer money back if the learner does not pass the test?
- **Why:** It is standard among the leaders in the Nordics and requires rules for what counts as enough study.
- **Proposal:** Yes, with clear conditions, for example that the learner has passed a certain number of exam simulations.
- **Answer (2026-12-05):** Agreed, but then we shall log the learner's engagement. Otherwise we lose money when people buy but don't study and then want their money back. Decision: D-015.

## D. Purchase and accounts

### Q-016 Pricing model
- **Question:** Which pricing model do you want?
- **Why:** The pricing model drives purchase flows, entitlement logic and the integration with the stores.
- **Proposal:** Time-limited access per package of 3, 6 or 12 months, an all-in package and no automatic renewals.
- **Answer (2026-12-05):** Short term to private learners, before we reach the ultimate goal of driving schools buying our system. Then we use Teoricentralen's model. Decision: D-016.

### Q-017 Free tier
- **Question:** Shall there be a free tier or a trial period?
- **Why:** A free sample is common among the competitors and affects how many buy.
- **Proposal:** A free sample with a limited number of questions and one test, without ads.
- **Answer (2026-12-05):** Yes. Decision: D-017.

### Q-018 Payment channel
- **Question:** How shall users be able to pay?
- **Why:** Apple and Google generally require their own payment systems for digital content in the app. Web purchases have lower fees and enable Swish and Klarna.
- **Proposal:** In-app purchase from the start. Web purchase with Swish, Klarna and card when driving schools and gift codes arrive.
- **Answer (2026-12-05):** Which option saves us the most money? The decision is delegated to Claude. Decision: D-018.

### Q-019 Login
- **Question:** You wrote that users get a login as in other driving licence apps. Do you mean an account users create themselves, or credentials received after purchase or from a driving school? Which login methods do you want?
- **Why:** Login drives the identity solution, security requirements and the link to purchases.
- **Proposal:** Own account with email, Apple or Google. BankID only when we need strong identification, for example towards driving schools.
- **Answer (2026-12-05):** BankID, because then users cannot give their account to someone else when they are done. Otherwise we lose customers. Decision: D-019.

### Q-020 Purchases across devices, gifts and codes
- **Question:** Shall a purchase apply on all devices, and shall users be able to give packages away or get a code from a driving school?
- **Why:** It affects the account model, entitlements and the payment integration.
- **Proposal:** One account that works on all devices. Gift codes and driving school codes later.
- **Answer (2026-12-05):** Yes. Decision: D-020.

### Q-021 Minors
- **Question:** How do we handle learners under 18?
- **Why:** Minors affect consent, purchases and the link to a parent.
- **Proposal:** Learners from age 15 get their own account and can link a parent or supervisor who sees their progress.
- **Answer (2026-12-05):** Yes. Decision: D-021.

## E. Quality and platform

### Q-022 Web version
- **Question:** Is a web version for learners needed?
- **Why:** Several competitors have a web version and sync between devices.
- **Proposal:** Not in the first release. The editor and admin tools are web-based regardless.
- **Answer (2026-12-05):** Yes. Clarified the same day: we can wait. No web version for learners in the first release. Decision: D-022.

### Q-023 Offline
- **Question:** Shall the app work without a connection?
- **Why:** Learners often study on the bus, on the train and in the car.
- **Proposal:** Yes. Purchased packages work fully offline and sync when a connection is available.
- **Answer (2026-12-05):** Yes. Decision: D-023.

### Q-024 Accessibility
- **Question:** Which accessibility level do we aim for?
- **Why:** The Swedish Accessibility Act has applied to apps with e-commerce since June 2025, with an exemption for microenterprises. Many learners have dyslexia or Swedish as a second language.
- **Proposal:** WCAG 2.2 level AA as a requirement regardless of the exemption.
- **Answer (2026-12-05):** Yes. Decision: D-024.

### Q-025 Volume and performance
- **Question:** How many users shall the system handle?
- **Why:** The volume drives architecture, costs and performance requirements.
- **Proposal:** 50,000 monthly active users in the first year, with headroom to grow tenfold.
- **Answer (2026-12-05):** Yes. Decision: D-025.

## F. Technology and tools

### Q-026 Technology stack
- **Question:** Shall we build on the same stack as the PO's earlier project AktivitetsKollen: Expo, React Native, NestJS, Prisma and PostgreSQL?
- **Why:** A known stack gives faster development and lower risk.
- **Proposal:** Yes. The decision is made formally as an architecture decision record (ADR) after the system requirements.
- **Answer (2026-12-05):** We shall use the latest technology and the app shall be irresistible. We shall have a way to run a pilot. Expo can be used to start with, but you decide the real app as our primary senior developer. Decision: D-026.

### Q-027 Hosting
- **Question:** Do you have a preference for cloud provider or hosting model?
- **Why:** Hosting affects cost, data protection and which services we can use.
- **Proposal:** An EU region at a major cloud provider. Decided in the architecture phase.
- **Answer (2026-12-05):** You know best. Decision: D-027.

### Q-028 GitHub and backlog
- **Question:** Shall we use GitHub for code, requirements, backlog and CI?
- **Why:** Traceability is simplest when requirements, issues, commits, pull requests and test results are in the same place.
- **Proposal:** Yes. The GitHub CLI login has expired and must be renewed with `gh auth login` before we connect a remote repository. (Done on 2026-12-05.)
- **Answer (2026-12-05):** You know best. Decision: D-028.

### Q-029 Document language
- **Question:** In which language shall requirements, code and commits be written?
- **Why:** The language must be decided before the first baseline.
- **Proposal:** English for requirements, code and commits, because we aim for all of the Nordics. Swedish for the app's texts. The Iteration 0 inputs are written in Swedish.
- **Answer (2026-12-05):** Yes. Decision: D-029. Extended by D-100: all project documentation, including the Iteration 0 inputs, is written in English.

## G. Process

### Q-030 Requirements structure
- **Question:** Which requirements structure and standard shall we follow?
- **Why:** The structure determines how traceability is built and checked.
- **Proposal:** The same document types as in AktivitetsKollen, but with a strict ID scheme and links according to ISO/IEC/IEEE 29148. See the chain below. The traceability matrix is generated automatically and checked in CI.
- **Answer (2026-12-05):** Agreed. You shall act as senior systems engineer. Decision: D-030.

### Q-031 Agile setup
- **Question:** How shall we work in an agile way?
- **Why:** The cadence determines when requirements are baselined and when we show results.
- **Proposal:** Two-week iterations. Each iteration starts with planning and ends with a demo, a retrospective and a tagged baseline.
- **Answer (2026-12-05):** We are two people, and you are senior systems engineer, developer and tester. We work continuously in epics that are broken down into packages. I, as stakeholder and product owner, decide which deliveries ship. Decision: D-031.

### Q-032 Roles and approvals
- **Question:** Who approves requirements, code and releases?
- **Why:** Clear roles are needed for traceable decisions.
- **Proposal:** You are the product owner and approve requirement baselines, pull requests and releases. Claude writes drafts, code and tests.
- **Answer (2026-12-05):** Yes. Decision: D-032.

### Q-033 Git flow
- **Question:** Which git flow shall we follow?
- **Why:** The flow determines how changes are reviewed and traced.
- **Proposal:** A protected main branch, short feature branches, pull requests with review, Conventional Commits with requirement IDs and semantic versioning.
- **Answer (2026-12-05):** Agreed. I want release branches, so that I can check out an RBxxx and build and demo at any time. Decision: D-033.

### Q-034 Process skills
- **Question:** How strictly shall skills and checks monitor the process?
- **Why:** Warnings give flexibility, blocks give guarantees.
- **Proposal:** Three skills: requirements review, development process with a Definition of Ready and a Definition of Done, and git process. They warn locally and block in CI.
- **Answer (2026-12-05):** You know best. Decision: D-034.

## H. Follow-up after the answers on 2026-12-05

### Q-036 Packages in the pilot
- **Question:** Shall the pilot contain only car B, or all five categories?
- **Why:** Each category requires its own content and its own exam simulation. More categories delay the pilot.
- **Proposal:** Only B in the pilot. Then moped AM and motorcycle A, last truck C and bus D.
- **Answer (2026-12-05):** Ok, only car B in the pilot. Then moped AM and motorcycle A, last truck C and bus D. Decision: D-036.

### Q-037 Content without a driving instructor
- **Question:** Do you approve that AI writes original questions from public sources, that a second AI agent verifies each question against its source and that you as product owner approve samples before publication?
- **Why:** Teoricentralen's questions and texts are protected by copyright, and a question bank is also protected as a compilation under section 49 of the Swedish Copyright Act. The account can be used to analyse features, but not the content. Statutes, ordinances and agency regulations, which include the syllabi and the road signs, have no copyright protection under section 9 of the Swedish Copyright Act.
- **Proposal:** Every question cites the provision it is based on. That makes the content traceable and the explanations credible. A driving instructor reviews content when revenue allows.
- **Answer (2026-12-05):** Approved, at least during the pilot phase so that we get a feel for the app. The approach is reviewed again before public launch. Decision: D-037.

### Q-038 Pilot form and the company
- **Question:** Shall the pilot be closed with invited testers through TestFlight and Google Play's internal testing, or public in the stores? When do we start the company?
- **Why:** Production BankID, payment with Swish and card, and an App Store account as an organisation require a company. In a closed pilot, testers can log in with email or test BankID.
- **Proposal:** A closed pilot with 20 to 50 learners for four to six weeks. The company is started before the public launch.
- **Answer (2026-12-05):** I don't know. The decision is therefore delegated to Claude based on the answer to Q-039: a closed pilot with invited testers, distributed for free through Expo Go on iPhone and an installable package on Android. No company is needed during the pilot. The company becomes a decision gate before public launch. Decision: D-038.

### Q-039 Running budget in the pilot
- **Question:** How much may hosting cost per month during the pilot?
- **Why:** AI calls, BankID logins, cloud hosting and developer accounts have running costs. The budget drives model choice and architecture for the AI features.
- **Proposal:** A monthly cap that the AI features are designed to stay under.
- **Answer (2026-12-05):** Everything shall start free. By pilot I mean a demo and a test version. Decision: D-039.

## I. Questions from the stakeholder requirements

These questions complete the business goals in [strs.md](../02-stakeholder/strs.md). The proposals are starting points. The PO can accept, adjust or replace each value.

### Q-040 Pilot exit criteria
- **Question:** When is the pilot good enough for you to decide on company formation and public launch?
- **Why:** BG-001 needs measurable exit criteria. Without them, the pilot has no clear end and the launch decision rests on gut feeling.
- **Proposal:** The pilot is successful when all five criteria are met: at least 20 invited testers use the app for at least four weeks; at least 50% of them still use it every week in week four; at least 60% answer in a survey that they would pay for it; testers rate it at least 4 out of 5 on average; and every reported content error is resolved within 7 days.
- **Answer (2026-12-05):** Ok. Decision: D-040.

### Q-041 Targets for the business goals
- **Question:** Which targets shall the business goals BG-002 to BG-007 have?
- **Why:** You chose what to measure in D-002, but not the target values. The targets decide how we prioritise and when a goal is met.
- **Proposal:** Counted from the Swedish public launch:
  - BG-002: 3,000 paying learners in the first 12 months.
  - BG-003: at least 60% first-attempt pass rate among users who report their result, against 40.6% nationally.
  - BG-004: an average rating of at least 4.6 in both stores (Teoricentralen has 4.7).
  - BG-005: 30,000 downloads and at least 8% of free users buying within 30 days.
  - BG-006: Norway launched within 12 months.
  - BG-007: 5 driving schools with active licences within 24 months.
- **Answer (2026-12-05):** Ok. Decision: D-041.

### Q-042 Live AI coach in the pilot
- **Question:** Shall the pilot include the live AI coach (STK-007), where learners ask follow-up questions and get answers in real time?
- **Why:** AI is our key differentiator (D-008, D-014), so the pilot should show it. But every question to the coach is a paid call to an AI service, and D-039 requires your approval for any cost. Explanations written in advance by the development agents cost nothing and are in the pilot anyway.
- **Proposal:** Yes, with a hard monthly spending cap that the backend enforces, at most SEK 500 per month. I present a cost estimate based on the provider's current prices before you approve. If the answer is no, the coach comes at the public launch.
- **Answer (2026-12-05):** Ok. The cap is approved in principle, and the PO gives the final go after the cost estimate. Decision: D-042.

## J. Questions from the system requirements

### Q-043 Learners without BankID
- **Question:** How shall learners without BankID buy access and sign in after the public launch?
- **Why:** D-019 binds paid access to BankID. That also means learners have no password to forget: on a new phone they sign in with BankID and get everything back (SYS-073, SYS-074). But BankID requires a Swedish personal identity number, and not every learner under 18 has BankID. Without an alternative, these learners cannot buy. The question does not affect the pilot, which has no BankID (D-102).
- **Proposal:** A guardian with BankID can buy for a learner under 18 who lacks BankID. The learner signs in with a one-time code sent to their own email address, and the account is limited to one signed-in device at a time to make sharing harder. Adults without BankID can use another Swedish eID that the eID broker covers, such as Freja eID.
- **Answer (2026-12-05):** Ok. Decision: D-043.

## Assumptions

The assumptions apply until the Product Owner says otherwise. They become requirements or decisions when confirmed.

| ID | Assumption |
|---|---|
| A-001 | All user data is stored within the EU/EEA and handled according to GDPR. |
| A-002 | We write our own content. No questions are copied from authorities or competitors. |
| A-003 | The app shows no ads. |
| A-004 | Exam simulations follow each authority's current format and are updated when the format changes. |
| A-005 | The system consists of mobile apps, a backend with an API, a web-based editor tool and payment integrations. |

## Proposed requirements chain and traceability

```
Business goals (BG)
  └─ Stakeholder needs (STK)
       └─ System requirements (SYS)
            └─ Software requirements per subsystem (SWR-APP, SWR-API, SWR-CMS, SWR-ADM)
                 ├─ User stories in the backlog
                 ├─ Code: commits and pull requests with requirement IDs
                 └─ Test cases (TC) ─ Test results (TR)
```

- Every element has a unique ID, a status and links up and down.
- Decisions (D), questions (Q), assumptions (A), opportunities (OPP) and architecture decisions (ADR) have their own IDs and can be referenced from the requirements.
- A script generates the traceability matrix and stops the build in CI if any requirement lacks a parent, a test or a verification method.
- Requirements are baselined per iteration with a git tag. Changes after a baseline go through a pull request.
- Every requirement shall meet the quality criteria in ISO/IEC/IEEE 29148: necessary, unambiguous, verifiable, feasible, traceable, consistent, complete and singular.

## Change log

| Version | Date | Change |
|---|---|---|
| 0.1 | 2026-12-05 | First draft with Q-001 to Q-034. |
| 0.2 | 2026-12-05 | Q-035 added after the market analysis. |
| 0.3 | 2026-12-05 | PO answers to Q-001 to Q-035 recorded, follow-up questions Q-036 to Q-039 added. |
| 0.4 | 2026-12-05 | Answers to Q-022 and Q-036 to Q-039 recorded. |
| 0.5 | 2026-12-05 | Translated to English (D-100). |
| 0.6 | 2026-12-05 | Section I with Q-040 to Q-042 added from the stakeholder requirements. |
| 0.7 | 2026-12-05 | Answers to Q-040 to Q-042 recorded. |
| 0.8 | 2026-12-05 | Section J with Q-043 added from the system requirements. |
| 0.9 | 2026-12-05 | Answer to Q-043 recorded. |
