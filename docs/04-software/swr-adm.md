---
id: SRS-001.ADM
title: Software Requirements - Admin (ADM)
type: specification
part of: SRS-001
status: approved
version: 1.0
date: 2026-12-07
owner: Claude (senior systems engineer)
approver: Product Owner
---

# Software Requirements: Admin (ADM)

The admin gives the business owner and staff their functions: invitations, metrics, error report handling, guarantee claims, refunds and the AI cost settings, and later the school portal (ADR-001). In the pilot, the admin functions are scripts in `tools/admin/` or one small admin page. From the launch, they are a web app (ADR-001, section 3). Every admin function calls the API and is used with an individual staff account (SYS-149).

Definitions are in the [SyRS](../03-system/syrs.md), section 5, and the conventions in [srs.md](srs.md).

This file has 6 software requirements: 6 for the pilot, 0 for the launch and 0 for later.

## 1. AI coach settings

### SWR-ADM-001 Daily coach limit setting

The admin shall let the business owner set the daily number of coach questions per learner.

```req
id: SWR-ADM-001
title: Daily coach limit setting
type: functional
status: approved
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
status: approved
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
status: approved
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
status: approved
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
status: approved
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
status: approved
priority: must
phase: pilot
parents: SYS-049
sources: D-040
verification: test
rationale: The pilot exit criteria require every reported error to be resolved within 7 days (D-040).
```

## Change log

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-12-07 | First version, approved by the PO's merge. |
