---
id: TCS-001.CMS
title: Test Cases - Content System (CMS)
type: specification
part of: TCS-001
status: approved
version: 1.15
date: 2026-12-26
owner: Claude (senior systems engineer)
approver: Product Owner
---

# Test Cases: Content System (CMS)

Test cases for the content schema, the content checks and the content build. Unit tests run with Vitest on the test package and on fixtures that each contain one deliberate fault. The [test plan](test-plan.md) describes the test package and the environments.

This file has 44 test cases: 29 unit, 8 integration, 1 system, 6 review.

## 1. Questions, explanations and sources

### TC-CMS-001 Answer options

Run the checks on questions with 1, 2, 5 and 6 options and with 0, 1 and 2 correct options. Expected: only the questions with 2 to 5 options and exactly one correct option pass.

```test
id: TC-CMS-001
title: Answer options
verifies: SWR-CMS-001, SYS-002, SYS-109
level: unit
status: passed
```

### TC-CMS-002 Explanation for every option

Run the checks on a release in which one option of one question lacks its Somali explanation. Expected: the release is rejected, and the missing explanation is named.

```test
id: TC-CMS-002
title: Explanation for every option
verifies: SWR-CMS-002, SYS-008, SYS-109
level: unit
status: passed
```

### TC-CMS-003 Source reference

Run the checks on questions without a source reference and with references that lack the name, the number or the section. Expected: each is rejected, and "Trafikförordningen (1998:1276) 3 kap. 18 §" passes.

```test
id: TC-CMS-003
title: Source reference
verifies: SWR-CMS-003, SYS-009, SYS-109
level: unit
status: passed
```

### TC-CMS-004 Provision wording in the release

Build a release of the test package. Expected: it contains the wording of every provision that a published question cites.

```test
id: TC-CMS-004
title: Provision wording in the release
verifies: SWR-CMS-004
level: integration
status: passed
```

## 2. Exam formats

### TC-CMS-005 Exam format consistency

Run the checks on a format whose area counts do not add up to its total, on formats whose scored count or pass mark exceeds the total, and on a release with fewer knowledge points in an area than the format needs. Expected: each is rejected, and the test format passes.

```test
id: TC-CMS-005
title: Exam format consistency
verifies: SWR-CMS-005, SYS-012, SYS-113, SWR-CMS-009, SYS-019
level: unit
status: passed
```

### TC-CMS-006 Car B exam format

Compare the car B format with Trafikverket's current information and with the release's check record. Expected: 70 questions, 65 scored, a pass mark of 52, 50 minutes, extended limits of 75 and 90 minutes, and a check record with the date and the address of the source.

```test
id: TC-CMS-006
title: Car B exam format
verifies: SWR-CMS-006, SYS-013, SWR-CMS-007, SYS-113, SWR-CMS-008, SYS-018
level: review
status: passed
```

## 3. Study content

### TC-CMS-007 Lessons, links and video

Validate lessons in every content language with their paragraphs, pictures, scenes and the sources of each paragraph, a release in which the knowledge point of a question belongs to no moment, one in which it belongs to two moments, and a question with a video and an explanation with a video block. Expected: the lessons and the video media validate, and both releases with a wrong link are rejected.

```test
id: TC-CMS-007
title: Lessons, links and video
verifies: SWR-CMS-010, SYS-043, SWR-CMS-011, SYS-044, SWR-CMS-012, SYS-047
level: unit
status: approved
```

### TC-CMS-028 Road sign model and categories

Validate a complete road sign and copies that each lack one field of the model. Validate the test package definition and a copy in which a road sign category lacks its Arabic name. Build a release with a road sign in a category that the package does not define. Expected: the complete sign and the test package definition pass, each copy is rejected with the missing field named, and the release is rejected with the sign named.

```test
id: TC-CMS-028
title: Road sign model and categories
verifies: SWR-CMS-049, SYS-041, SWR-CMS-050, SWR-CMS-051
level: unit
status: passed
```

### TC-CMS-038 Easily confused signs

Validate a road sign that names two other signs, one that names none, one that names itself and one that names the same sign twice. Then build a release of the test package in which a road sign names a sign that the release does not contain. Expected: the first two pass, the next two are rejected with the reason, and the release is rejected with the sign named.

```test
id: TC-CMS-038
title: Easily confused signs
verifies: SWR-CMS-062, SWR-CMS-065
level: unit
status: passed
```

### TC-CMS-039 Description, moment and typical sign of a sign category

Validate a package definition whose road sign categories have a description in every content language and a typical sign, one of them with a moment and one without. Then remove a description, the Somali text of a description, and a typical sign. Last, build a release of the test package in which one category names a moment that the release does not contain and another names a sign of the first category. Expected: the first definition passes, the three others are rejected with the category named, and the release is rejected with the moment and the sign named.

```test
id: TC-CMS-039
title: Description, moment and typical sign of a sign category
verifies: SWR-CMS-063, SWR-CMS-064, SWR-CMS-065, SWR-CMS-066
level: unit
status: passed
```

### TC-CMS-032 Moments and the goals of the course plan

Validate the moments of the test package, each with its test area, its name in every content language, its place in the book, its place in the plan, its knowledge points and the goals that it covers, and the goals of the course plan with their chapters and sections. Then validate a moment without a test area and one without a place in the plan. Expected: the moments and the goals validate, and the two moments that lack a field are rejected.

```test
id: TC-CMS-032
title: Moments and the goals of the course plan
verifies: SWR-CMS-055, SWR-CMS-056, SYS-205
level: unit
status: passed
```

### TC-CMS-033 Coverage of the course plan

Build a release in which every goal of the course plan is covered by a moment, then remove the only moment that covers one goal and build again. Expected: the first release passes, and the second is rejected with the goal that no moment covers.

```test
id: TC-CMS-033
title: Coverage of the course plan
verifies: SWR-CMS-057, SYS-206
level: unit
status: passed
```

### TC-CMS-034 Check questions

Validate moments with two, three, five and six check questions, each with its answer options, its right answer and its explanation in every content language, and build a release. Expected: the moments with three and five questions validate, those with two and six are rejected, and the question bank of the release holds no check question.

```test
id: TC-CMS-034
title: Check questions
verifies: SWR-CMS-058, SWR-CMS-059, SYS-208
level: unit
status: passed
```

### TC-CMS-035 Sources in a lesson

Validate a lesson in which every paragraph references a provision, the course plan or a publication of an authority, and a lesson with one paragraph without a source. Expected: the first lesson validates, and the second is rejected with the paragraph that lacks a source.

```test
id: TC-CMS-035
title: Sources in a lesson
verifies: SWR-CMS-060, SYS-215
level: unit
status: passed
```

### TC-CMS-036 Moments against course books

Compare the moments of car B with the tables of contents of two current course books for car B, and keep the notes in `.research/` (D-151). Expected: every topic that a book gives a chapter or a section of its own is covered by a moment, and no name, text or order of a book is copied.

```test
id: TC-CMS-036
title: Moments against course books
verifies: SYS-206
level: review
status: passed
```

### TC-CMS-037 Short name of a source

Give the content checks a provision with a name of 24 characters and no short name, one with a name of 25 characters and no short name, one with a name of 25 characters and a short name of 24 characters, and one with a short name of 25 characters. Expected: the first and the third pass, and the second and the fourth are rejected with the provision's file and the reason.

```test
id: TC-CMS-037
title: Short name of a source
verifies: SWR-CMS-061
level: unit
status: passed
```

### TC-CMS-040 Situation model

Validate the sample situation of the test package, and copies of it with one fault each: without its knowledge point, without its scene in one sentence, with a road user that comes from a road that the place does not have, with two road users from the same road, without the learner's own car, with two of the same kind, with an order that leaves out a road user, and, in the state verified, with a sentence that lacks Somali. Expected: only the sample passes, and each message names the field and the requirement.

```test
id: TC-CMS-040
title: Situation model
verifies: SWR-CMS-067, SWR-CMS-068
level: unit
status: draft
```

### TC-CMS-041 Order by the rules

Validate the sample situation with each of the other orders of its road users. Expected: the content check rejects each order that the rules do not allow, and names who has to wait for whom.

```test
id: TC-CMS-041
title: Order by the rules
verifies: SWR-CMS-069, SYS-188
level: unit
status: draft
```

### TC-CMS-042 Provisions of the rules

Validate a situation in which the learner turns left on the main road and another one has a stop sign, with and without each of its two provisions. Expected: the check passes only when both are cited, and names the provision that is missing.

```test
id: TC-CMS-042
title: Provisions of the rules
verifies: SWR-CMS-070
level: unit
status: draft
```

### TC-CMS-043 Situation played by the build

Validate a situation in which nobody crosses the way of another, and the nine crossings of the design with every order of their road users. Expected: the check rejects the first, because every order would be right, and passes the nine.

```test
id: TC-CMS-043
title: Situation played by the build
verifies: SWR-CMS-071, SWR-CMS-072, SWR-CMS-075
level: unit
status: draft
```

### TC-CMS-044 Situations in a release

Build a release of the test package with its sample situation, with the situation as a draft, and with a knowledge point that no moment has. Expected: the first release contains the situation with the provision that it cites, the second one does not contain it, and the third is rejected with a message that names the knowledge point.

```test
id: TC-CMS-044
title: Situations in a release
verifies: SWR-CMS-073, SWR-CMS-074
level: integration
status: draft
```

## 4. Languages and translations

### TC-CMS-008 All content languages

Remove the Somali text of the name of one road sign, of the meaning of another road sign and of one theory section in a release. Expected: the release is rejected, and the three items are named.

```test
id: TC-CMS-008
title: All content languages
verifies: SWR-CMS-013, SYS-054, SYS-109
level: unit
status: passed
```

### TC-CMS-009 Translation verification

Change the Swedish original of a verified item and keep its Arabic translation with the old verification record. Expected: the release is rejected until the translation has a passed record against the new version.

```test
id: TC-CMS-009
title: Translation verification
verifies: SWR-CMS-014, SYS-058
level: unit
status: passed
```

### TC-CMS-010 Text alternatives in every language

Remove the Arabic text alternative of an image option and of a question image that is needed to answer. Expected: the release is rejected, and both are named.

```test
id: TC-CMS-010
title: Text alternatives in every language
verifies: SWR-CMS-015, SYS-063
level: unit
status: passed
```

## 5. Read-aloud audio and images

### TC-CMS-011 Somali audio build

Build the audio of the test package against a stub of the voice service, then change one Somali text and build again. Expected: there is an MP3 file, mono at 16 kHz and 32 kbit/s with the voice so-SO-UbaxNeural, for every Somali question, option and explanation, symbols and abbreviations from the list are sent as words, files are named by hash, and the second build generates only the changed text.

```test
id: TC-CMS-011
title: Somali audio build
verifies: SWR-CMS-016, SYS-059, SWR-CMS-017, SWR-CMS-018, SYS-162
level: integration
status: approved
```

### TC-CMS-012 Free allowance for audio

Set the characters used this month just below the free allowance and build texts that would exceed it. Expected: generation stops before the allowance is exceeded, and the remaining texts are listed.

```test
id: TC-CMS-012
title: Free allowance for audio
verifies: SWR-CMS-019, SYS-162
level: unit
status: approved
```

### TC-CMS-013 Audio for every Somali text

Delete one audio file from the test release. Expected: the release is rejected.

```test
id: TC-CMS-013
title: Audio for every Somali text
verifies: SWR-CMS-020, SYS-059, SYS-109
level: unit
status: approved
```

### TC-CMS-014 Somali audio download

Build a release of the test package. Expected: the Somali audio is a separate download, and the manifest lists its size and the hash of every audio file.

```test
id: TC-CMS-014
title: Somali audio download
verifies: SWR-CMS-021, SYS-061
level: integration
status: approved
```

### TC-CMS-015 Images for the app

Build the car B package, then add images until one language exceeds 150 MB without audio. Expected: every image is AVIF or WebP at the sizes the app displays, and the second build fails.

```test
id: TC-CMS-015
title: Images for the app
verifies: SWR-CMS-022, SYS-069
level: integration
status: approved
```

## 6. Content model and states

### TC-CMS-016 Question model

Validate a complete question and copies that each lack one field of the model. Expected: the complete question passes, and each copy is rejected with the missing field named.

```test
id: TC-CMS-016
title: Question model
verifies: SWR-CMS-023, SYS-102, SWR-CMS-024
level: unit
status: passed
```

### TC-CMS-017 States and verification records

Validate items in each state, an item in an unknown state, and a verified item whose Arabic version lacks a passed record for one cited provision. Expected: only draft, verified, approved and withdrawn are accepted, the incomplete item is rejected, and a complete record holds the result, the verifier with the model name for an AI agent, and the time.

```test
id: TC-CMS-017
title: States and verification records
verifies: SWR-CMS-025, SYS-103, SWR-CMS-026, SYS-104, SWR-CMS-029
level: unit
status: passed
```

### TC-CMS-018 Release contents and versions

Build a release from items in every state and approve it, then change one item and build the next release. Expected: only approved item versions are in the first release and are recorded as published from its approval, the changed item gets a new version number, and both versions remain in the release archive.

```test
id: TC-CMS-018
title: Release contents and versions
verifies: SWR-CMS-027, SWR-CMS-028, SWR-CMS-033, SYS-108
level: integration
status: passed
```

### TC-CMS-019 Release approval in the pilot

Inspect the branch protection of main and the release workflow. Expected: releases are built only from main, only the approver can merge to main, and the content checks are required on every pull request.

```test
id: TC-CMS-019
title: Release approval in the pilot
verifies: SWR-CMS-030, SYS-105, SWR-CMS-035, SYS-109
level: review
status: approved
```

### TC-CMS-020 Review sample

Draw samples for releases with 10, 150 and 1,000 new or changed items, twice with the same seed. Expected: samples of 10, 20 and 100 items, and the same seed gives the same sample.

```test
id: TC-CMS-020
title: Review sample
verifies: SWR-CMS-031, SYS-106
level: unit
status: passed
```

### TC-CMS-021 Content origin

Validate items without an origin, with "original", with a named free source, and without the flag for AI participation. Expected: the items without an origin or without the flag are rejected.

```test
id: TC-CMS-021
title: Content origin
verifies: SWR-CMS-032, SYS-107
level: unit
status: passed
```

## 7. Packages

### TC-CMS-022 Package definition

Validate the test package definition and copies that each lack one field. Expected: the country, licence category, content languages, test areas and exam format are required.

```test
id: TC-CMS-022
title: Package definition
verifies: SWR-CMS-036, SYS-114
level: unit
status: passed
```

### TC-CMS-023 Pilot package

List the packages in the pilot's content folder and release. Expected: only car B for Sweden.

```test
id: TC-CMS-023
title: Pilot package
verifies: SWR-CMS-037, SYS-155
level: review
status: approved
```

### TC-CMS-029 Pilot question bank

Count the questions per test area in the car B content release that the pilot starts with. Expected: at least 300 questions in all, and at least 60 in each of the five test areas.

```test
id: TC-CMS-029
title: Pilot question bank
verifies: SWR-CMS-052, SYS-170
level: review
status: approved
```

### TC-CMS-024 Free tier selection

Mark 50 questions and one fixed exam simulation of the test package as free. Expected: the release lists exactly these as the free tier.

```test
id: TC-CMS-024
title: Free tier selection
verifies: SWR-CMS-038
level: unit
status: passed
```

### TC-CMS-030 Free exam format

Give the free exam of the test package a format of its own, then try a format whose area counts do not add up, and a free exam whose questions do not match its format. Expected: the release carries the format of the free exam beside the full one, and the checks reject the two faulty ones.

```test
id: TC-CMS-030
title: Free exam format
verifies: SWR-CMS-053, SYS-095
level: unit
status: passed
```

### TC-CMS-031 Car B free tier

Read the free tier of the car B release. Expected: five practice questions and ten other questions, two from each test area, all approved; a free exam format of ten questions, a pass mark of eight, seven minutes and extended limits of 11 and 13 minutes; and the PO's approval of the chosen questions.

```test
id: TC-CMS-031
title: Car B free tier
verifies: SWR-CMS-054, SYS-176
level: review
status: approved
```

## 8. Content tool and releases from the launch

### TC-CMS-025 Content tool roles and import

Import the pilot content into the content tool, then sign in as an editor and as an approver. Expected: every item keeps its versions, states and verification records, and only the approver can approve a release.

```test
id: TC-CMS-025
title: Content tool roles and import
verifies: SWR-CMS-040, SYS-111, SWR-CMS-041, SWR-CMS-042
level: system
status: approved
```

### TC-CMS-026 Agent access

Create a draft and a verification record through the REST API with an agent's key, then revoke the key. Expected: both are created with the agent named, and the revoked key is refused.

```test
id: TC-CMS-026
title: Agent access
verifies: SWR-CMS-043
level: integration
status: approved
```

### TC-CMS-027 Release signing and storage

Approve a release in the content tool. Expected: it is signed with Ed25519 with a key that is neither in the repository nor in the database, and it is uploaded to Object Storage in the Paris region.

```test
id: TC-CMS-027
title: Release signing and storage
verifies: SWR-CMS-044, SWR-CMS-045
level: integration
status: approved
```

## Change log

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-12-07 | First version, approved by the PO's merge. |
| 1.1 | 2026-12-08 | TC-CMS-001, -002, -003, -008, -009, -010, -016, -017, -021 and -022 passed in WP-002. They are Vitest tests in packages/content-schema and packages/test-package that carry their IDs. |
| 1.2 | 2026-12-09 | TC-CMS-004, TC-CMS-005, TC-CMS-018 and TC-CMS-020 passed: the automated tests in `tools/content/content.test.ts` build releases of the test package into a temporary archive, reject broken formats, too few knowledge points, missing provisions and changes without a new version number, and draw review samples of 10, 150 and 1,000 items (WP-003). |
| 1.3 | 2026-12-10 | WP-014: TC-CMS-028 for the road sign model and the sign categories. TC-CMS-008 also removes the Somali meaning of a road sign, and returns to approved until it passes again. |
| 1.4 | 2026-12-10 | Change request for D-109: TC-CMS-029 counts the questions of the car B release that the pilot starts with (SWR-CMS-052, SYS-170). |
| 1.5 | 2026-12-11 | TC-CMS-008 and TC-CMS-028 passed: Vitest tests in packages/content-schema and tools/content that carry their IDs check the road sign model, the road sign categories and the languages of the sign meaning (WP-014). |
| 1.6 | 2026-12-13 | TC-CMS-006 passed. The review on 2026-12-13 compared the car B format with Trafikverket's pages on the knowledge test for B (last updated 25 November 2026) and on adapted tests (last updated 15 May 2026). The test has 70 questions ("Provet innehåller 70 frågor med svarsalternativ"), 5 of them are test questions that do not count, so 65 are scored, 52 points pass ("Får du 52 poäng eller mer är provet godkänt"), and the time is 50 minutes ("Provtiden är 50 minuter"). The extended time for B is 75 minutes for the written test, and the oral tests take 90 minutes. Both pages are in the record of the check in `content/se-b/package.yaml`. `pnpm content:release` requires that record with the first release and with every change of the format, and `tools/content/content.test.ts` tests it (SWR-CMS-007). The format does not list the tests with an interpreter, which take 100 minutes for the written test of B and 120 minutes for the oral tests. |
| 1.7 | 2026-12-16 | Change request for D-134: TC-CMS-030 checks the free exam's own format, and TC-CMS-031 reviews the free tier of car B. |
| 1.8 | 2026-12-16 | TC-CMS-024 and TC-CMS-030 passed: Vitest tests in tools/content that carry their IDs build releases of the test package with its free tier, with 50 free practice questions, and with faulty free exam formats and exams (WP-085). |
| 1.9 | 2026-12-20 | Change request for the plan (D-151, D-152, D-155): TC-CMS-032 to TC-CMS-035 check the moments and the goals of the course plan, the coverage of the course plan, the check questions and the sources of a lesson, and TC-CMS-036 reviews the moments against two course books. TC-CMS-007 checks the lessons and the link from a question through the moment of its knowledge point. The introduction counts every test case. |
| 1.10 | 2026-12-21 | TC-CMS-032, TC-CMS-033 and TC-CMS-036 passed (WP-124). TC-CMS-032 no longer names the estimated minutes of a moment, which SWR-CMS-055 does not store. Vitest tests in packages/content-schema, packages/test-package and tools/content that carry their IDs check the moments and the course plan of the test package, and build a release without the only moment that covers a goal. The review on 2026-12-21 compared the 60 moments of car B with the tables of contents of two current course books for car B. It found no moment for the car owner's duties or for vehicle types and sizes, which both books give chapters, so WP-124 added the two moments and the knowledge point of cycle streets. After that, every topic that a book gives a chapter or a section of its own within the five test areas is covered by a moment. The introduction of one book, on the licence process and the two tests, lies outside the five test areas (D-151), and the court cases in the other book are examples across the rules, not a topic. The notes are in `.research/`, and no name, text or order of a book is copied. TC-CMS-007 checks the link from a question to its moment (SWR-CMS-011) in a Vitest test that carries its ID, and stays approved until the lessons and the video are built. |
| 1.11 | 2026-12-21 | TC-CMS-034 and TC-CMS-035 passed (WP-129): Vitest tests in packages/content-schema, packages/test-package and tools/content that carry their IDs validate lessons with two, three, five and six check questions, a paragraph without a source and a source that the lesson does not list, and build a release of the test package with a lesson for each moment and no check question in its question bank. TC-CMS-007 has tests for the lessons, and stays approved until the explanation with a video block is tested. |
| 1.12 | 2026-12-21 | D-160: TC-CMS-037 checks the short name of a source. |
| 1.13 | 2026-12-21 | TC-CMS-037 passes in the Vitest tests of packages/content-schema (WP-132). |
| 1.14 | 2026-12-23 | WP-154, D-189: TC-CMS-038 checks the signs that a learner easily takes a sign for, and TC-CMS-039 the description, the moment and the typical sign of a road sign category. Both pass in the Vitest tests of packages/content-schema, packages/test-package and tools/content. |
| 1.15 | 2026-12-26 | WP-102: TC-CMS-040 to TC-CMS-044 check a traffic situation, its order by the rules, its provisions, its playback and its place in a release. |
