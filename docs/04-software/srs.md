---
id: SRS-001
title: Software Requirements Specification
type: specification
status: approved
version: 1.35
date: 2026-12-26
owner: Claude (senior systems engineer)
approver: Product Owner
sources: SYRS-001 v1.22, ADR-001 to ADR-009, D-107, D-151 to D-156, D-165, D-166, D-203, D-204, D-206 to D-208
---

# Software Requirements Specification

## 1. Purpose and scope

This specification states the software requirements (SWR) for Teoriproffs, following ISO/IEC/IEEE 29148. Every software requirement traces to one or more system requirements in the [SyRS](../03-system/syrs.md) and belongs to one subsystem from ADR-001. Test cases in `docs/05-test/` verify the software requirements.

A software requirement says what one subsystem shall do. It may name a technology that an ADR has chosen, for example the AI model or the voice for Somali audio. It does not prescribe how the code is designed.

This version covers the system requirements SYS-001 to SYS-179, SYS-202 and SYS-205 to SYS-235, and every one of them has at least one software requirement. SYS-213, SYS-221 and SYS-225 are deprecated, with their software requirements (D-167). SYS-180 to SYS-201, SYS-203 and SYS-204 get their software requirements with the work packages that build them (D-144 to D-146).

## 2. Document map

Each file holds the requirements of one subsystem and has its own change log.

| File | Subsystem | IDs | Requirements |
|---|---|---|---|
| [swr-app.md](swr-app.md) | Learner app (APP) | SWR-APP-001 to SWR-APP-378 | 378 |
| [swr-api.md](swr-api.md) | Backend (API) | SWR-API-001 to SWR-API-110 | 110 |
| [swr-ai.md](swr-ai.md) | AI services (AI) | SWR-AI-001 to SWR-AI-026 | 26 |
| [swr-cms.md](swr-cms.md) | Content system (CMS) | SWR-CMS-001 to SWR-CMS-075 | 75 |
| [swr-adm.md](swr-adm.md) | Admin (ADM) | SWR-ADM-001 to SWR-ADM-029 | 29 |
| [swr-web.md](swr-web.md) | Web pages (WEB) | SWR-WEB-001 to SWR-WEB-023 | 23 |

New requirements get the next free number in their file. An ID is never reused or renumbered, also when a requirement is deleted.

## 3. Conventions

The subject of each requirement names the part that must meet it:

| Subject | Meaning |
|---|---|
| the app | The learner app for iOS and Android (ADR-002). |
| the core | The shared domain core in `packages/core`, which the app uses for exam assembly, mastery and readiness (ADR-001, principle 7). |
| the API | The backend service (ADR-003). |
| the publish command | The command in `tools/` that exports, signs and stores an update of the app for the API's update server (ADR-010). |
| the gateway | The AI gateway, a module of the API (ADR-005). |
| the evaluation runner | The program in `tools/eval/` that runs the evaluation sets through the gateway's code (ADR-005). |
| the content checks | The automated checks of content. In the pilot they run in CI on every pull request. From the launch they run in the release build (ADR-008). |
| the content build | The step that turns approved content into a content release (ADR-001, principle 2). |
| the content schema | The schema in `packages/content-schema`, which defines every content item. |
| the content system, the content tool | The content system is the schema, the checks and the build together. The content tool is Payload CMS, used from the launch (ADR-008). |
| the admin, the school portal | The admin functions: scripts or one small page in the pilot, a web app from the launch. The school portal is the part of the admin for driving schools, later. |
| the web checkout, the web pages | The public web pages (WEB). The web checkout is the part of them where buyers pay. |
| CI, the repository, the data inventory | The development process and its documents. Used for constraints on how the product is built, tested and documented. |

The attribute block has the same attributes as in the SyRS. `parents` lists the system requirements that the requirement refines. `sources` lists the decisions, ADRs and assumptions that it depends on.

The `phase` attribute says when a requirement is first needed. No software requirement is needed earlier than all of its parents.

All requirements in this specification have the status `approved`. They are baselined when the PO merges the pull request that adds them. After that, a requirement changes only through a `req/` branch and a pull request (process handbook, section 6).

## 4. Definitions

The definitions in the SyRS, section 5, apply. This specification adds these terms:

| Term | Definition |
|---|---|
| Session, study session | A period of study. It starts when the learner starts practice, adaptive practice or an exam simulation. It ends when the learner leaves it, or when the app has been in the background for more than 30 minutes. |
| App session | The time from when the app is started or brought to the foreground until it has been in the background for more than 30 minutes or is closed. Active users and the crash-free rate are counted from app sessions. |
| Answer event | The record of one answer. It has an ID made on the device and the content version that the question was shown in. It never changes after it is stored (ADR-001, principle 3). |
| Session event | The record of the start and end of a study session, synced like answer events. |
| Local store | The database on the device that holds the installed content releases and the learner's events. |
| Confirmed event | An event that the API has acknowledged as stored. |
| Checkout token | A short-lived token from the API that the pilot app passes to the web checkout, so that the purchase is linked to the signed-in account (ADR-007). |
| Purchase ID | A random ID per account that the app passes to the stores with each in-app purchase, so that the API can link the purchase to the account (ADR-009). |
| Release archive | The store of every published content release, so that any version that a learner saw can be shown again. |
| Guarantee conditions | The versioned conditions of the pass guarantee that decide eligibility from the engagement log (D-015). |

## 5. Changes to the allocation

ADR-001, section 5, allocates each system requirement to subsystems. Writing the software requirements refined that allocation for the system requirements below. The table shows the current allocation; ADR-001 is not changed.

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
| SYS-073 | API, APP | API, APP, WEB | The web checkout asks for the same sign-in before payment. |
| SYS-079, SYS-082 | API, APP | API | The app's sign-in works the same for every case, so only the API's rules differ. |
| SYS-084 | API, WEB | API, WEB, ADM, APP | The business owner sets the prices in the admin, and the app shows the offer (D-204). |
| SYS-085, SYS-087, SYS-093 | API, WEB | API | The API sets the access period and sends the receipt. The web pages only show the result. |
| SYS-086 | API, WEB | APP | The app shows the end date and schedules a local notification (ADR-009). |
| SYS-088, SYS-160 | API, WEB | API, WEB | The web checkout takes a checkout token. The app no longer opens it, because a store app may not lead to it (ADR-009, D-204). |
| SYS-091 | API, WEB | APP, WEB | The app shows the information before an in-app purchase. The API has no part in it. |
| SYS-092 | API, WEB | API, WEB, APP | The app asks for the consent before an in-app purchase. |
| SYS-095 | APP, ADM | APP, CMS | The free tier is marked in the content, so it reaches the app with the content release. |
| SYS-099 | API, APP | API | The API decides eligibility. The app only sends the claim (SYS-100). |
| SYS-105, SYS-110 | CMS | CMS, APP | The app installs only signed releases and leaves withdrawn questions out. |
| SYS-108 | CMS, API, APP | CMS, API | The app already stores the content version with each answer (SWR-APP-077). |
| SYS-113 | CMS, API, APP | CMS, APP | The API has no part in the exam format. |
| SYS-115 | CMS, API | CMS, API, APP | The app lists the packages from the API's catalogue. |
| SYS-118 | API, ADM | API, ADM, APP | The app reports app sessions for the active-user counts. |
| SYS-128 | API, ADM | API, APP | The learner accepts and removes a school's link in the app. |
| SYS-132, SYS-150 | APP | APP, API | The API computes the crash-free rate and ends sessions after 90 days without use. |
| SYS-138 | All six | API, AI, CMS, WEB | The app and the admin keep no personal data in data centres of their own. |
| SYS-139 | All six | API | One data inventory covers every external service. |
| SYS-141 | API | API, WEB | The web pages load nothing from third parties. |
| SYS-146 | API, APP | APP | The app uses the API's functions for email changes and settings. |
| SYS-148, SYS-151 | All six | API, APP, CMS, ADM, WEB | The gateway is part of the API and is covered by the API's requirements. |
| SYS-149 | API, ADM | API | The API enforces two-factor authentication for every admin function. |
| SYS-153 | All six | API, AI, APP | The content tool, the admin and the web pages handle none of the data that SYS-153 names. |
| SYS-157 | API, ADM | API, APP | The app has the sign-in screen. The admin only sends the invitations (SYS-156). |
| SYS-159 | API, ADM | API, ADM, APP | The app gives access from the entitlement that the invitation created. |
| SYS-162 | All six | API, CMS | One list in the repository covers every external service, and the content build keeps Somali audio within the free allowance. |
| SYS-169 | – | APP, WEB, ADM | SYS-169 came after ADR-001 (D-107). Each part shows the notices of the open-source software that it sends to the user's device. |
| SYS-170 | – | CMS | SYS-170 came after ADR-001 (D-109). The content release that the pilot starts with holds the question bank. |
| SYS-171 | – | APP, API | SYS-171 came after ADR-001 (D-113). The API serves the updates, and the app applies them (ADR-010). |
| SYS-172 | – | APP, API | SYS-172 came after ADR-001 (D-113). The publish command signs each update, and the app checks the signature. |
| SYS-173 | – | ADM, API, WEB | SYS-173 came after ADR-001 (D-114). The admin creates the codes, the web pages redeem them and the API grants the access. |
| SYS-174 | – | ADM, API, APP | SYS-174 came after ADR-001 (D-114). The admin ends the access, the API ends the entitlement and the app tells the learner. |
| SYS-175 | – | API, WEB | SYS-175 came after ADR-001 (D-127). The web checkout offers Klarna and asks for the billing address, and the API sends it to Mollie. |
| SYS-202 | – | APP | SYS-202 came after ADR-001 (D-146). The app reads the lessons aloud with the voices that read the questions. |
| SYS-205, SYS-207, SYS-208, SYS-215 | – | CMS, APP | These came after ADR-001 (D-151, D-152, D-155). The content holds the moments, their order, their checks and the sources of their lessons, and the app shows them and computes the plan. |
| SYS-206 | – | CMS | SYS-206 came after ADR-001 (D-151). The content checks prove that the moments cover the course plan before a release. |
| SYS-209 | – | APP, API | SYS-209 came after ADR-001 (D-152). The app computes the state of each moment from the answers of its check, and the API keeps those answers in the sync. |
| SYS-210 to SYS-214, SYS-216 to SYS-218 | – | APP | These came after ADR-001 (D-155). The core computes the next step, its reason and the likely score on the device (ADR-001, principle 1). SYS-213, the forecast, is deprecated (D-167). |
| SYS-219, SYS-226 | – | APP | These came after ADR-001 (D-156, D-189). The app opens the free moments and the free road signs without an account. |
| SYS-220 to SYS-225 | – | APP | These came after ADR-001 (D-165). The core plans the next steps from the learner's data and today's session, and sums the study time on the device (ADR-001, principle 1). SYS-221 and SYS-225 are deprecated (D-167). |
| SYS-230 to SYS-232 | – | APP | These came after ADR-001 (D-203, D-204). The core recommends the access period and counts its last day, and the app shows the offer and the opened road. |
| SYS-233 | – | APP, API | SYS-233 came after ADR-001 (D-206, D-207). The API gives the purchases with the sync, and the app shows their receipts and makes the file. |
| SYS-234, SYS-235 | – | APP | These came after ADR-001 (D-206, D-207). The app shows the settings, and a development build has those of a tester. |
| SYS-180, SYS-181, SYS-184 to SYS-186, SYS-188, SYS-190, SYS-193 to SYS-195, SYS-236, SYS-237, SYS-243, SYS-244, SYS-254 to SYS-256, SYS-272, SYS-275, SYS-276 | – | CMS, APP | These came after ADR-001 (D-144, D-209, D-210, D-213). The content holds each situation as a description, the content build plays it by the rules, and the app draws it on the device (ADR-013). |

## 6. Verification methods

The methods are the same as in the SyRS, section 6. Every requirement gets at least one test case in `docs/05-test/`, whatever its verification method. The test plan in the same folder describes the test levels and how test cases are run.

## 7. Summary

641 software requirements, of which 17 are deprecated: SWR-APP-089, SWR-APP-099, SWR-APP-138, SWR-APP-172, SWR-APP-195, SWR-WEB-003, SWR-WEB-010, SWR-API-017 to SWR-API-019, SWR-API-021, SWR-API-023, SWR-API-027 to SWR-API-029, SWR-API-050 and SWR-API-051. Of the 624 in force, 495 are for the pilot, 111 for the public launch and 18 for later. 382 are must, 232 should and 10 could. Every system requirement in force from SYS-001 to SYS-179, SYS-202 and SYS-205 to SYS-235 has at least one software requirement.

## Change log

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-12-07 | First version with the software requirements for SYS-001 to SYS-069, approved by the PO's merge. |
| 1.1 | 2026-12-07 | Software requirements for SYS-070 to SYS-168 and the new file swr-web.md. New terms and allocation changes. Approved by the PO's merge. |
| 1.2 | 2026-12-08 | Change request for D-107: SWR-APP-142, SWR-WEB-020 and SWR-ADM-025 for SYS-169, which came after ADR-001. |
| 1.3 | 2026-12-10 | WP-014: SWR-CMS-049 to SWR-CMS-051 for the road sign model and the sign categories. |
| 1.4 | 2026-12-10 | Change request for D-109 and D-110: SWR-CMS-052 for SYS-170, which came after ADR-001, and SWR-APP-138 deprecated with SYS-168. |
| 1.5 | 2026-12-10 | Change request for D-113 and D-114: SWR-APP-143, SWR-APP-144, SWR-API-099 to SWR-API-103, SWR-ADM-026 to SWR-ADM-029 and SWR-WEB-021 for SYS-171 to SYS-174, which came after ADR-001. The conventions name the publish command. |
| 1.6 | 2026-12-13 | The document map and the summary count SWR-APP-145, which D-117 added, and the map counts SWR-CMS-052, which version 1.4 added. |
| 1.7 | 2026-12-14 | Change request for D-127: SWR-WEB-022, SWR-WEB-023 and SWR-API-104 for SYS-175, which came after ADR-001. The document map and the summary also count SWR-APP-146 to SWR-APP-149, which WP-012 added. |
| 1.8 | 2026-12-14 | WP-053: SWR-APP-150 for the launch screen, under SYS-130. |
| 1.9 | 2026-12-20 | Change request for D-145: the pilot takes no payments, so SWR-ADM-016, SWR-API-034 to SWR-API-038, SWR-WEB-001, SWR-WEB-002, SWR-WEB-004 and SWR-WEB-006 move to the launch, and SWR-WEB-003 is deprecated. The document map and the summary count every requirement up to SWR-APP-158, SWR-API-108 and SWR-CMS-054. SYS-180 to SYS-204 (D-144 to D-146) get their software requirements with their work packages. |
| 1.10 | 2026-12-20 | Change request for the plan (D-151 to D-155): SWR-APP-159 to SWR-APP-182, SWR-API-109 and SWR-CMS-055 to SWR-CMS-060 for SYS-202 and SYS-205 to SYS-218, which came after ADR-001, and section 5 allocates those system requirements. The theory, the study plan, the result prompt and their software requirements move into the pilot. The document map and the summary count every requirement up to SWR-APP-182, SWR-API-109 and SWR-CMS-060. |
| 1.11 | 2026-12-21 | Change request for the plan follower (D-165): SWR-APP-187 to SWR-APP-202 for SYS-220 to SYS-225, which section 5 allocates to the app, with SYS-219 (D-156), which had no row. SWR-APP-050, SWR-APP-051, SWR-APP-169, SWR-APP-172 and SWR-APP-173 change, and SWR-APP-051 moves to the pilot. The document map counts SWR-APP-183 to SWR-APP-202 and SWR-CMS-061, and the summary counts every requirement again. |
| 1.12 | 2026-12-21 | Change request for the design of S32 (D-166): SWR-APP-203 shows the state of what the app flags in the colour of its meaning, under SYS-062, SYS-209 and SYS-220, and SWR-APP-187, SWR-APP-190, SWR-APP-194 and SWR-APP-201 change with the design. The document map and the summary count SWR-APP-203. |
| 1.13 | 2026-12-21 | Change request for D-167: SWR-APP-204, the weak questions, for SYS-220, and SWR-APP-172 and SWR-APP-195 are deprecated with SYS-213, SYS-221 and SYS-225. Section 5 says so, and the document map and the summary count them. |
| 1.14 | 2026-12-22 | Change request for D-169: SWR-APP-205 folds the steps done today into one row, under SYS-045. The document map and the summary count it. |
| 1.15 | 2026-12-22 | Change request for D-170: SWR-APP-206 to SWR-APP-209 open a step of today's session with a tap, under SYS-045. The document map and the summary count them. |
| 1.16 | 2026-12-22 | SWR-APP-210 offers the pages of the plan on Din plan, under SYS-045. The document map and the summary count it. |
| 1.17 | 2026-12-22 | SWR-APP-211 shows today's minutes on Din plan's door on Home, under SYS-220 (D-172). The document map and the summary count it. |
| 1.18 | 2026-12-22 | SWR-APP-212 colours the test areas of Framsteg and of an exam's result against the pass mark, under SYS-028, SYS-017 and SYS-062 (D-173). The document map and the summary count it. |
| 1.19 | 2026-12-22 | D-175: SWR-APP-213 to SWR-APP-223 build Övning (S43), the session's tally and language button, the end of a session (S44), the sheets over the answer, the coach's scope and the zoom buttons, under SYS-001, SYS-003, SYS-006, SYS-011, SYS-020, SYS-021, SYS-028, SYS-029, SYS-048, SYS-056, SYS-062 and SYS-220. The document map and the summary count them. |
| 1.20 | 2026-12-23 | D-184 and D-185: SWR-APP-241 to SWR-APP-256 build Prov (S33), a whole exam from its start to its review, the stretch up to the pass mark and the test day on Din plan, under SYS-006, SYS-012, SYS-014 to SYS-017, SYS-028, SYS-045, SYS-051, SYS-062 and SYS-209. The document map and the summary count every requirement up to SWR-APP-256. |
| 1.21 | 2026-12-23 | D-186: SWR-APP-257 gives an exam haptics that do not tell the answer, under SYS-014. The document map and the summary count it. |
| 1.22 | 2026-12-23 | D-188: SWR-APP-258 to SWR-APP-260 follow an exam that the learner left and show one window at a time, under SYS-015, SYS-016, SYS-120, SYS-121 and SYS-174. The document map and the summary count them. |
| 1.23 | 2026-12-23 | D-190: SWR-APP-261 gives every button and every choice of the app its haptic, under SYS-001. The document map and the summary count it. |
| 1.24 | 2026-12-23 | D-191 to D-194: SWR-APP-262 to SWR-APP-269 explain the locks, hold the free version together, keep each account's study apart and give the test server its accounts. SYS-226, the free road signs, is allocated to the app in section 5. The document map and the summary count them. |
| 1.25 | 2026-12-23 | WP-154, D-189: SWR-CMS-062 to SWR-CMS-066 store the signs that a learner easily takes a sign for, and the description, the moment and the typical sign of a road sign category, under SYS-041 and SYS-042. The document map and the summary count them. |
| 1.26 | 2026-12-23 | WP-075, D-189: SWR-APP-270 to SWR-APP-276 state what the learner knows of a road sign and how a round of practice is made, under SYS-042 and SYS-022. The document map and the summary count them. |
| 1.27 | 2026-12-23 | WP-074, D-196: SWR-APP-277 to SWR-APP-285 describe the pages of the road signs, under SYS-041, SYS-042 and SYS-216. The document map and the summary count them. |
| 1.28 | 2026-12-24 | D-198: the name is Teoriproffs in place of the working name. No requirement changes its meaning (WP-159). |
| 1.29 | 2026-12-24 | WP-073, D-199, D-200: SWR-APP-286 to SWR-APP-295 describe Framsteg and a test area in its sheet, under SYS-025, SYS-028, SYS-214 and the new SYS-227. The document map and the summary count them. |
| 1.30 | 2026-12-24 | WP-073, WP-162, D-201, D-202: SWR-APP-296 to SWR-APP-300 describe the mix of questions, the questions of an exam simulation, the order of the answer options, what waits in a step and a round, and the pages that show the study now, under the new SYS-228 and SYS-229. The document map and the summary count them. |
| 1.31 | 2026-12-24 | WP-080, D-203, D-204: SWR-APP-301 to SWR-APP-315 describe the offer of Hela vägen, the purchase and the opened road, under SYS-052, SYS-084, SYS-086, SYS-087, SYS-089, SYS-090, SYS-091, SYS-159 and the new SYS-230 to SYS-232, and SWR-APP-099 is deprecated. Section 5 allocates the offer to the app. The document map and the summary count them. |
| 1.32 | 2026-12-25 | Change request for D-203: SWR-API-017 to SWR-API-019, SWR-API-021, SWR-API-023, SWR-API-027 to SWR-API-029, SWR-API-050, SWR-API-051, SWR-WEB-010 and SWR-APP-089 are deprecated, because no eID is needed. The table of the allocation no longer has them (WP-080). |
| 1.33 | 2026-12-25 | WP-076 to WP-079, WP-166, WP-167, D-206, D-207: SWR-APP-316 to SWR-APP-347 describe the settings, the purchases with their receipts and the settings of a tester, and SWR-API-110 the purchases in the sync, under the new SYS-233 to SYS-235. Section 5 allocates them. The document map and the summary count them, and the summary counts every deprecated requirement. |
| 1.34 | 2026-12-25 | D-208: SWR-APP-348 and SWR-APP-349 for the settings of a learner and of a tester. The document map and the summary count them (WP-076, WP-166). |
| 1.35 | 2026-12-26 | WP-102: SWR-APP-350 to SWR-APP-378 and SWR-CMS-067 to SWR-CMS-075 for the first kind of traffic situation. Section 5 allocates the system requirements of the simulator that they refine. The document map and the summary count them. |
