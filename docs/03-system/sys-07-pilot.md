---
id: SYRS-001.7
title: System Requirements - Pilot
type: specification
part of: SYRS-001
status: approved
version: 1.2
date: 2026-12-05
owner: Claude (senior systems engineer)
approver: Product Owner
---

# System Requirements: Pilot

These requirements apply in pilot mode only (see [syrs.md](syrs.md) section 4). Where they differ from a requirement for production mode, they take precedence during the pilot.

The pilot has no BankID (D-102). Testers sign in with a one-time code sent by email, so there are no passwords in the pilot either.

The pilot runs on Android. iPhone is best effort through Expo Go (D-103).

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
rationale: BankID comes at the public launch (D-102). An email code needs no password and no eID.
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
sources: D-039
verification: test
rationale: Testers use the full package for free. The team tests the purchase flow with test payments (SYS-160).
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
sources: D-039
verification: test
rationale: The pilot handles no real money (D-039), and real payments need a company (D-038).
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
rationale: An installation file avoids the store fees during the pilot (D-038). The pilot runs on Android (D-103); iPhone is covered by SYS-168.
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
status: approved
priority: could
phase: pilot
parents: STK-041
sources: D-038, D-103
verification: demonstration
rationale: Best effort (D-103). The work stops if a short, timeboxed check shows that Expo Go on iOS cannot open the pilot for invited testers at no cost. iOS is required from the public launch (STK-041).
```

## Change log

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-12-05 | First version with SYS-155 to SYS-162, approved by the PO's merge. |
| 1.1 | 2026-12-05 | Change request for D-103: SYS-161 limited to Android and SYS-168 added for iPhone as best effort. |
| 1.2 | 2026-12-06 | Change request for D-104: SYS-162 allows the managed database that the PO approved. |
