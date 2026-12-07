---
id: SRS-001
title: Software Requirements Specification
type: specification
status: approved
version: 1.0
date: 2026-12-07
owner: Claude (senior systems engineer)
approver: Product Owner
sources: SYRS-001 v1.3, ADR-001 to ADR-009
---

# Software Requirements Specification

## 1. Purpose and scope

This specification states the software requirements (SWR) for Kortklar (working name), following ISO/IEC/IEEE 29148. Every software requirement traces to one or more system requirements in the [SyRS](../03-system/syrs.md) and belongs to one subsystem from ADR-001. Test cases in `docs/05-test/` verify the software requirements.

A software requirement says what one subsystem shall do. It may name a technology that an ADR has chosen, for example the AI model or the voice for Somali audio. It does not prescribe how the code is designed.

This version covers SYS-001 to SYS-069: practice, explanations, exam simulation, adaptive practice, the AI coach, study content, learner reports, languages, read-aloud, accessibility and offline use. A later version adds the software requirements for SYS-070 to SYS-168 and for the web pages. Until then, the trace check reports those system requirements as coverage gaps.

## 2. Document map

Each file holds the requirements of one subsystem and has its own change log.

| File | Subsystem | IDs | Requirements |
|---|---|---|---|
| [swr-app.md](swr-app.md) | Learner app (APP) | SWR-APP-001 to SWR-APP-080 | 80 |
| [swr-api.md](swr-api.md) | Backend (API) | SWR-API-001 to SWR-API-008 | 8 |
| [swr-ai.md](swr-ai.md) | AI services (AI) | SWR-AI-001 to SWR-AI-021 | 21 |
| [swr-cms.md](swr-cms.md) | Content system (CMS) | SWR-CMS-001 to SWR-CMS-022 | 22 |
| [swr-adm.md](swr-adm.md) | Admin (ADM) | SWR-ADM-001 to SWR-ADM-006 | 6 |
| swr-web.md | Web pages (WEB) | Not written yet | 0 |

New requirements get the next free number in their file. An ID is never reused or renumbered, also when a requirement is deleted.

## 3. Conventions

The subject of each requirement names the part that must meet it:

| Subject | Meaning |
|---|---|
| the app | The learner app for iOS and Android (ADR-002). |
| the core | The shared domain core in `packages/core`, which the app uses for exam assembly, mastery and readiness (ADR-001, principle 7). |
| the API | The backend service (ADR-003). |
| the gateway | The AI gateway, a module of the API (ADR-005). |
| the evaluation runner | The program in `tools/eval/` that runs the evaluation sets through the gateway's code (ADR-005). |
| the content checks | The automated checks of content. In the pilot they run in CI on every pull request. From the launch they run in the release build (ADR-008). |
| the content build | The step that turns approved content into a signed content release (ADR-001, principle 2). |
| the content schema | The schema in `packages/content-schema`, which defines every content item. |
| the admin | The admin functions: scripts or one small page in the pilot, a web app from the launch. |
| CI, the repository | The development process. Used for constraints on how the product is built and tested. |

The attribute block has the same attributes as in the SyRS. `parents` lists the system requirements that the requirement refines. `sources` lists the decisions, ADRs and assumptions that it depends on.

The `phase` attribute says when a requirement is first needed. No software requirement is needed earlier than all of its parents.

All requirements in this version have the status `approved`. They are baselined when the PO merges the pull request that adds them. After that, a requirement changes only through a `req/` branch and a pull request (process handbook, section 6).

## 4. Definitions

The definitions in the SyRS, section 5, apply. This specification adds these terms:

| Term | Definition |
|---|---|
| Session | A period of study. It starts when the learner starts practice, adaptive practice or an exam simulation. It ends when the learner leaves it, or when the app has been in the background for more than 30 minutes. |
| Answer event | The record of one answer. It has an ID made on the device and the content version that the question was shown in. It never changes after it is stored (ADR-001, principle 3). |
| Local store | The database on the device that holds the installed content releases and the learner's answer events. |
| Confirmed event | An answer event that the API has acknowledged as stored. |

## 5. Changes to the allocation

ADR-001, section 5, allocates each system requirement to subsystems. Writing the software requirements refined that allocation for these system requirements. The table shows the current allocation; ADR-001 is not changed.

| System requirement | ADR-001 | Now | Why |
|---|---|---|---|
| SYS-002 | APP | APP, CMS | The content checks reject a question with the wrong number of answer options. |
| SYS-011 | APP | APP, CMS | The content release carries the wording of every cited provision. |
| SYS-012 | APP | APP, CMS | The content checks verify that each exam format is consistent. |
| SYS-018 | APP | APP, CMS | The extended time limits are data in the exam format. |
| SYS-019 | APP | APP, CMS | The content checks require enough knowledge points in each test area. |
| SYS-030 | AI | AI, APP | The app shows the cited provisions under each answer. |
| SYS-035 | AI, APP | APP | The app shows the AI notice and the AI label. The gateway has no part in it. |
| SYS-037 | AI | AI, APP, ADM | The business owner sets the daily limit in the admin, and the app shows the questions left. |
| SYS-038 | AI | AI, ADM | The business owner sets the monthly cap in the admin. |
| SYS-046 | APP, API | APP | Reminders are local notifications, so the API has no part in them (ADR-009). |
| SYS-059 | APP, CMS | APP, CMS, API | In the pilot, the API serves the Somali audio when it is first played (ADR-006). |
| SYS-063 | APP | APP, CMS | The content checks require a text alternative in every language. |

Some requirements in this version also refine SYS-109, SYS-113, SYS-131 and SYS-162. The later version adds the rest of their software requirements.

## 6. Verification methods

The methods are the same as in the SyRS, section 6. Every requirement with the method `test` gets at least one test case in `docs/05-test/`. Until those test cases exist, the trace check reports the requirements as coverage gaps.

## 7. Summary

137 software requirements for SYS-001 to SYS-069: 114 for the pilot, 21 for the public launch and 2 for later. 97 are must, 35 should and 5 could. Every system requirement from SYS-001 to SYS-069 has at least one software requirement.

## Change log

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-12-07 | First version with the software requirements for SYS-001 to SYS-069, approved by the PO's merge. |
