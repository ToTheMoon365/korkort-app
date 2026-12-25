---
id: SYRS-001.6
title: System Requirements - Quality, Privacy and Security
type: specification
part of: SYRS-001
status: approved
version: 1.6
date: 2026-12-25
owner: Claude (senior systems engineer)
approver: Product Owner
---

# System Requirements: Quality, Privacy and Security

Definitions, including the reference devices, are in [syrs.md](syrs.md) section 5.

## 1. Platforms and performance

### SYS-129 Supported platforms

The learner apps shall run on phones with iOS 16 or later and Android 9 or later.

```req
id: SYS-129
title: Supported platforms
type: constraint
status: approved
priority: must
phase: launch
parents: STK-041
sources: D-026, D-103
verification: test
rationale: These versions cover the large majority of phones in use, including older phones that many young learners have. In the pilot, Android is enough (D-103), see SYS-161 and SYS-168.
```

### SYS-130 Cold start time

The learner apps shall render the home screen within 2.5 seconds of a cold start at p95 on the reference devices, even when the launch screen still covers it.

```req
id: SYS-130
title: Cold start time
type: quality
status: approved
priority: must
phase: pilot
parents: STK-056
sources: D-132
verification: test
rationale: Learners open the app for short sessions, and a slow start makes them give up. A tap on the launch screen shows the rendered home screen at once (D-132).
```

### SYS-131 Screen transitions

The learner apps shall show the next question within 300 ms at p95 on the reference devices, without empty placeholders for content stored on the device.

```req
id: SYS-131
title: Screen transitions
type: quality
status: approved
priority: must
phase: pilot
parents: STK-056
verification: test
rationale: The competitor showed empty boxes for several seconds in our walkthrough.
```

### SYS-132 Crash-free sessions

At least 99.5% of learner app sessions per week shall end without a crash.

```req
id: SYS-132
title: Crash-free sessions
type: quality
status: approved
priority: must
phase: pilot
parents: STK-056
verification: analysis
rationale: Recent reviews of the competitor describe the app as unstable. Stability drives the store rating (BG-004).
```

### SYS-133 Backend response time

Backend requests, except requests to the coach, shall complete within 500 ms at p95 under the load in SYS-134.

```req
id: SYS-133
title: Backend response time
type: quality
status: approved
priority: must
phase: launch
parents: STK-046, STK-056
verification: test
rationale: Sign-in, purchase and synchronisation shall not feel slow at peak load.
```

### SYS-134 Peak load

The system shall serve 50,000 monthly active users with a peak of 5,000 simultaneously active users and 500 backend requests per second, while meeting SYS-133.

```req
id: SYS-134
title: Peak load
type: quality
status: approved
priority: must
phase: launch
parents: STK-046
sources: D-025
verification: test
rationale: The peak is estimated from 50,000 monthly users (D-025) who study mostly in the evenings.
```

### SYS-135 Growth headroom

The system shall be able to serve ten times the load in SYS-134 by adding infrastructure resources, without changes to the application code.

```req
id: SYS-135
title: Growth headroom
type: quality
status: approved
priority: must
phase: launch
parents: STK-046
sources: D-025
verification: analysis
rationale: D-025 requires headroom to grow tenfold.
```

### SYS-171 Updates over the air

The system shall deliver new versions of the learner app's code and bundled content to the installed apps of the same native version without a new installation.

```req
id: SYS-171
title: Updates over the air
type: functional
status: approved
priority: must
phase: pilot
parents: STK-060
sources: D-113, ADR-010
verification: test
rationale: Corrections then reach the users within days, without a new APK in the pilot or a store review after the launch. In the pilot, the content ships inside the app (ADR-003).
```

## 2. Availability and resilience

### SYS-136 Backend availability

The backend functions for sign-in, purchase and synchronisation shall be available 99.5% of each calendar month, excluding announced maintenance of at most 4 hours per month.

```req
id: SYS-136
title: Backend availability
type: quality
status: approved
priority: must
phase: launch
parents: STK-056
verification: analysis
rationale: Study works without the backend (SYS-137), so 99.5% is enough. The pilot runs on free plans without an availability target.
```

### SYS-137 Study without the backend

Practice, exam simulations and progress shall keep working for content on the device when the backend or the AI service is unreachable.

```req
id: SYS-137
title: Study without the backend
type: quality
status: approved
priority: must
phase: pilot
parents: STK-047
sources: D-014
verification: test
rationale: An outage shall not stop core study (STK-047).
```

## 3. Privacy

### SYS-138 Data in the EU/EEA

The system shall store and process personal data, including backups and AI processing, only in data centres within the EU/EEA.

```req
id: SYS-138
title: Data in the EU/EEA
type: constraint
status: approved
priority: must
phase: pilot
parents: STK-044
sources: D-027, A-001
verification: inspection
rationale: D-027 requires an EU region. This also limits the choice of AI provider.
```

### SYS-139 Processors

Every service that processes personal data on behalf of the system shall be covered by a data processing agreement that keeps the processing within the EU/EEA.

```req
id: SYS-139
title: Processors
type: constraint
status: approved
priority: must
phase: pilot
parents: STK-044
sources: D-027
verification: inspection
rationale: GDPR requires an agreement with every processor. Services that are independent controllers of the data they receive, such as the payment provider and the app stores, sign no such agreement; the privacy notice names them as recipients (SYS-144).
```

### SYS-140 No identity numbers

The system shall store no personal identity number.

```req
id: SYS-140
title: No identity numbers
type: constraint
status: approved
priority: must
phase: pilot
parents: STK-045
sources: D-203
verification: inspection
rationale: No function needs the number, because the account is enough to buy and use a package (D-203). The phone covers it in the picture of an official result before it sends the picture. The school model may need the number later, which would be a change request.
```

### SYS-141 Data inventory

The system shall collect only the personal data listed in its data inventory, where each item has a documented purpose and legal basis.

```req
id: SYS-141
title: Data inventory
type: constraint
status: approved
priority: must
phase: pilot
parents: STK-045
sources: A-001
verification: inspection
rationale: The inventory makes data minimisation checkable and is the basis of the privacy notice.
```

### SYS-142 Retention

The system shall delete or anonymise a learner's personal data 24 months after their last access ended, except records that the Swedish Bookkeeping Act requires to be kept.

```req
id: SYS-142
title: Retention
type: constraint
status: approved
priority: must
phase: launch
parents: STK-045
verification: test
rationale: GDPR forbids keeping personal data longer than needed. 24 months covers learners who return for another licence.
```

### SYS-143 Data sent to the AI service

The system shall not send the learner's name, identity number or contact details to the AI service, and shall delete stored coach conversations after 90 days.

```req
id: SYS-143
title: Data sent to the AI service
type: constraint
status: approved
priority: must
phase: pilot
parents: STK-044, STK-045
sources: D-042
verification: test
rationale: The coach needs the question, not the person.
```

### SYS-144 Privacy notice

The system shall show the privacy notice and the terms of use before an account is created, and shall keep them available in the app.

```req
id: SYS-144
title: Privacy notice
type: constraint
status: approved
priority: must
phase: pilot
parents: STK-045, STK-053
verification: inspection
rationale: GDPR requires information at collection. Pilot testers are real people with real email addresses.
```

### SYS-145 Access to own data

The system shall let the user download their personal data in a machine-readable format from within the app.

```req
id: SYS-145
title: Access to own data
type: functional
status: approved
priority: must
phase: launch
parents: STK-053
verification: test
rationale: GDPR gives the rights of access and data portability. In the pilot, the PO handles requests manually.
```

### SYS-146 Correct own data

The system shall let the user correct the personal data that they have entered, from within the app.

```req
id: SYS-146
title: Correct own data
type: functional
status: approved
priority: must
phase: launch
parents: STK-053
verification: test
rationale: GDPR gives the right to rectification.
```

### SYS-147 Delete account

The system shall let the user delete their account from within the app, and shall erase or anonymise their personal data within 30 days, except records that the law requires to be kept.

```req
id: SYS-147
title: Delete account
type: functional
status: approved
priority: must
phase: launch
parents: STK-053
verification: test
rationale: GDPR gives the right to erasure, and Apple requires account deletion in the app.
```

## 4. Security

### SYS-148 Encryption

The system shall encrypt personal data in transit with TLS 1.2 or later and at rest.

```req
id: SYS-148
title: Encryption
type: constraint
status: approved
priority: must
phase: pilot
parents: STK-057
verification: inspection
rationale: Encryption is a baseline measure for personal data under GDPR.
```

### SYS-149 Staff access

Staff access to personal data shall require an individual account with two-factor authentication, and every access shall be logged.

```req
id: SYS-149
title: Staff access
type: constraint
status: approved
priority: must
phase: pilot
parents: STK-057
verification: inspection
rationale: Shared or weak staff accounts are a common cause of data breaches.
```

### SYS-150 Device sessions

The learner apps shall keep sign-in credentials only in the platform's secure storage, and a session shall expire after 90 days without use.

```req
id: SYS-150
title: Device sessions
type: constraint
status: approved
priority: must
phase: pilot
parents: STK-057
verification: test
rationale: Credentials must not leak from a lost device, and forgotten devices shall not stay signed in forever.
```

### SYS-151 Security verification

Before the public launch and before each major release, the system shall pass a security review against OWASP MASVS with the MAS-L1 testing profile for the apps and OWASP ASVS level 2 for the backend.

```req
id: SYS-151
title: Security verification
type: constraint
status: approved
priority: must
phase: launch
parents: STK-057
verification: inspection
rationale: Recognised checklists make the security level checkable. ASVS level 2 fits a system with personal data and payments.
```

### SYS-152 No card data

The system shall never receive or store card numbers; card payments shall be handled entirely by the payment provider.

```req
id: SYS-152
title: No card data
type: constraint
status: approved
priority: must
phase: pilot
parents: STK-057
verification: inspection
rationale: Keeping card data out of the system removes most of the PCI DSS burden and risk.
```

### SYS-153 Logs without sensitive data

Logs shall not contain identity numbers, payment data, sign-in codes or the text of coach conversations.

```req
id: SYS-153
title: Logs without sensitive data
type: constraint
status: approved
priority: must
phase: pilot
parents: STK-057, STK-045
verification: inspection
rationale: Logs are copied and kept widely, so sensitive data must never reach them.
```

### SYS-154 No advertising or tracking components

The learner apps shall contain no advertising and no third-party component used for advertising or cross-app tracking.

```req
id: SYS-154
title: No advertising or tracking components
type: constraint
status: approved
priority: must
phase: pilot
parents: STK-048, STK-045
sources: A-003
verification: inspection
rationale: The product shows no ads (STK-048), and tracking components would collect data the product does not need.
```

### SYS-169 Open-source notices

The learner apps, the web pages and the admin shall show the copyright and licence notices of the open-source software that they send to the user's device.

```req
id: SYS-169
title: Open-source notices
type: functional
status: approved
priority: must
phase: pilot
parents: STK-059
sources: D-107
verification: test
rationale: Licences such as MIT, BSD and Apache-2.0 allow the software to be distributed on the condition that its notices come with every copy. The apps, the web pages and the admin all send copies of such software to the users' devices.
```

### SYS-172 Authentic updates

The learner app shall apply only the updates that the business owner's release process has published.

```req
id: SYS-172
title: Authentic updates
type: functional
status: approved
priority: must
phase: pilot
parents: STK-060, STK-057
sources: D-113, ADR-010
verification: test
rationale: A forged update would run with the app's rights on every device that applies it.
```

## Change log

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-12-05 | First version with SYS-129 to SYS-154, approved by the PO's merge. |
| 1.1 | 2026-12-05 | Change request for D-103: SYS-129 moved to the launch. |
| 1.2 | 2026-12-07 | Clarification: SYS-139 applies to services that process personal data on behalf of the system. Independent controllers are named in the privacy notice instead (ADR-004, ADR-007, ADR-009). |
| 1.3 | 2026-12-08 | Change request for D-107: SYS-169 adds the open-source notices in the learner apps, the web pages and the admin. |
| 1.4 | 2026-12-10 | Change request for D-113: SYS-171 adds updates over the air, and SYS-172 lets the learner app apply only authentic updates. |
| 1.5 | 2026-12-14 | Change request for D-132: SYS-130 counts a cold start until the home screen has rendered, even when the launch screen still covers it, because the launch screen plays for about 5 seconds. |
| 1.6 | 2026-12-25 | Change request for D-203: SYS-140 stores no identity number at all, in place of a keyed hash, and holds from the pilot, because the account is enough. The rationales of SYS-139 and of the right to rectification no longer name the eID. The PO's merge approves it (WP-080). |
