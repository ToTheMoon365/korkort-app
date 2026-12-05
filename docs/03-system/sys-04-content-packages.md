---
id: SYRS-001.4
title: System Requirements - Content and Packages
type: specification
part of: SYRS-001
status: approved
version: 1.0
date: 2026-12-05
owner: Claude (senior systems engineer)
approver: Product Owner
---

# System Requirements: Content and Packages

Definitions are in [syrs.md](syrs.md) section 5.

## 1. Content management

### SYS-102 Content model

The system shall store each question with its package, test area, knowledge point, text, media, answer options, correct option, explanation per option, source references, language versions, version and state.

```req
id: SYS-102
title: Content model
type: functional
status: approved
priority: must
phase: pilot
parents: STK-035, STK-042, STK-043
sources: D-011, D-037
verification: inspection
rationale: A complete content model from the pilot makes the content traceable and lets new packages reuse it.
```

### SYS-103 Content states

Each content item shall pass through the states draft, verified, approved and published, and only published items shall reach learners.

```req
id: SYS-103
title: Content states
type: functional
status: approved
priority: must
phase: pilot
parents: STK-032, STK-033
sources: D-037
verification: test
rationale: Nothing reaches learners without verification and approval (D-037).
```

### SYS-104 Verification record

The system shall record, for each content item and language version, the verification against each cited provision: the result, the verifying person or AI agent, and the time.

```req
id: SYS-104
title: Verification record
type: functional
status: approved
priority: must
phase: pilot
parents: STK-032
sources: D-037
verification: inspection
rationale: The record shows afterwards that every question was checked against its source.
```

### SYS-105 Content release approval

A content release shall reach learners only after a person with the approver role has approved it.

```req
id: SYS-105
title: Content release approval
type: functional
status: approved
priority: must
phase: pilot
parents: STK-033
sources: D-037
verification: test
rationale: A responsible person approves what learners see. In the pilot, the approver is the PO (D-037).
```

### SYS-106 Review sample

For each content release, the system shall draw a random sample of 10% of the new or changed items, at least 20 items or all items if fewer, for the approver to review before approval.

```req
id: SYS-106
title: Review sample
type: functional
status: approved
priority: must
phase: pilot
parents: STK-033
sources: D-037
verification: test
rationale: D-037 has the PO approve samples. A random sample gives a fair picture of the quality of the release.
```

### SYS-107 Content origin

Each content item shall record whether it is original work or comes from a named source that is free to use, and whether AI took part in writing it.

```req
id: SYS-107
title: Content origin
type: functional
status: approved
priority: must
phase: pilot
parents: STK-034
sources: D-012, A-002
verification: inspection
rationale: The record proves that no competitor content is used.
```

### SYS-108 Content versions

The system shall keep every published version of a content item and record which version the learner answered.

```req
id: SYS-108
title: Content versions
type: functional
status: approved
priority: must
phase: pilot
parents: STK-035
verification: test
rationale: Error reports and statistics must point to the exact text the learner saw.
```

### SYS-109 Automated content checks

The system shall reject a content release that contains a question without an explanation for every option, without a source reference, or without all launch languages.

```req
id: SYS-109
title: Automated content checks
type: functional
status: approved
priority: must
phase: pilot
parents: STK-032, STK-016
verification: test
rationale: Automated checks stop incomplete content before a person spends time reviewing it.
```

### SYS-110 Withdraw a question

The content editor shall be able to withdraw a published question, which removes it from practice and exam simulations with the next content release.

```req
id: SYS-110
title: Withdraw a question
type: functional
status: approved
priority: must
phase: pilot
parents: STK-014, STK-036
verification: test
rationale: A question found to be wrong must leave quickly.
```

### SYS-111 Web-based content tool

The system shall give content editors and approvers their functions through a web browser.

```req
id: SYS-111
title: Web-based content tool
type: functional
status: approved
priority: must
phase: launch
parents: STK-035
sources: D-013
verification: demonstration
rationale: D-013 decided a web-based content tool. In the pilot, content is kept as files in the repository and reviewed through pull requests.
```

## 2. Content delivery

### SYS-112 Content delivery without app update

The system shall deliver an approved content release to a device the next time the app is opened with a network connection, without an app update.

```req
id: SYS-112
title: Content delivery without app update
type: functional
status: approved
priority: must
phase: launch
parents: STK-036
sources: OPP-09
verification: test
rationale: Rule changes and corrections shall not wait for store review.
```

### SYS-113 Exam format in content

The exam format of a package shall be part of the package content, so that it can change through a content release.

```req
id: SYS-113
title: Exam format in content
type: functional
status: approved
priority: must
phase: launch
parents: STK-036, STK-042
sources: A-004
verification: test
rationale: Authorities change test formats, for example with directive (EU) 2025/2205.
```

## 3. Packages and countries

### SYS-114 Packages defined by data

A package shall be defined by data: country, licence category, content languages, test areas, exam format, content and prices.

```req
id: SYS-114
title: Packages defined by data
type: functional
status: approved
priority: must
phase: pilot
parents: STK-042, STK-043
sources: D-010
verification: inspection
rationale: Designed in from the pilot, so that new packages need no code.
```

### SYS-115 New package without app update

The business owner shall be able to make a new package available to learners through a content release, without an app update.

```req
id: SYS-115
title: New package without app update
type: functional
status: approved
priority: must
phase: later
parents: STK-042, STK-043
sources: D-006, D-010
verification: demonstration
rationale: Moped, motorcycle and the Nordic countries follow after the pilot (D-036, D-006).
```

### SYS-116 Prices per currency

The system shall price each package in the currency of its country.

```req
id: SYS-116
title: Prices per currency
type: functional
status: approved
priority: must
phase: later
parents: STK-042
sources: D-006
verification: test
rationale: Norway, Denmark and Finland use NOK, DKK and EUR.
```

### SYS-117 Local formats

The system shall show dates, numbers and prices in the format of the learner's selected language and country.

```req
id: SYS-117
title: Local formats
type: functional
status: approved
priority: should
phase: later
parents: STK-042
verification: test
rationale: Formats differ between the countries and languages.
```

## Change log

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-12-05 | First version with SYS-102 to SYS-117, approved by the PO's merge. |
