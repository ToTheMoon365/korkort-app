---
id: TP-001
title: Test Plan
type: plan
status: approved
version: 1.39
date: 2026-12-26
owner: Claude (senior systems engineer)
approver: Product Owner
sources: SYRS-001 v1.5, SRS-001 v1.2, ADR-001 to ADR-009, PROC-001
---

# Test Plan

## 1. Purpose and scope

This plan describes how the system requirements in the [SyRS](../03-system/syrs.md) and the software requirements in the [SRS](../04-software/srs.md) are verified. It covers the test levels, tools, environments and test data, and the criteria for the pilot and the public launch. It follows ISO/IEC/IEEE 29119-3 in a reduced form.

## 2. Test case files

Each file holds the test cases of one subsystem and has its own change log.

| File | Subsystem | Test cases |
|---|---|---|
| [tc-app.md](tc-app.md) | Learner app | 285 |
| [tc-api.md](tc-api.md) | Backend | 65 |
| [tc-ai.md](tc-ai.md) | AI services | 17 |
| [tc-cms.md](tc-cms.md) | Content system | 39 |
| [tc-adm.md](tc-adm.md) | Admin | 8 |
| [tc-web.md](tc-web.md) | Web pages | 9 |

The 441 test cases verify all 624 software requirements in force and 218 of the 260 system requirements in force. The others are about the simulator and the lessons with scenes: SYS-182, SYS-183, SYS-187, SYS-189 to SYS-192, SYS-196 to SYS-201, SYS-203, SYS-204, SYS-238 to SYS-242, SYS-245 to SYS-249, SYS-257 to SYS-271, SYS-273 and SYS-274, which get their test cases with the work packages that build them (D-144 to D-146, D-209 to D-213). TC-APP-104, TC-APP-115, TC-APP-135, TC-APP-147, TC-APP-154, TC-API-014, TC-API-016, TC-API-018, TC-API-019 and TC-API-030 verify only deprecated requirements and are not run. A test case lists in `verifies` every software requirement that it tests. It also lists a system requirement when passing the test case shows that the system requirement is met. For a system requirement that several subsystems share, that is usually a system test.

A test case may verify requirements of other subsystems, for example an app test that also checks the API's part. It is kept in the file of the subsystem whose behaviour it drives.

## 3. Test levels

| Level | What is tested | Tools | When it runs |
|---|---|---|---|
| unit | One module without input or output: the core, the content schema and checks, the gateway's logic with recorded model responses, the API's rules | Vitest | CI on every pull request |
| component | Screens and components of the app | Jest with jest-expo | CI on every pull request |
| integration | A service with its real dependencies: the API with PostgreSQL, the local OIDC test server, the content build | Vitest | CI on every pull request. Tests against external test environments run before each delivery. |
| system | The whole system from the user's side: the app on the Android emulator and the reference device against the test backend, and the web pages and the admin in a browser | Maestro, Flashlight, Playwright | CI every night on the emulator. On the reference device before each delivery. |
| review | Inspection of code, configuration, content records or documents against the expected result of the test case | – | When the work package is done, and before each delivery |
| analysis | Measurement or calculation over a period or a data set | Flashlight, a load test tool, monitor data | Before each delivery, and monthly after the launch |

The verification method of a requirement decides the level of its test cases. `test` gives unit, component, integration or system tests. `inspection` gives a review, and `analysis` an analysis. `demonstration` gives a system test that is shown to the PO.

## 4. Environments

| Environment | Use |
|---|---|
| CI | GitHub Actions on the free plan. PostgreSQL runs in a container, and the coach uses recorded model responses. |
| Test backend | The API with its own database, started locally or in CI. The emulator and the reference device connect to it. It costs nothing. |
| Staging | An environment equal to production for the load tests before the launch. Its cost is presented to the PO for approval before it is created (D-039). |
| Reference devices | The devices in the SyRS, section 5: the Samsung Galaxy A14 for the pilot, and also the iPhone SE (2nd generation) on iOS 16 from the launch. |
| External test environments | Mollie's test mode, Google Play's internal testing and the App Store sandbox from the launch, and the free tier of Azure AI Speech. |
| Live AI | Amazon Bedrock is called only by the evaluation runs and by TC-AI-007, within the monthly cap (D-042, ADR-005). |

## 5. Test data

| Data | Description |
|---|---|
| Test package | A synthetic package written only for testing and never shipped. It has 3 test areas with 30 questions and 15 knowledge points each, 12 road signs in 3 road sign categories of 6, 4 and 2 signs, 2 theory sections per area, the wording of the 57 provisions that the items cite, all four content languages, Somali audio files and one question with a video. Its test format has 12 questions, 4 per area, of which 10 are scored, a pass mark of 8, a time limit of 10 minutes and extended limits of 15 and 18 minutes. Its free tier has 5 practice questions and a free exam of 10 other questions with the numbers of the car B free exam: a pass mark of 8, 7 minutes, and extended limits of 11 and 13 minutes. It has 9 moments, 3 in each test area with 5 of its knowledge points each, and a course plan of 10 goals that the moments cover. It has 9 traffic situations too, the crossings of the approved design (D-213), which cite the 4 real provisions that decide them. It is in [packages/test-package](../../packages/test-package/). The development build of the learner app installs a release built from it, and `pnpm check:licences` fails when test content reaches a production bundle. |
| Content preview | A preview of the car B items in `content/se-b/` that are not withdrawn, drafts included, as the package `se-b-preview` (WP-045). The development build of the learner app installs it besides the release of the test package and practises it, so that the PO can try the app with the real questions while they are written. No test case uses it, because its content changes. `pnpm check:licences` fails when it reaches a production bundle. |
| Test learners | Generated by a fixture tool with known answer histories, for example 20,000 answer events for the restore tests. |
| Test email | A local test mail server catches sign-in codes, invitations and receipts. |
| Payments | Mollie's test cards and test Swish, and the stores' test accounts. |

No test uses real personal data, and no test data with personal data is committed (process handbook, section 7).

## 6. Automation and traceability

Every automated test carries the ID of its test case in its name, for example `it('TC-APP-010 shows every source reference')` (process handbook, section 3).

A test case has the status `approved` when the PO merges it. It changes to `passed` or `failed` when its automated test runs in the pipeline of a delivery, or when its review or analysis is recorded. The statuses in the files are updated at each delivery baseline. A requirement becomes `verified` when a test case that verifies it has passed.

Each delivery gets a test report in `docs/05-test/reports/` with the status of every test case and the records of the reviews and analyses.

## 7. Entry and exit criteria

| Milestone | Criteria |
|---|---|
| Work package done | Its test cases pass, and the Definition of Done in the process handbook is met. |
| Pilot start | Every test case for a must requirement of the pilot passes, the accessibility audit (TC-APP-052) and the MobSF scan are recorded, and no defect of severity critical or high is open. |
| Pilot exit | The PO decides on the launch from the pilot exit report (TC-API-040) against D-040. |
| Public launch | Every test case for a must requirement of the pilot and the launch passes, the security reviews (TC-APP-107, TC-API-050) and the load test (TC-API-051) pass, and the PO has accepted every should or could requirement that is not yet verified, or moved it to a later delivery. |

## 8. Defects

A failed test, or a defect found in any other way, is recorded as a GitHub issue with the label `bug` and one of these severities:

| Severity | Meaning |
|---|---|
| critical | Data loss, a security or privacy breach, a wrong exam result, or a wrong payment or entitlement |
| high | A must requirement is not met |
| medium | A should requirement is not met, or a must requirement is met only with a workaround |
| low | A cosmetic fault |

An error in the content that a learner reports follows the error report flow of SYS-048 to SYS-050, not this process.

## 9. Risks

| Risk | Handling |
|---|---|
| Live AI tests cost money. | Only the evaluation runs and TC-AI-007 call the live model, within the cap. All other tests use recorded responses. |
| External test environments can be down. | Their tests run before each delivery, not on every pull request, and can be run again. |
| Performance results vary between runs. | Each measurement uses at least 20 runs and reports the 95th percentile on the reference device. |
| The staging environment costs money. | It is created only before the launch, after the PO has approved the cost. |

## Change log

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-12-07 | First version, approved by the PO's merge. |
| 1.1 | 2026-12-07 | The sources name SyRS 1.4, which the test cases were written against. Approved by the PO's merge. |
| 1.2 | 2026-12-08 | Change request for D-107: TC-APP-108, TC-WEB-007 and TC-ADM-006 for the open-source notices. |
| 1.3 | 2026-12-08 | The test package is in packages/test-package (WP-002). |
| 1.4 | 2026-12-09 | The test package carries the wording of the 57 provisions that its items cite, so it builds a complete release (WP-003). |
| 1.5 | 2026-12-10 | 220 test cases with TC-CMS-028 for the road sign model (WP-014). |
| 1.6 | 2026-12-10 | The development build of the learner app installs a release of the test package, and a check keeps test content out of production bundles (WP-006). |
| 1.7 | 2026-12-10 | 221 test cases with TC-CMS-029 for the pilot's question bank (D-109). TC-APP-104 is not run, because the pilot runs only on Android (D-110). System tests run nightly in CI on the emulator, as the PO decided (D-111). |
| 1.8 | 2026-12-10 | 222 test cases with TC-APP-109, a system test of the session of mistakes (WP-007). |
| 1.9 | 2026-12-10 | The development build of the learner app also installs a preview of the car B content, which the licence check keeps out of production bundles too (WP-045). |
| 1.10 | 2026-12-10 | 230 test cases with TC-APP-110, TC-API-055 to TC-API-058, TC-ADM-007, TC-ADM-008 and TC-WEB-008 for D-113 and D-114. |
| 1.11 | 2026-12-11 | The road signs of the test package are in 3 road sign categories, and each has a meaning (WP-014). |
| 1.12 | 2026-12-12 | 231 test cases with TC-APP-111 for the secondary language (D-117). |
| 1.13 | 2026-12-14 | 238 test cases with TC-APP-112 to TC-APP-115 for the updates and the checkout, TC-API-059 and TC-WEB-009 for Klarna (D-127), and TC-APP-116 for the launch screen (WP-053). |
| 1.14 | 2026-12-16 | The test package has a free tier of 5 practice questions and a free exam of 10 other questions (WP-085). |
| 1.15 | 2026-12-20 | 275 test cases with TC-APP-125 to TC-APP-141, TC-API-064 and TC-CMS-032 to TC-CMS-036 for the plan, the moments and the book (D-151 to D-155). The table counts every test case, also those that came since version 1.13. |
| 1.16 | 2026-12-21 | The test package has 9 moments and a course plan of 10 goals (WP-124). |
| 1.17 | 2026-12-21 | 294 test cases. The table and the summary count every test case, also those that came since version 1.15, among them TC-APP-146 to TC-APP-158 for the plan follower (D-165) and TC-APP-159 for the colours of meaning (D-166). |
| 1.18 | 2026-12-21 | 295 test cases with TC-APP-160 for the weak questions (D-167). TC-APP-135, TC-APP-147 and TC-APP-154 are not run, because the plan never forecasts and never advises the learner against taking the test. |
| 1.19 | 2026-12-22 | 296 test cases with TC-APP-161 for the steps done today, folded into one row (D-169). |
| 1.20 | 2026-12-22 | 300 test cases with TC-APP-162 to TC-APP-165 for a tap on a step of today's session (D-170). |
| 1.21 | 2026-12-22 | 301 test cases with TC-APP-166 for the pages of the plan (SWR-APP-210). |
| 1.22 | 2026-12-22 | 302 test cases with TC-APP-167 for today's minutes on Home (SWR-APP-211). |
| 1.23 | 2026-12-22 | 303 test cases with TC-APP-168 for the test areas against the pass mark (SWR-APP-212). |
| 1.24 | 2026-12-22 | 314 test cases with TC-APP-169 to TC-APP-179 for Övning and a practice session (SWR-APP-213 to SWR-APP-223). |
| 1.25 | 2026-12-23 | 347 test cases. The table and the summary count every test case, also those that came since version 1.24, up to TC-APP-212 for the haptics of an exam (D-186). |
| 1.26 | 2026-12-23 | 348 test cases with TC-APP-213 for the ways between a question of an exam and its overview (D-187). |
| 1.27 | 2026-12-23 | 351 test cases with TC-APP-214 to TC-APP-216 for the popups of an exam that the learner left and the turns of the windows (D-188). |
| 1.28 | 2026-12-23 | 352 test cases with TC-APP-217 for the haptics of every button and choice (D-190). |
| 1.29 | 2026-12-23 | 361 test cases with TC-APP-218 to TC-APP-226 for the locks, the free version, each account's own study and the accounts of the test server (D-191 to D-193). |
| 1.30 | 2026-12-23 | 363 test cases with TC-CMS-038 and TC-CMS-039 for the easily confused signs and the road sign categories of the content (D-189). |
| 1.31 | 2026-12-23 | 368 test cases with TC-APP-227 to TC-APP-231 for what the learner knows of a road sign and for the rounds of practice (D-189). |
| 1.32 | 2026-12-23 | 373 test cases with TC-APP-232 to TC-APP-236 for the pages of the road signs, Home, Din plan and the end of a check (D-196). |
| 1.33 | 2026-12-24 | 381 test cases with TC-APP-237 to TC-APP-244 for Framsteg and a test area in its sheet (D-199, D-200). The table counts all 244 test cases of the learner app, of which it had left out the last ten. |
| 1.34 | 2026-12-24 | 387 test cases with TC-APP-245 to TC-APP-250 for the count of answers, the mix of questions and the pages that show the study now (D-201, D-202). |
| 1.35 | 2026-12-24 | 398 test cases with TC-APP-251 to TC-APP-261 for the offer of Hela vägen, the purchase and the opened road (D-203, D-204). TC-APP-115, the way to the web checkout, is no longer run. |
| 1.36 | 2026-12-25 | D-203: no test environment and no test identities for an eID, because no eID is needed (WP-080). |
| 1.37 | 2026-12-25 | 421 test cases with TC-APP-262 to TC-APP-283 for the settings, the receipts and the settings of a tester, and TC-API-065 for the purchases in the sync (D-206, D-207). The counts leave out every deprecated requirement. |
| 1.38 | 2026-12-25 | 423 test cases with TC-APP-284 and TC-APP-285 for the free version or Hela vägen in the settings, and a tester without a connection (D-208). |
| 1.39 | 2026-12-26 | 441 test cases with TC-APP-286 to TC-APP-298 and TC-CMS-040 to TC-CMS-044 for the first kind of traffic situation. The summary names the system requirements that wait for their work packages. The test package has 9 traffic situations (WP-102). |
