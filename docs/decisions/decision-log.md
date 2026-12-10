---
id: DEC-LOG
title: Decision Log
type: register
status: living document
version: 0.14
date: 2026-12-10
owner: Claude (senior systems engineer)
approver: Product Owner
---

# Decision Log

Decision `D-nnn` records the Product Owner's answer to question `Q-nnn` in [questions-iteration-0.md](../00-inception/questions-iteration-0.md). Decisions made later get numbers from D-100. Requirements cite decisions in their `sources` attribute.

Status values: **Decided** by the PO, **Delegated** to Claude by the PO, **Pending** further input.

| ID | Decision | Source | Status | Date |
|---|---|---|---|---|
| D-001 | The working brand is "Kortklar". It is not final. A company is formed when needed; the near-term goal is a pilot. | Q-001 | Decided | 2026-12-05 |
| D-002 | Year-one goals: paying users, share of users who pass the official test, store rating, downloads, free-tier usage, and the reasons users stop. | Q-002 | Decided | 2026-12-05 |
| D-003 | Release as soon as possible without trading away quality. A pilot comes first. | Q-003 | Decided | 2026-12-05 |
| D-004 | The team is the PO and Claude, supported by specialized AI agents. There is no budget for external experts during the pilot. | Q-004 | Decided | 2026-12-05 |
| D-005 | Release 1 targets private learners and supervisors. The long-term strategic goal is a business system for driving schools that wins schools from Teoricentralen. | Q-005 | Decided | 2026-12-05 |
| D-006 | Country order is Sweden, Norway, Denmark, Finland, with country-specific packages. | Q-006 | Decided | 2026-12-05 |
| D-007 | Launch languages are Swedish, English, Arabic and Somali. Read-aloud and per-question language switching exist from the start. Arabic requires right-to-left layout. | Q-007 | Decided | 2026-12-05 |
| D-008 | The main competitive advantages are AI, content quality and language breadth. | Q-008 | Decided | 2026-12-05 |
| D-009 | The key learner pain is static, repetitive questions. Practice shall be varied and adaptive. | Q-009 | Decided | 2026-12-05 |
| D-010 | The categories in demand are car B, moped AM, motorcycle A, bus D and truck C. The platform supports any theory test as a package. Pilot scope is set in D-036. | Q-010 | Decided | 2026-12-05 |
| D-011 | A package contains questions with explanations, theory sections, road signs, images, read-aloud and an exam simulation that matches the authority's test. Video comes later. | Q-011 | Decided | 2026-12-05 |
| D-012 | There is no budget for driving-instructor review during the pilot, and free material is used. Competitor content, including Teoricentralen's, is never used. The content strategy is set in D-037. | Q-012 | Decided | 2026-12-05 |
| D-013 | A web-based content tool exists in addition to the app. | Q-013 | Decided | 2026-12-05 |
| D-014 | AI is business-critical. The AI capabilities are the core of the product and need high availability and quality. | Q-014 | Decided | 2026-12-05 |
| D-015 | A pass guarantee is offered, with eligibility based on logged learner engagement. | Q-015 | Decided | 2026-12-05 |
| D-016 | Short term: time-limited packages of 3, 6 or 12 months and an all-in bundle, without auto-renewal, sold to private learners. Long term: school licences paid by driving schools. | Q-016 | Decided | 2026-12-05 |
| D-017 | A free tier offers a limited set of questions and one test, without ads. | Q-017 | Decided | 2026-12-05 |
| D-018 | Web checkout with Swish and card is the main and cheapest channel. In-app purchase is also offered in the apps because the stores require it for consumer content. Schools are invoiced outside the stores. | Q-018 | Delegated | 2026-12-05 |
| D-019 | Paid access is bound to a verified person through BankID, via an eID broker that also covers the other Nordic eIDs, to prevent account sharing. | Q-019 | Decided | 2026-12-05 |
| D-020 | One account works on all devices. Gift codes and school codes come later. | Q-020 | Decided | 2026-12-05 |
| D-021 | Learners from age 15 have their own accounts and can link a guardian or supervisor. | Q-021 | Decided | 2026-12-05 |
| D-022 | There is no student web version in release 1. The content tool and the admin tools are web-based regardless. | Q-022 | Decided | 2026-12-05 |
| D-023 | Purchased packages work fully offline and sync when online. | Q-023 | Decided | 2026-12-05 |
| D-024 | Accessibility target is WCAG 2.2 level AA. | Q-024 | Decided | 2026-12-05 |
| D-025 | Capacity target is 50,000 monthly active users in year one, with headroom to grow tenfold. | Q-025 | Decided | 2026-12-05 |
| D-026 | Claude selects the technology as senior engineer and records it in ADRs. The product shall use current technology and feel outstanding. Expo is accepted as the starting point, and the pilot is built on the production stack, not on a throwaway prototype. | Q-026 | Delegated | 2026-12-05 |
| D-027 | Claude selects the cloud provider in an ADR. Data stays in an EU region. | Q-027 | Delegated | 2026-12-05 |
| D-028 | GitHub hosts code, requirements, backlog and CI. | Q-028 | Delegated | 2026-12-05 |
| D-029 | Requirements, code and commits are written in English. App texts are written in the supported languages. Conversation with the PO is in Swedish. | Q-029 | Decided | 2026-12-05 |
| D-030 | Requirements follow an ISO/IEC/IEEE 29148 chain with automated trace checks. Claude acts as senior systems engineer. | Q-030 | Decided | 2026-12-05 |
| D-031 | Work flows continuously: epics are broken into work packages, and the PO decides which deliveries ship. | Q-031 | Decided | 2026-12-05 |
| D-032 | The PO approves baselines, pull requests and releases. Claude drafts requirements and writes code and tests. | Q-032 | Decided | 2026-12-05 |
| D-033 | Protected main, short-lived feature branches, pull requests, Conventional Commits with requirement references and semantic versioning. Release branches `release/RBnnn` are always buildable and demoable with one command. | Q-033 | Decided | 2026-12-05 |
| D-034 | Process skills guide and warn locally, and CI blocks violations. Commit messages are also checked by a local hook, because they are expensive to fix after a push. | Q-034 | Delegated | 2026-12-05 |
| D-035 | Long term, the product is sold through driving schools together with a business system. Short term, it is sold directly to learners, with school licences, activation codes and a basic teacher view designed in from the start. | Q-035 | Decided | 2026-12-05 |
| D-036 | The pilot contains car B only. Moped AM and motorcycle A follow, then truck C and bus D. | Q-036 | Decided | 2026-12-05 |
| D-037 | For the pilot, AI agents write original questions from public sources such as statutes, regulations and official syllabi. Every question cites the provision it is based on. A second AI agent verifies each question against its source, and the PO approves samples before publication. The approach is reviewed before public launch, and a driving instructor reviews content when revenue allows. | Q-037 | Decided | 2026-12-05 |
| D-038 | The pilot is closed and limited to invited testers. It is distributed at no cost: through Expo Go on iOS and an installable package on Android, without store developer accounts. No company is needed during the pilot. Forming the company is a PO decision gate before public launch, because real payments, production BankID and store publishing require it. Recommended size: 20 to 50 testers for four to six weeks. | Q-038 | Delegated, amended by D-103 | 2026-12-05 |
| D-039 | The pilot, meaning a demo and a test version, runs at zero cost. It uses free service tiers, the BankID test environment and payment providers in test mode. AI content is generated by the development agents, so it has no running cost. Any recurring or one-off cost, such as store developer accounts or live AI calls from the app, requires PO approval first. | Q-039 | Decided, amended by D-042, D-102 and D-104 | 2026-12-05 |
| D-040 | The pilot is successful when all five criteria are met: at least 20 invited testers use the app for at least four weeks; at least 50% of them still use it every week in week four; at least 60% answer in a survey that they would pay for it; testers rate it at least 4 out of 5 on average; and every reported content error is resolved within 7 days. | Q-040 | Decided | 2026-12-05 |
| D-041 | Targets counted from the Swedish public launch: 3,000 paying learners in the first 12 months; at least 60% first-attempt pass rate among users who report their result; an average rating of at least 4.6 in both stores; 30,000 downloads and at least 8% of free users buying within 30 days; Norway launched within 12 months; 5 driving schools with active licences within 24 months. | Q-041 | Decided | 2026-12-05 |
| D-042 | The pilot includes the live AI coach. Its paid AI calls have a hard monthly cap of at most SEK 500, enforced by the backend. Claude presents a cost estimate based on the chosen provider's current prices, and the PO gives the final go before live calls are switched on. | Q-042 | Decided, estimate approved in D-105 | 2026-12-05 |
| D-043 | Learners without BankID: a guardian with BankID can buy for a learner aged 15 to 17 who has no BankID. The learner then signs in with a one-time code sent to their own email address, and the account can be signed in on only one device at a time. Adults without BankID can verify with another Swedish eID, such as Freja eID. | Q-043 | Decided | 2026-12-05 |
| D-100 | All project documentation is written in English, including inception material, the README, process documents and decision records, so that an English-speaking developer can take over the project. This extends D-029. Store names, legal terms and quotes from Swedish sources may stay in the original language. Conversation with the PO stays in Swedish. | PO request in chat | Decided | 2026-12-05 |
| D-101 | The PO approves a pull request by merging it. GitHub does not let the author of a pull request approve it, and pull requests are opened from the PO's account, so branch protection requires the CI check but no review approval. Claude never merges. | PR #1 | Delegated | 2026-12-05 |
| D-102 | The pilot has no BankID. BankID comes at the public launch. Pilot testers sign in with a one-time code sent by email and get the car B package through their invitation, so there are no passwords in the pilot either. This amends D-039, which planned the BankID test environment for the pilot. | PO in chat | Decided | 2026-12-05 |
| D-103 | The pilot runs on Android. iPhone is included only if Expo Go works for invited testers at no cost and with little effort; no more time is spent on it otherwise. iOS is required from the public launch. This amends D-038. | PO in chat | Decided, amended by D-110 | 2026-12-05 |
| D-104 | The pilot's database runs on Scaleway's managed PostgreSQL from the start, at about €12 to €13 per month before VAT, plus a few cents per month for private container images. Everything else stays on free plans. A billing alert at €15 per month warns of anything more, and further costs need PO approval first. Production uses the same setup (ADR-003). This amends D-039. | PO in chat | Decided | 2026-12-06 |
| D-105 | The pilot's AI coach uses Claude Haiku 5.5 through Amazon Bedrock's EU inference profile (ADR-005). The estimate is about SEK 18 per month at expected use and at most about SEK 255 per month if all 50 testers ask 20 questions every day. VAT counts within the SEK 500 cap. The PO chose the model with this estimate in hand, which approves the cost under D-042. Live calls start only after the coach passes the quality tests (SYS-031, SYS-034). If Haiku 5.5 fails them in any language, Claude proposes Claude Sonnet 5.5 with a new estimate and the PO decides. Development calls and evaluation runs are paid from the same cap. | PO in chat | Decided | 2026-12-06 |
| D-106 | Work can be resumed from any computer and in any new session at any moment, because the PO works on more than one computer. GitHub holds the state of the work, not a local machine: the work branch is pushed after every commit that builds, and a draft pull request keeps a Progress section with what is done, the next step and the open questions (process handbook, section 7). | PO in chat | Decided | 2026-12-08 |
| D-107 | The learner apps show the copyright and licence notices of the open-source software that they contain, from the pilot on. The licences of the libraries apply to every copy that is distributed, so also to the pilot APK for the testers. | PO in chat | Decided | 2026-12-08 |
| D-108 | The car B exam simulation takes 14 questions from each of the five test areas. Trafikverket does not say how many questions each area gives, so the split stays even until real data justify another one. The split is content data in the package definition and can change with a content release (RISK-002). | PO in chat | Decided | 2026-12-10 |
| D-109 | When the pilot starts, the car B question bank has at least 300 published questions, at least 60 in each test area (SYS-170). Fewer would repeat too soon in practice, and the readiness estimate needs 150 answered questions. | PO in chat | Decided | 2026-12-10 |
| D-110 | The pilot runs only on Android. iPhone waits for the public launch, where it comes through the App Store. Expo Go would send iPhone testers' data to Expo in the United States, which SYS-138 and SYS-139 do not allow (ADR-010). SYS-168 and SWR-APP-138 are deprecated. This amends D-103. | PO in chat | Decided | 2026-12-10 |
| D-111 | The system tests run on an Android emulator in a nightly CI job, not on the PO's Mac. The job stays within the free GitHub Actions minutes (D-039, RISK-003). | PO in chat | Decided | 2026-12-10 |
| D-112 | The PO will provide a design document that shows how the apps look. Until it comes, the screens have a simple design so that the app can be tested quickly, and visual design work waits for the document. The rules on accessibility, languages and right-to-left layout apply all the time. | PO in chat | Decided | 2026-12-10 |
| D-113 | The learner app gets over-the-air updates of its code and bundled content, in the pilot and after the launch, from the system's own update server in the EU (ADR-010). Corrections then reach the users without a new installation (STK-060). | PO in chat | Decided | 2026-12-10 |
| D-114 | The business owner can give packages away without payment and take the access back (STK-061, STK-062). In the pilot, the business owner can end a tester's access before the end date of the invitation. From the launch, the business owner creates free access codes for a package and an access period, gives them to anyone, and can void an unused code or end the access that a code gave. A code is redeemed on the web pages, because Apple's App Review Guidelines (3.1.1) do not let an app unlock content with its own codes. The access then reaches the app as an entitlement. | PO in chat | Decided | 2026-12-10 |
