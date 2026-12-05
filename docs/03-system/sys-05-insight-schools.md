---
id: SYRS-001.5
title: System Requirements - Business Insight and Driving Schools
type: specification
part of: SYRS-001
status: approved
version: 1.0
date: 2026-12-05
owner: Claude (senior systems engineer)
approver: Product Owner
---

# System Requirements: Business Insight and Driving Schools

Definitions are in [syrs.md](syrs.md) section 5.

## 1. Business insight

### SYS-118 Product metrics

The system shall report per day the downloads per store, new accounts, daily, weekly and monthly active users, active free-tier users, purchases, paying users and the share of free-tier users who buy within 30 days.

```req
id: SYS-118
title: Product metrics
type: functional
status: approved
priority: must
phase: pilot
parents: STK-037
sources: D-002, D-041
verification: test
rationale: These are the year-one measures (D-002, D-041). Store downloads and purchases start at the public launch.
```

### SYS-119 Pilot exit report

The system shall report the pilot exit measures of D-040: active testers per week, the share of testers still active every week in week four, the survey results on willingness to pay and rating, and the resolution time of each error report.

```req
id: SYS-119
title: Pilot exit report
type: functional
status: approved
priority: must
phase: pilot
parents: STK-037
sources: D-040
verification: test
rationale: The PO decides on launch and company formation from these measures (BG-001).
```

### SYS-120 In-app survey

The system shall let the business owner show a short survey in the app to a selected group of users and collect the answers.

```req
id: SYS-120
title: In-app survey
type: functional
status: approved
priority: must
phase: pilot
parents: STK-037
sources: D-040
verification: test
rationale: Willingness to pay and the tester rating in D-040 come from a survey.
```

### SYS-121 Reasons for stopping

The system shall ask a learner for their reason, with predefined options and free text, when they delete their account and when they open the app after 14 days without use.

```req
id: SYS-121
title: Reasons for stopping
type: functional
status: approved
priority: must
phase: pilot
parents: STK-038
sources: D-002
verification: test
rationale: The PO asked to know why people choose not to continue (D-002).
```

### SYS-122 Pseudonymous analytics

Product analytics shall use pseudonymous identifiers and shall contain no names, identity numbers, email addresses or text written by the learner.

```req
id: SYS-122
title: Pseudonymous analytics
type: constraint
status: approved
priority: must
phase: pilot
parents: STK-037, STK-045
verification: inspection
rationale: The business owner needs trends, not identities. Survey answers are stored apart from analytics.
```

## 2. Driving schools

### SYS-123 School-ready entitlement model

The account and entitlement model shall represent access given by a school licence in the same way as access from a private purchase.

```req
id: SYS-123
title: School-ready entitlement model
type: constraint
status: approved
priority: should
phase: pilot
parents: STK-039
sources: D-035
verification: inspection
rationale: D-035 requires school licences to be designed in from the start, so that the school channel needs no rebuild.
```

### SYS-124 School organisation accounts

The system shall let a driving school have an organisation account with administrators and instructors.

```req
id: SYS-124
title: School organisation accounts
type: functional
status: approved
priority: should
phase: later
parents: STK-039, STK-040
sources: D-035
verification: test
rationale: Schools need their own users to manage licences and follow learners.
```

### SYS-125 School licences

The system shall let a school buy a number of licences per package and access period, paid by invoice outside the app stores.

```req
id: SYS-125
title: School licences
type: functional
status: approved
priority: should
phase: later
parents: STK-039
sources: D-018, D-035
verification: test
rationale: Schools are invoiced outside the stores (D-018).
```

### SYS-126 Activation codes

The system shall let a school create activation codes that each give one learner one licence.

```req
id: SYS-126
title: Activation codes
type: functional
status: approved
priority: should
phase: later
parents: STK-039
sources: D-035
verification: test
rationale: Codes let a school hand out licences without handling the learners' accounts.
```

### SYS-127 Teacher view

The system shall show an instructor, for each learner linked to the school, the progress per test area, the readiness estimate and the exam simulation results.

```req
id: SYS-127
title: Teacher view
type: functional
status: approved
priority: should
phase: later
parents: STK-040
sources: D-035
verification: test
rationale: Insight into each learner is what makes a school choose a platform.
```

### SYS-128 Sharing with a school

The system shall share a learner's progress with a school only while the learner holds the school's licence or has accepted the school's link.

```req
id: SYS-128
title: Sharing with a school
type: constraint
status: approved
priority: should
phase: later
parents: STK-040, STK-045
verification: test
rationale: Progress data belongs to the learner and is shared only on a clear basis.
```

## Change log

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-12-05 | First version with SYS-118 to SYS-128, approved by the PO's merge. |
