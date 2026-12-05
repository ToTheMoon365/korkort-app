---
id: DEC-LOG
title: Decision Log
type: register
status: living document
version: 0.1
date: 2026-12-05
owner: Claude (senior systems engineer)
approver: Product Owner
---

# Decision Log

Decision `D-nnn` records the Product Owner's answer to question `Q-nnn` in [fragor-iteration-0.md](../00-inception/fragor-iteration-0.md). Decisions made later get numbers from D-100. Requirements cite decisions in their `sources` attribute.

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
| D-010 | The categories in demand are car B, moped AM, motorcycle A, bus D and truck C. The platform supports any theory test as a package. Pilot scope is open in Q-036. | Q-010 | Decided | 2026-12-05 |
| D-011 | A package contains questions with explanations, theory sections, road signs, images, read-aloud and an exam simulation that matches the authority's test. Video comes later. | Q-011 | Decided | 2026-12-05 |
| D-012 | There is no budget for driving-instructor review during the pilot, and free material is used. Competitor content, including Teoricentralen's, is never used. The content strategy is open in Q-037. | Q-012 | Pending | 2026-12-05 |
| D-013 | A web-based content tool exists in addition to the app. | Q-013 | Decided | 2026-12-05 |
| D-014 | AI is business-critical. The AI capabilities are the core of the product and need high availability and quality. | Q-014 | Decided | 2026-12-05 |
| D-015 | A pass guarantee is offered, with eligibility based on logged learner engagement. | Q-015 | Decided | 2026-12-05 |
| D-016 | Short term: time-limited packages of 3, 6 or 12 months and an all-in bundle, without auto-renewal, sold to private learners. Long term: school licences paid by driving schools. | Q-016 | Decided | 2026-12-05 |
| D-017 | A free tier offers a limited set of questions and one test, without ads. | Q-017 | Decided | 2026-12-05 |
| D-018 | Web checkout with Swish and card is the main and cheapest channel. In-app purchase is also offered in the apps because the stores require it for consumer content. Schools are invoiced outside the stores. | Q-018 | Delegated | 2026-12-05 |
| D-019 | Paid access is bound to a verified person through BankID, via an eID broker that also covers the other Nordic eIDs, to prevent account sharing. | Q-019 | Decided | 2026-12-05 |
| D-020 | One account works on all devices. Gift codes and school codes come later. | Q-020 | Decided | 2026-12-05 |
| D-021 | Learners from age 15 have their own accounts and can link a guardian or supervisor. | Q-021 | Decided | 2026-12-05 |
| D-022 | Student web version: the answer is ambiguous and needs clarification. | Q-022 | Pending | 2026-12-05 |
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
