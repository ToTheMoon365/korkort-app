---
id: SRS-001.API
title: Software Requirements - Backend (API)
type: specification
part of: SRS-001
status: approved
version: 1.0
date: 2026-12-07
owner: Claude (senior systems engineer)
approver: Product Owner
---

# Software Requirements: Backend (API)

The backend is one TypeScript service on Scaleway in the Paris region (ADR-003). It handles accounts and sign-in, entitlements, purchases, sync of answer events, distribution of content releases, error reports, surveys and metrics. The AI gateway is a module of the same service, with its own requirements in [swr-ai.md](swr-ai.md).

Definitions are in the [SyRS](../03-system/syrs.md), section 5, and the conventions in [srs.md](srs.md).

This file has 8 software requirements: 5 for the pilot, 3 for the launch and 0 for later.

## 1. Reports from learners

### SWR-API-001 Error report storage

The API shall store each error report with the question ID, the content version, the content language, the category, the comment, the account's pseudonymous ID and the time of the report.

```req
id: SWR-API-001
title: Error report storage
type: functional
status: approved
priority: must
phase: pilot
parents: SYS-048
verification: test
rationale: The report must point to the exact text that the learner saw (SYS-108).
```

### SWR-API-002 Error report states

The API shall give each error report one of the states new, accepted, rejected or fixed, starting with new, and shall record the time of every change of state.

```req
id: SWR-API-002
title: Error report states
type: functional
status: approved
priority: must
phase: pilot
parents: SYS-049
verification: test
rationale: The pilot exit criteria require every reported error to be resolved within 7 days (D-040).
```

### SWR-API-003 Resolution in the next sync

When an error report changes to fixed or rejected, the API shall include the outcome in the reporting learner's next sync.

```req
id: SWR-API-003
title: Resolution in the next sync
type: functional
status: approved
priority: could
phase: launch
parents: SYS-050
sources: ADR-009
verification: test
rationale: The app shows the outcome without a push service (ADR-009).
```

### SWR-API-004 Official result storage

The API shall store each official result report with its date, licence category, attempt number and result, the learner's readiness estimate on the test date and the time of the report.

```req
id: SWR-API-004
title: Official result storage
type: functional
status: approved
priority: must
phase: pilot
parents: SYS-051
sources: D-015
verification: test
rationale: The data measures BG-003, supports guarantee claims and calibrates the readiness estimate.
```

### SWR-API-005 Readiness calibration

Once a month, the API shall compute the difference between the mean readiness estimate on the test date and the observed pass rate of the learners who reported an official result, and shall make it available to the admin when at least 200 results exist.

```req
id: SWR-API-005
title: Readiness calibration
type: quality
status: approved
priority: should
phase: launch
parents: SYS-027
verification: analysis
rationale: A readiness estimate is only useful if it is honest.
```

## 2. Sync and offline use

### SWR-API-006 Idempotent event intake

The API shall store each answer event once, identified by the event ID created on the device, and shall confirm a repeated upload of the same event without storing it again.

```req
id: SWR-API-006
title: Idempotent event intake
type: functional
status: approved
priority: must
phase: pilot
parents: SYS-067
sources: ADR-001
verification: test
rationale: Repeated uploads after a dropped connection must not double any answer.
```

### SWR-API-007 Entitlements in every sync

The API shall return the learner's valid entitlements with their packages and end dates in every sync response.

```req
id: SWR-API-007
title: Entitlements in every sync
type: functional
status: approved
priority: must
phase: launch
parents: SYS-068
sources: ADR-001
verification: test
rationale: The app needs a recent check to keep a package usable offline.
```

### SWR-API-008 Somali audio in the pilot

In the pilot, the API shall serve the Somali audio files of the current content release to signed-in testers.

```req
id: SWR-API-008
title: Somali audio in the pilot
type: functional
status: approved
priority: must
phase: pilot
parents: SYS-059
sources: ADR-006
verification: test
rationale: In the pilot, Somali audio is downloaded when it is first played (ADR-006).
```

## Change log

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-12-07 | First version, approved by the PO's merge. |
