---
id: SRS-001.ADM
title: Software Requirements - Admin (ADM)
type: specification
part of: SRS-001
status: approved
version: 1.12
date: 2026-12-25
owner: Claude (senior systems engineer)
approver: Product Owner
---

# Software Requirements: Admin (ADM)

The admin gives the business owner and staff their functions: invitations, metrics, error report handling, guarantee claims, refunds and the AI cost settings, and later the school portal (ADR-001). In the pilot, the admin functions are scripts in `tools/admin/` or one small admin page. From the launch, they are a web app (ADR-001, section 3). Every admin function calls the API and is used with an individual staff account (SYS-149).

Definitions are in the [SyRS](../03-system/syrs.md), section 5, and the conventions in [srs.md](srs.md).

This file has 29 software requirements: 15 for the pilot, 10 for the launch and 4 for later.

## 1. AI coach settings

### SWR-ADM-001 Daily coach limit setting

The admin shall let the business owner set the daily number of coach questions per learner.

```req
id: SWR-ADM-001
title: Daily coach limit setting
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-037
sources: D-042
verification: test
rationale: The limit is a business setting (SYS-037).
```

### SWR-ADM-002 Monthly cap setting

The admin shall let the business owner set the monthly cap for AI costs.

```req
id: SWR-ADM-002
title: Monthly cap setting
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-038
sources: D-042, ADR-005
verification: test
rationale: The business owner controls the cap within the approved SEK 500 a month (D-042).
```

### SWR-ADM-003 AI cost view

The admin shall show the AI cost of the current month, the monthly cap and the share of the cap used.

```req
id: SWR-ADM-003
title: AI cost view
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-039
verification: test
rationale: The business owner follows the costs before a warning arrives.
```

## 2. Error reports

### SWR-ADM-004 Error report list

The admin shall list the error reports with their question, category, comment, content version, content language and state, newest first.

```req
id: SWR-ADM-004
title: Error report list
type: functional
status: implemented
priority: must
phase: pilot
parents: SYS-049
verification: test
rationale: The content editor needs every report to resolve it.
```

### SWR-ADM-005 Change of report state

The admin shall let the content editor change the state of an error report to accepted, rejected or fixed.

```req
id: SWR-ADM-005
title: Change of report state
type: functional
status: implemented
priority: must
phase: pilot
parents: SYS-049
verification: test
rationale: The state shows how far each report has come.
```

### SWR-ADM-006 Resolution time

The admin shall show the time from report to resolution for each resolved error report, and shall mark each report that has been open for more than 7 days.

```req
id: SWR-ADM-006
title: Resolution time
type: functional
status: implemented
priority: must
phase: pilot
parents: SYS-049
sources: D-040
verification: test
rationale: The pilot exit criteria require every reported error to be resolved within 7 days (D-040).
```

## 3. Invitations and testers

### SWR-ADM-007 Create invitations

The admin shall let the business owner create invitations for a list of email addresses with an end date of the pilot access, and send them by email.

```req
id: SWR-ADM-007
title: Create invitations
type: functional
status: implemented
priority: must
phase: pilot
parents: SYS-156, SYS-159
sources: D-038
verification: test
rationale: The pilot is by invitation only (D-038).
```

### SWR-ADM-008 Invitation list

The admin shall list the invitations with their state: sent, used or expired.

```req
id: SWR-ADM-008
title: Invitation list
type: functional
status: implemented
priority: must
phase: pilot
parents: SYS-156
verification: test
rationale: The business owner follows who has joined.
```

### SWR-ADM-009 Move a tester's account

The admin shall let the business owner move a tester's account to a new email address.

```req
id: SWR-ADM-009
title: Move a tester's account
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-158
sources: D-102
verification: test
rationale: Testers can lose access to their email (D-102).
```

### SWR-ADM-026 End given access

The admin shall let the business owner end an entitlement whose source is an invitation or a free access code, before its end date.

```req
id: SWR-ADM-026
title: End given access
type: functional
status: implemented
priority: must
phase: pilot
parents: SYS-174
sources: D-114
verification: test
rationale: The business owner takes back access that they gave (D-114). Purchased access ends only through a refund (SWR-ADM-017).
```

## 4. Metrics and surveys

### SWR-ADM-010 Metrics view

The admin shall show the daily product metrics for a chosen period and export them as CSV.

```req
id: SWR-ADM-010
title: Metrics view
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-118
sources: D-041
verification: test
rationale: The business owner follows the business goals (D-041).
```

### SWR-ADM-011 Store downloads

The admin shall import the daily downloads per store from App Store Connect and the Google Play Console.

```req
id: SWR-ADM-011
title: Store downloads
type: functional
status: approved
priority: must
phase: launch
parents: SYS-118
verification: test
rationale: The stores count downloads, not the app.
```

### SWR-ADM-012 Pilot exit report

The admin shall show the pilot exit report with the measures of D-040 and, for each measure, whether its criterion is met.

```req
id: SWR-ADM-012
title: Pilot exit report
type: functional
status: approved
priority: must
phase: pilot
parents: SYS-119
sources: D-040
verification: test
rationale: The PO decides on the launch from the report (D-040).
```

### SWR-ADM-013 Create a survey

The admin shall let the business owner create a survey of up to 5 questions, each a single choice, a rating from 1 to 5 or a free text, and select its target group.

```req
id: SWR-ADM-013
title: Create a survey
type: functional
status: implemented
priority: must
phase: pilot
parents: SYS-120
sources: D-040
verification: test
rationale: Short surveys get answers.
```

### SWR-ADM-014 Survey results

The admin shall show the answers to each survey with the count per option and the mean rating.

```req
id: SWR-ADM-014
title: Survey results
type: functional
status: implemented
priority: must
phase: pilot
parents: SYS-120
verification: test
rationale: The results feed the pilot exit report.
```

### SWR-ADM-015 Reasons for stopping

The admin shall show the reasons for stopping with the count per option and the free texts.

```req
id: SWR-ADM-015
title: Reasons for stopping
type: functional
status: implemented
priority: should
phase: pilot
parents: SYS-121
verification: test
rationale: The business owner sees why learners leave.
```

## 5. Prices, refunds and the guarantee

### SWR-ADM-016 Price setting

The admin shall let the business owner set the price of each package and of the country bundle for each access period.

```req
id: SWR-ADM-016
title: Price setting
type: functional
status: verified
priority: must
phase: launch
parents: SYS-084
sources: D-016, D-145
verification: test
rationale: Prices are a business decision (D-016). The pilot takes no payments, so this comes with the launch (D-145).
```

### SWR-ADM-017 Refunds

The admin shall let the business owner refund a web purchase or a Google Play purchase in full.

```req
id: SWR-ADM-017
title: Refunds
type: functional
status: approved
priority: must
phase: launch
parents: SYS-094
sources: ADR-007, ADR-009
verification: test
rationale: The business owner handles refunds in one place. Only Apple refunds App Store purchases (ADR-009).
```

### SWR-ADM-018 Claim review

The admin shall show each guarantee claim with its picture, the eligibility result and the result of each condition, and let the business owner approve it or ask for a new picture.

```req
id: SWR-ADM-018
title: Claim review
type: functional
status: approved
priority: must
phase: launch
parents: SYS-101
sources: D-015, D-203
verification: test
rationale: The extra time has opened before a person looks at the picture (D-203), so the business owner checks the claim and does not decide when it opens.
```

## 6. School portal

### SWR-ADM-019 Licence orders

The admin shall let the business owner register a school's licence order with its package, access period, number of licences and invoice reference.

```req
id: SWR-ADM-019
title: Licence orders
type: functional
status: approved
priority: should
phase: later
parents: SYS-125
sources: D-018
verification: test
rationale: Schools pay by invoice (D-018).
```

### SWR-ADM-020 School users

The school portal shall let a school administrator invite and remove instructors.

```req
id: SWR-ADM-020
title: School users
type: functional
status: approved
priority: should
phase: later
parents: SYS-124
sources: D-035
verification: test
rationale: Schools manage their own staff.
```

### SWR-ADM-021 School activation codes

The school portal shall let a school administrator create activation codes from the school's licences and see which codes are used.

```req
id: SWR-ADM-021
title: School activation codes
type: functional
status: approved
priority: should
phase: later
parents: SYS-126
sources: D-035
verification: test
rationale: The school hands out its licences.
```

### SWR-ADM-022 Teacher view

The school portal shall show an instructor, for each learner linked to the school, the progress per test area, the readiness estimate and the exam simulation results.

```req
id: SWR-ADM-022
title: Teacher view
type: functional
status: approved
priority: should
phase: later
parents: SYS-127
sources: D-035
verification: test
rationale: Instructors follow their students (D-035).
```

## 7. Security

### SWR-ADM-023 Admin security review

Before the public launch and before each major release, the admin shall pass a review against OWASP ASVS level 2, with the findings and their resolution recorded in the repository.

```req
id: SWR-ADM-023
title: Admin security review
type: constraint
status: approved
priority: must
phase: launch
parents: SYS-151
verification: inspection
rationale: The admin gives access to personal data and refunds.
```

### SWR-ADM-024 Admin over HTTPS

The admin web app shall be served only over HTTPS with TLS 1.2 or later.

```req
id: SWR-ADM-024
title: Admin over HTTPS
type: constraint
status: approved
priority: must
phase: launch
parents: SYS-148
verification: test
rationale: The admin shows personal data.
```

## 8. Open-source notices

### SWR-ADM-025 Open-source notices in the admin

The admin web app shall show, from its menu, the open-source software that it sends to the browser, with the name, version and full licence text of each package and font.

```req
id: SWR-ADM-025
title: Open-source notices in the admin
type: functional
status: approved
priority: must
phase: launch
parents: SYS-169
verification: test
rationale: From the launch, the admin is a web app (ADR-001, section 3), so each user's browser gets a copy of its code. With the school portal, users outside the company get one too.
```

## 9. Free access codes

### SWR-ADM-027 Create free access codes

The admin shall let the business owner create a stated number of free access codes for one package and one access period.

```req
id: SWR-ADM-027
title: Create free access codes
type: functional
status: approved
priority: must
phase: launch
parents: SYS-173
sources: D-114
verification: test
rationale: The business owner gives the codes to anyone, through any channel (D-114).
```

### SWR-ADM-028 Free access code list

The admin shall list the free access codes with their package, access period and state, which is unused, redeemed or void, and with the account that redeemed each redeemed code.

```req
id: SWR-ADM-028
title: Free access code list
type: functional
status: approved
priority: should
phase: launch
parents: SYS-173, SYS-174
sources: D-114
verification: test
rationale: The business owner sees who uses the given access and finds the access to end.
```

### SWR-ADM-029 Void an unused code

The admin shall let the business owner void an unused free access code, so that it can no longer be redeemed.

```req
id: SWR-ADM-029
title: Void an unused code
type: functional
status: approved
priority: should
phase: launch
parents: SYS-174
sources: D-114
verification: test
rationale: A code that was lost or given to the wrong person can be stopped before anyone redeems it.
```

## Change log

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-12-07 | First version, approved by the PO's merge. |
| 1.1 | 2026-12-07 | Added SWR-ADM-007 to SWR-ADM-024 for SYS-070 to SYS-168, approved by the PO's merge. |
| 1.2 | 2026-12-08 | Change request for D-107: SWR-ADM-025 adds the open-source notices. |
| 1.3 | 2026-12-10 | Change request for D-114: SWR-ADM-026 ends access that the business owner gave, and SWR-ADM-027 to SWR-ADM-029 handle free access codes. |
| 1.4 | 2026-12-11 | WP-010 adds the admin scripts in `tools/admin`. SWR-ADM-007, SWR-ADM-008 and SWR-ADM-026 are implemented. TC-ADM-002 runs on the deployed system with real email, and TC-ADM-007 with the sync (WP-026). |
| 1.5 | 2026-12-12 | WP-023 adds the handling of error reports to the admin scripts. SWR-ADM-004 to SWR-ADM-006 are implemented. Their system test case TC-ADM-001 runs against the production API, which comes last (D-116). |
| 1.6 | 2026-12-13 | WP-020 adds the coach to the admin: `pnpm admin coach` shows the AI cost of the month, the cap and the share used, and `coach-limit` and `coach-cap` set the daily limit and the monthly cap, at most 36 dollars before VAT (D-042). SWR-ADM-001 to SWR-ADM-003 are verified, because TC-AI-009, TC-AI-010 and TC-AI-012 pass. |
| 1.7 | 2026-12-13 | WP-027 adds `pnpm admin move-account`, which moves a tester's account to a new address. SWR-ADM-009 is verified, because TC-API-011 passes. |
| 1.8 | 2026-12-13 | WP-034 adds `pnpm admin metrics`, which shows the daily product metrics of a period with the conversion against the target of D-041, and exports them as CSV. SWR-ADM-010 is verified, because TC-API-038 passes. |
| 1.9 | 2026-12-13 | WP-035 adds `pnpm admin survey-create`, `surveys`, `survey`, `survey-close` and `stop-reasons`. SWR-ADM-013 to SWR-ADM-015 are implemented. `tools/admin/admin.test.ts` runs the procedure of TC-ADM-004 against the API in the test process; the system test case runs against the pilot's server (D-116), and TC-APP-091 with the app's survey screen. |
| 1.10 | 2026-12-13 | WP-028 adds `pnpm admin prices` and `pnpm admin price`, which show and set the price of each package and of the country bundle for 3, 6 and 12 months. SWR-ADM-016 is verified, because TC-API-021 passes. |
| 1.11 | 2026-12-20 | Change request for D-145: the pilot takes no payments, so SWR-ADM-016 moves from the pilot to the launch. It stays verified, and its command stays. The introduction counts every requirement. |
| 1.12 | 2026-12-25 | Change request for D-203: SWR-ADM-018 shows the picture of the result with a claim, and lets the business owner approve it or ask for a new one (WP-080). |
