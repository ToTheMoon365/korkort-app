---
id: SYRS-001.2
title: System Requirements - Language, Accessibility and Offline Use
type: specification
part of: SYRS-001
status: approved
version: 1.0
date: 2026-12-05
owner: Claude (senior systems engineer)
approver: Product Owner
---

# System Requirements: Language, Accessibility and Offline Use

Definitions are in [syrs.md](syrs.md) section 5.

## 1. Languages

### SYS-053 Interface languages

The learner apps shall provide their whole interface in Swedish, English, Arabic and Somali.

```req
id: SYS-053
title: Interface languages
type: functional
status: approved
priority: must
phase: pilot
parents: STK-016
sources: D-007
verification: test
rationale: These are the launch languages chosen by the PO (D-007).
```

### SYS-054 Content languages

Every published question, answer option, explanation, road sign name and theory section in the car B package shall exist in Swedish, English, Arabic and Somali.

```req
id: SYS-054
title: Content languages
type: quality
status: approved
priority: must
phase: pilot
parents: STK-016
sources: D-007
verification: test
rationale: Learners shall be able to study everything in their language. The wording of cited provisions is shown in Swedish, the only official language of Swedish statutes.
```

### SYS-055 Right-to-left layout

The system shall lay out the interface and the content from right to left when Arabic is selected.

```req
id: SYS-055
title: Right-to-left layout
type: functional
status: approved
priority: must
phase: pilot
parents: STK-016
sources: D-007
verification: test
rationale: Arabic is written from right to left (D-007).
```

### SYS-056 Language switch per question

The system shall let the learner switch the current question, its answer options and its explanation between the learner's primary language and the one secondary language that the learner has chosen, with one action, without losing the answer already given.

```req
id: SYS-056
title: Language switch per question
type: functional
status: approved
priority: must
phase: pilot
parents: STK-017
sources: D-007, OPP-02, D-117
verification: test
rationale: This is a key differentiator. The competitor switches the language of the whole material in its settings.
```

### SYS-057 Two languages side by side

The system shall let the learner show the current question and its answer options in the primary and the secondary language at the same time.

```req
id: SYS-057
title: Two languages side by side
type: functional
status: approved
priority: should
phase: launch
parents: STK-017
sources: OPP-02, D-117
verification: test
rationale: Learners who take the official test in Swedish can learn the Swedish terms next to their own language.
```

### SYS-058 Translation verification

Every translated content item shall be verified against its Swedish original before publication, and the verification shall be recorded as in SYS-104.

```req
id: SYS-058
title: Translation verification
type: quality
status: approved
priority: must
phase: pilot
parents: STK-016, STK-032
sources: D-037
verification: inspection
rationale: A translation can change the meaning of a traffic rule, and AI translation is used in the pilot.
```

## 2. Read-aloud

### SYS-059 Read-aloud

On the learner's request, the system shall read aloud the question, each answer option and the explanation in the language shown.

```req
id: SYS-059
title: Read-aloud
type: functional
status: approved
priority: must
phase: pilot
parents: STK-018
sources: D-007, D-011
verification: test
rationale: Read-aloud helps learners with dyslexia or limited reading skills. Not every device has a Somali voice, so the architecture decides how each language is voiced.
```

### SYS-060 Read-aloud speed

The system shall let the learner set the read-aloud speed between 0.75 and 1.5 times normal speed.

```req
id: SYS-060
title: Read-aloud speed
type: functional
status: approved
priority: should
phase: pilot
parents: STK-018
verification: test
rationale: Learners listen at different speeds, especially in a second language.
```

### SYS-061 Read-aloud offline

Read-aloud shall work without a network connection for packages stored on the device.

```req
id: SYS-061
title: Read-aloud offline
type: functional
status: approved
priority: must
phase: launch
parents: STK-018, STK-020
sources: D-023
verification: test
rationale: Offline use covers the whole package (D-023), including read-aloud.
```

## 3. Accessibility

### SYS-062 WCAG 2.2 AA

The learner apps shall meet the WCAG 2.2 level A and AA success criteria, as applied to mobile apps by EN 301 549 clause 11.

```req
id: SYS-062
title: WCAG 2.2 AA
type: constraint
status: approved
priority: must
phase: pilot
parents: STK-019
sources: D-024
verification: inspection
rationale: The PO chose WCAG 2.2 AA (D-024). EN 301 549 is the European standard that applies WCAG to apps.
```

### SYS-063 Text alternatives

Every image that is an answer option, and every image that carries information needed to answer, shall have a text alternative that VoiceOver and TalkBack read.

```req
id: SYS-063
title: Text alternatives
type: functional
status: approved
priority: must
phase: pilot
parents: STK-019
verification: test
rationale: The competitor's image answer options have no text for screen readers.
```

### SYS-064 Text size

The learner apps shall follow the system text size setting up to 200% without loss of content or function.

```req
id: SYS-064
title: Text size
type: functional
status: approved
priority: must
phase: pilot
parents: STK-019
verification: test
rationale: Many users need larger text, and WCAG requires text that can be resized to 200%.
```

### SYS-065 Light and dark appearance

The learner apps shall offer a light and a dark appearance, both meeting the WCAG 2.2 AA contrast requirements.

```req
id: SYS-065
title: Light and dark appearance
type: functional
status: approved
priority: should
phase: pilot
parents: STK-019
verification: test
rationale: Some users read better in dark mode, and many study in the evening.
```

## 4. Offline use

### SYS-066 Offline package

The system shall store a purchased package on the device so that practice, exam simulations, explanations, road signs, theory sections and progress work without a network connection.

```req
id: SYS-066
title: Offline package
type: functional
status: approved
priority: must
phase: launch
parents: STK-020
sources: D-023
verification: test
rationale: Learners often study on buses, trains and in cars (D-023).
```

### SYS-067 Offline answers synchronised

The system shall record answers given without a connection and synchronise them when a connection is available, without losing or duplicating any answer.

```req
id: SYS-067
title: Offline answers synchronised
type: functional
status: approved
priority: must
phase: pilot
parents: STK-020, STK-022
verification: test
rationale: Lost answers would corrupt progress and readiness. Pilot testers also meet poor connections.
```

### SYS-068 Offline access period

The system shall keep a purchased package usable without a connection for at least 30 days, within the access period.

```req
id: SYS-068
title: Offline access period
type: functional
status: approved
priority: must
phase: launch
parents: STK-020, STK-026
verification: test
rationale: Access needs an occasional check with the backend. 30 days balances offline use against misuse.
```

### SYS-069 Package storage size

The car B package in one content language shall take at most 150 MB of device storage, including images and excluding read-aloud audio.

```req
id: SYS-069
title: Package storage size
type: quality
status: approved
priority: should
phase: launch
parents: STK-020
verification: test
rationale: Many learners have phones with little free storage.
```

## Change log

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-12-05 | First version with SYS-053 to SYS-069, approved by the PO's merge. |
