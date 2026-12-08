---
id: TCS-001.ADM
title: Test Cases - Admin (ADM)
type: specification
part of: TCS-001
status: approved
version: 1.1
date: 2026-12-08
owner: Claude (senior systems engineer)
approver: Product Owner
---

# Test Cases: Admin (ADM)

Test cases for the admin functions. In the pilot they test the admin scripts against the test backend. From the launch they run as Playwright tests of the admin web app. Some admin requirements are verified together with the API in [tc-api.md](tc-api.md) and [tc-ai.md](tc-ai.md).

This file has 6 test cases: 1 integration, 5 system.

## 1. Error reports

### TC-ADM-001 Error report handling

Create three error reports, one of them 8 days old, and handle them as the content editor. Expected: the list shows question, category, comment, content version, content language and state, newest first; the editor can set accepted, rejected and fixed; resolved reports show their resolution time, and the open report older than 7 days is marked.

```test
id: TC-ADM-001
title: Error report handling
verifies: SWR-ADM-004, SYS-049, SWR-ADM-005, SWR-ADM-006
level: system
status: approved
```

## 2. Invitations

### TC-ADM-002 Invitations

Create invitations for three addresses with an end date, use one and let one expire. Expected: three invitation emails are sent, and the list shows the states sent, used and expired.

```test
id: TC-ADM-002
title: Invitations
verifies: SWR-ADM-007, SYS-156, SYS-159, SWR-ADM-008
level: system
status: approved
```

## 3. Metrics and surveys

### TC-ADM-003 Store downloads

Import one day of test download reports from App Store Connect and the Google Play Console. Expected: the metrics show the downloads per store for that day.

```test
id: TC-ADM-003
title: Store downloads
verifies: SWR-ADM-011
level: integration
status: approved
```

### TC-ADM-004 Survey results and reasons for stopping

Answer a test survey with 10 learners and give 5 reasons for stopping. Expected: the admin shows the count per option, the mean rating and the free texts.

```test
id: TC-ADM-004
title: Survey results and reasons for stopping
verifies: SWR-ADM-014, SWR-ADM-015
level: system
status: approved
```

## 4. School portal

### TC-ADM-005 Teacher view

Sign in as an instructor of a school with two linked learners. Expected: the progress per test area, the readiness estimate and the exam results are shown for each linked learner, and nothing for other learners.

```test
id: TC-ADM-005
title: Teacher view
verifies: SWR-ADM-022, SYS-127
level: system
status: approved
```

## 5. Open-source notices

### TC-ADM-006 Open-source notices in the admin

Build the admin web app, open the open-source notices from the menu, and compare the list with the third-party scripts and fonts in the build output. Expected: every package and font appears with its name, version and licence text, and the list names nothing that the admin does not send.

```test
id: TC-ADM-006
title: Open-source notices in the admin
verifies: SWR-ADM-025, SYS-169
level: system
status: approved
```

## Change log

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-12-07 | First version, approved by the PO's merge. |
| 1.1 | 2026-12-08 | Change request for D-107: TC-ADM-006 verifies the open-source notices. |
