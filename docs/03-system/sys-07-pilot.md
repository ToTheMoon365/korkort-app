---
id: SYRS-001.7
title: System Requirements - Pilot
type: specification
part of: SYRS-001
status: approved
version: 1.8
date: 2026-12-25
owner: Claude (senior systems engineer)
approver: Product Owner
---

# System Requirements: Pilot

These requirements apply in pilot mode only (see [syrs.md](syrs.md) section 4). Where they differ from a requirement for production mode, they take precedence during the pilot.

Testers sign in with a one-time code sent by email (D-102), so there are no passwords. The launch keeps the same sign-in (D-203).

The pilot runs only on Android. iPhone comes with the public launch (D-110).

### SYS-155 Pilot content

The pilot shall contain only the car B package for Sweden.

```req
id: SYS-155
title: Pilot content
type: constraint
status: approved
priority: must
phase: pilot
parents: STK-049
sources: D-036
verification: inspection
rationale: One package shortens the time to the pilot (D-036).
```

### SYS-156 Invitation only

In the pilot, the system shall let only persons with a valid invitation from the business owner create an account.

```req
id: SYS-156
title: Invitation only
type: functional
status: approved
priority: must
phase: pilot
parents: STK-050
sources: D-038
verification: test
rationale: The pilot is closed to invited testers (D-038).
```

### SYS-157 Pilot sign-in

In the pilot, testers shall sign in with a one-time code sent to the email address that received the invitation.

```req
id: SYS-157
title: Pilot sign-in
type: functional
status: approved
priority: must
phase: pilot
parents: STK-050
sources: D-038, D-102
verification: test
rationale: An email code needs no password and no eID (D-102), and the launch keeps it (D-203).
```

### SYS-158 Pilot account recovery

The business owner shall be able to move a pilot tester's account to a new email address without losing the tester's progress.

```req
id: SYS-158
title: Pilot account recovery
type: functional
status: approved
priority: should
phase: pilot
parents: STK-050
sources: D-102
verification: test
rationale: A tester who loses access to their email address keeps their account. This is the pilot's answer to "forgot password".
```

### SYS-159 Pilot access without payment

In the pilot, an invitation shall give access to the car B package for the pilot period without payment.

```req
id: SYS-159
title: Pilot access without payment
type: functional
status: approved
priority: must
phase: pilot
parents: STK-050, STK-049
sources: D-039, D-145
verification: test
rationale: Testers use the full package for free. The pilot takes no payments (D-145).
```

### SYS-160 Payments in test mode

In the pilot, all payments shall run in the payment providers' test mode.

```req
id: SYS-160
title: Payments in test mode
type: constraint
status: approved
priority: must
phase: pilot
parents: STK-052, STK-026
sources: D-039, D-145
verification: test
rationale: The pilot handles no real money (D-039), and real payments need a company (D-038). Since D-145 the pilot takes no payments at all, and the API still refuses a live key, so that no real money can move by mistake.
```

### SYS-161 Pilot installation

Invited testers shall be able to install the pilot on their own phones with Android 9 or later by following written instructions, without store developer accounts.

```req
id: SYS-161
title: Pilot installation
type: constraint
status: approved
priority: must
phase: pilot
parents: STK-051
sources: D-038, D-103
verification: demonstration
rationale: An installation file avoids the store fees during the pilot (D-038). The pilot runs only on Android (D-103, D-110).
```

### SYS-162 Free plans only

In the pilot, every external service shall run on a free plan or in test mode, except the AI calls approved in D-042 and the managed database approved in D-104.

```req
id: SYS-162
title: Free plans only
type: constraint
status: approved
priority: must
phase: pilot
parents: STK-052
sources: D-039, D-042, D-104
verification: inspection
rationale: The pilot starts free (D-039). The live AI coach, within its cap (D-042), and the managed database (D-104) are the only approved costs.
```

### SYS-168 Pilot on iPhone

Invited testers shall be able to run the pilot on iPhone through Expo Go.

```req
id: SYS-168
title: Pilot on iPhone
type: constraint
status: deprecated
priority: could
phase: pilot
parents: STK-041
sources: D-038, D-103
verification: demonstration
rationale: Best effort (D-103). The work stops if a short, timeboxed check shows that Expo Go on iOS cannot open the pilot for invited testers at no cost. iOS is required from the public launch (STK-041). Deprecated by D-110, because Expo Go would send testers' data to Expo in the United States (ADR-010). iPhone comes with the App Store at the launch.
```

### SYS-170 Pilot question bank

When the pilot starts, the car B package shall contain at least 300 published questions, with at least 60 in each test area.

```req
id: SYS-170
title: Pilot question bank
type: constraint
status: approved
priority: must
phase: pilot
parents: STK-001, STK-006, STK-008
sources: D-109
verification: inspection
rationale: A smaller bank repeats too soon in adaptive practice, and the readiness estimate needs 150 answers with 10 in each test area (SYS-026). 60 per test area also leaves room for the exam simulation to draw 14 from each area (D-108).
```

### SYS-204 Pilot situations

When the pilot starts, the car B package shall hold at least 30 published traffic situations, with at least 10 of each of the pilot's kinds.

```req
id: SYS-204
title: Pilot situations
type: constraint
status: approved
priority: must
phase: pilot
parents: STK-049, STK-065
sources: D-144
verification: inspection
rationale: The testers judge whether Teoriproffs is worth paying for, and the situations are what makes it different (D-144). Ten of each kind repeat rarely in four to six weeks, and their variants add more.
```

### SYS-235 Testing without waiting

In a development build, the system shall let a tester put the app at any stage of a learner's way and at any state of the access, without waiting for the days to pass and without paying.

```req
id: SYS-235
title: Testing without waiting
type: functional
status: approved
priority: should
phase: pilot
parents: STK-050, STK-052
sources: D-137, D-191, D-206, D-207
verification: test
rationale: The PO tests the whole app from the first start to the day after the real test (D-206). A learner's way takes weeks, and a purchase costs money.
```

## Change log

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-12-05 | First version with SYS-155 to SYS-162, approved by the PO's merge. |
| 1.1 | 2026-12-05 | Change request for D-103: SYS-161 limited to Android and SYS-168 added for iPhone as best effort. |
| 1.2 | 2026-12-06 | Change request for D-104: SYS-162 allows the managed database that the PO approved. |
| 1.3 | 2026-12-10 | Change request for D-109 and D-110: SYS-170 sets the size of the pilot's question bank, SYS-168 is deprecated, and the introduction and the rationale of SYS-161 say that the pilot runs only on Android. |
| 1.4 | 2026-12-20 | Change request for D-144 and D-145: SYS-204 sets the number of traffic situations of the pilot. SYS-159 and SYS-160 say that the pilot takes no payments. |
| 1.5 | 2026-12-24 | D-198: the name is Teoriproffs in place of the working name. No requirement changes its meaning (WP-159). |
| 1.6 | 2026-12-24 | D-201: the rationale of SYS-170 says that the readiness estimate needs 150 answers, as SYS-026 does now. No requirement changes its meaning (WP-073). |
| 1.7 | 2026-12-25 | D-203: the rationale of SYS-157 and the introduction say that the launch keeps the sign-in by email. No requirement changes its meaning (WP-080). |
| 1.8 | 2026-12-25 | Change request for the settings of a tester (D-206, D-207): SYS-235 lets a tester put the app at any stage of a learner's way and at any state of the access. The PO approved the flow and the design in chat, and the merge baselines it (WP-166). |
