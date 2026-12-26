---
id: SRS-001.CMS
title: Software Requirements - Content System (CMS)
type: specification
part of: SRS-001
status: approved
version: 1.18
date: 2026-12-26
owner: Claude (senior systems engineer)
approver: Product Owner
---

# Software Requirements: Content System (CMS)

The content system holds the content schema, the content pipeline with its checks, and the build of signed content releases (ADR-001). In the pilot, content is kept as YAML files in `content/` and reviewed through pull requests. From the launch, editors and approvers work in Payload CMS (ADR-008). Where a requirement says "the content checks", the checks run in CI on every pull request in the pilot and in the release build from the launch. Where it says "the content schema", it means the schema in `packages/content-schema`.

Definitions are in the [SyRS](../03-system/syrs.md), section 5, and the conventions in [srs.md](srs.md).

This file has 75 software requirements: 62 for the pilot, 11 for the launch and 2 for later.

## 1. Questions, explanations and sources

### SWR-CMS-001 Answer options

The content checks shall reject a question with fewer than two or more than five answer options, or without exactly one correct option.

```req
id: SWR-CMS-001
title: Answer options
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-002, SYS-109
verification: test
rationale: The app relies on the multiple-choice format of the theory test.
```

### SWR-CMS-002 Explanation for every option

The content checks shall reject a content release in which a published question lacks an explanation for any of its answer options in any content language.

```req
id: SWR-CMS-002
title: Explanation for every option
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-008, SYS-109
verification: test
rationale: The app shows the explanation of whatever option the learner chooses (SYS-007).
```

### SWR-CMS-003 Source reference

The content checks shall reject a published question without a source reference, or with a source reference that lacks the name, the number or the section of the provision.

```req
id: SWR-CMS-003
title: Source reference
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-009, SYS-109
sources: D-037
verification: test
rationale: The reference makes each question verifiable, for example "Trafikförordningen (1998:1276) 3 kap. 18 §".
```

### SWR-CMS-004 Provision wording in the release

Each content release shall contain the wording of every provision that a published question of the package cites.

```req
id: SWR-CMS-004
title: Provision wording in the release
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-011
verification: test
rationale: The app shows the wording offline (SYS-011).
```

## 2. Exam formats

### SWR-CMS-005 Exam format consistency

The content checks shall reject an exam format whose numbers of questions per test area do not add up to its total number of questions, or whose number of scored questions or pass mark is larger than that total.

```req
id: SWR-CMS-005
title: Exam format consistency
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-012, SYS-113
sources: A-004
verification: test
rationale: The app assembles exams from the format and must be able to trust it.
```

### SWR-CMS-006 Car B exam format

The car B package for Sweden shall define the exam format as 70 questions, of which 65 are scored, a pass mark of 52 correct scored answers and a time limit of 50 minutes.

```req
id: SWR-CMS-006
title: Car B exam format
type: constraint
status: verified
priority: must
phase: pilot
parents: SYS-013
sources: A-004
verification: inspection
rationale: This is Trafikverket's current format for the B theory test.
```

### SWR-CMS-007 Format checked against the authority

A content release that changes an exam format shall be approved only together with a record of the check against the authority's current format, with the date and the address of the source.

```req
id: SWR-CMS-007
title: Format checked against the authority
type: constraint
status: verified
priority: must
phase: pilot
parents: SYS-013, SYS-113
sources: A-004
verification: inspection
rationale: Authorities change test formats, and the change must be traceable.
```

### SWR-CMS-008 Extended time limits for car B

The exam format of the car B package shall list the extended time limits of 75 and 90 minutes.

```req
id: SWR-CMS-008
title: Extended time limits for car B
type: constraint
status: verified
priority: should
phase: pilot
parents: SYS-018
verification: inspection
rationale: Trafikverket offers adapted tests with extended time. The values are content data and can change with the package.
```

### SWR-CMS-009 Enough knowledge points per test area

The content checks shall reject a content release in which a test area has fewer distinct knowledge points among its published questions than the exam format's number of questions for that area.

```req
id: SWR-CMS-009
title: Enough knowledge points per test area
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-019, SYS-012
verification: test
rationale: Otherwise the app cannot assemble an exam with one question per knowledge point.
```

## 3. Study content

### SWR-CMS-010 Lessons

The content schema shall store each moment's lesson with its title, its text in paragraphs, its pictures and animated scenes, and the source references of each paragraph, in every content language.

```req
id: SWR-CMS-010
title: Lessons
type: functional
status: implemented
priority: must
phase: pilot
parents: SYS-043, SYS-215
sources: D-011, D-146, D-152
verification: test
rationale: The book has one lesson for each moment, in Teoriproffs' own words, and each paragraph shows where its facts come from (D-152).
```

### SWR-CMS-011 Link from a question to theory

The content checks shall reject a content release in which the knowledge point of a question belongs to no moment or to more than one moment.

```req
id: SWR-CMS-011
title: Link from a question to theory
type: functional
status: implemented
priority: should
phase: pilot
parents: SYS-044, SYS-205
sources: D-151
verification: test
rationale: A question's link to the theory goes through the moment of its knowledge point, so it always opens exactly one lesson.
```

### SWR-CMS-012 Video in the content model

The content schema shall allow a video as the media of a question and as a block of an explanation.

```req
id: SWR-CMS-012
title: Video in the content model
type: functional
status: approved
priority: could
phase: later
parents: SYS-047
sources: D-011
verification: test
rationale: Video is deferred (D-011), but the content model shall not block it.
```

### SWR-CMS-049 Road sign model

The content schema shall define a road sign with its package, code, sign category, image, name, meaning, source references, language versions, version and state.

```req
id: SWR-CMS-049
title: Road sign model
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-041
sources: D-011
verification: test
rationale: The road sign library shows each sign with its image, name and meaning, grouped by category (SWR-APP-043), and road sign practice asks for the name or the sign (SWR-APP-044, SWR-APP-045).
```

### SWR-CMS-050 Road sign categories

The content schema shall define the road sign categories of a package in the order in which the app shows them, each with an ID and a name in every content language of the package.

```req
id: SWR-CMS-050
title: Road sign categories
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-041
sources: D-010
verification: test
rationale: Countries group their road signs differently, so each package defines its categories as data, as it does its test areas (D-010).
```

### SWR-CMS-051 Known sign category

The content checks shall reject a content release with a road sign whose sign category is not one of the road sign categories of its package.

```req
id: SWR-CMS-051
title: Known sign category
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-041
sources: D-010
verification: test
rationale: A sign in an unknown category would be missing from the library.
```

### SWR-CMS-062 Easily confused signs

The content schema shall store with each road sign the road signs that a learner easily takes it for.

```req
id: SWR-CMS-062
title: Easily confused signs
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-041, SYS-042
sources: D-189
verification: test
rationale: Practice sets a sign against the signs that a learner easily takes it for, and the page of a sign shows them beside it (D-189).
```

### SWR-CMS-063 Description of a sign category

The content schema shall store with each road sign category a description of its signs in every content language of the package.

```req
id: SWR-CMS-063
title: Description of a sign category
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-041
sources: D-189
verification: test
rationale: The page of a category says how to know its signs, such as by their shape and colours (D-189).
```

### SWR-CMS-064 Moment of a sign category

The content schema shall store with each road sign category the moment that teaches its signs, when the package has one.

```req
id: SWR-CMS-064
title: Moment of a sign category
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-041, SYS-042
sources: D-189
verification: test
rationale: The page of a category opens the lesson on its signs, and a lesson on signs ends with practice of the same signs (D-189).
```

### SWR-CMS-065 Known signs and moments

The content checks shall reject a content release in which a road sign or a road sign category names a road sign or a moment that the release does not contain.

```req
id: SWR-CMS-065
title: Known signs and moments
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-041, SYS-042
sources: D-189
verification: test
rationale: A sign that is missing could not be set against the one that names it or stand for its category, and a missing moment would open no lesson.
```

### SWR-CMS-066 Typical sign of a category

The content schema shall store with each road sign category the road sign of the category that stands for it.

```req
id: SWR-CMS-066
title: Typical sign of a category
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-041
sources: D-189
verification: test
rationale: The list of the categories shows each with a sign that has its shape and colours, so that the learner knows the category on the road (D-189).
```

### SWR-CMS-055 Moment model

The content schema shall store each moment with its package, its test area, its name in every content language, its place in the book, its place in the plan and its knowledge points.

```req
id: SWR-CMS-055
title: Moment model
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-205, SYS-207
sources: D-151, D-155
verification: test
rationale: The book and the plan order the same moments in two ways: the book by test area and the law, the plan from what a beginner needs first (D-154, D-155).
```

### SWR-CMS-056 Course plan goals

The content schema shall store the goals of each package's course plan with the chapter and the section that each goal comes from, and the goals that each moment covers.

```req
id: SWR-CMS-056
title: Course plan goals
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-206
sources: D-151
verification: test
rationale: For car B, the goals are those of TSFS 2011:20, chapters 2 to 5, under "Teori och färdighet" and "Självvärdering". Each moment names the goals that it covers, so its sources can be checked (D-151).
```

### SWR-CMS-057 Course plan coverage

The content checks shall reject a content release in which a goal of the package's course plan is covered by no moment.

```req
id: SWR-CMS-057
title: Course plan coverage
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-206
sources: D-151
verification: test
rationale: No goal of the course plan is left without a moment (D-151).
```

### SWR-CMS-058 Check questions

The content schema shall store each moment's check questions apart from the question bank, each with its answer options, its right answer and its explanation, in every content language.

```req
id: SWR-CMS-058
title: Check questions
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-208
sources: D-152
verification: test
rationale: The check questions are about a lesson, so they stay out of the practice, the exams and the statistics of the question bank (D-152).
```

### SWR-CMS-059 Size of a check

The content checks shall reject a moment with fewer than three or more than five check questions.

```req
id: SWR-CMS-059
title: Size of a check
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-208
sources: D-152
verification: test
rationale: Three to five questions are enough to show that the learner has understood the lesson, and few enough to take a minute or two (D-152).
```

### SWR-CMS-060 Sources in a lesson

The content checks shall reject a lesson with a paragraph that references no source.

```req
id: SWR-CMS-060
title: Sources in a lesson
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-215
sources: D-037, D-152
verification: test
rationale: Every fact of a lesson can be checked (SYS-215).
```

### SWR-CMS-061 Short name of a source

The content checks shall reject a provision whose name is longer than 24 characters and that has no short name, and a provision whose short name is longer than 24 characters.

```req
id: SWR-CMS-061
title: Short name of a source
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-109, SYS-215
sources: D-160
verification: test
rationale: A lesson names each source in one short line under its paragraph (SWR-APP-186), so a long name, such as the name of UN/ECE Regulation No 121, needs a short one, such as "Unece 121" (D-160).
```

### SWR-CMS-067 Situation model

The content schema shall store each traffic situation with its package, its knowledge point, its kind, its scene in one sentence in every content language, its place, its light, its weather, and its road users with the road that each one comes from and the road that it leaves by.

```req
id: SWR-CMS-067
title: Situation model
type: functional
status: draft
priority: must
phase: pilot
parents: SYS-180, SYS-244
sources: D-144, D-209, ADR-013
verification: test
rationale: One description is what the content build checks, the phone draws and a screen reader reads, so all three say the same (ADR-013).
```

### SWR-CMS-068 Right order of a situation

The content schema shall store with each right-of-way situation the order in which its road users may drive.

```req
id: SWR-CMS-068
title: Right order of a situation
type: functional
status: draft
priority: must
phase: pilot
parents: SYS-181
sources: D-144
verification: test
rationale: The writer of a situation says the order, and the rules are asked for it too, so that two sources have to agree.
```

### SWR-CMS-069 Order by the rules

The content build shall reject a right-of-way situation whose order the right-of-way rules of the simulator do not allow for its road users and signs.

```req
id: SWR-CMS-069
title: Order by the rules
type: functional
status: draft
priority: must
phase: pilot
parents: SYS-188
sources: D-144, D-209
verification: test
rationale: No situation may teach a wrong order.
```

### SWR-CMS-070 Provisions of the rules

The content build shall reject a right-of-way situation that does not cite the provision of each rule by which one of its road users yields to another.

```req
id: SWR-CMS-070
title: Provisions of the rules
type: functional
status: draft
priority: must
phase: pilot
parents: SYS-186
sources: D-144
verification: test
rationale: The explanation names the provision, so the release has to carry its wording (SWR-CMS-004).
```

### SWR-CMS-071 Right orders without a touch

The content build shall reject a right-of-way situation in which two road users touch when they drive in an order that the rules allow.

```req
id: SWR-CMS-071
title: Right orders without a touch
type: functional
status: draft
priority: must
phase: pilot
parents: SYS-185, SYS-188
sources: D-209
verification: test
rationale: The build plays each situation before a learner does, with the code that the phone runs.
```

### SWR-CMS-072 Wrong orders that show why

The content build shall reject a right-of-way situation with a wrong order in which no two road users come near enough to each other to show why it is wrong.

```req
id: SWR-CMS-072
title: Wrong orders that show why
type: functional
status: draft
priority: must
phase: pilot
parents: SYS-184, SYS-186
sources: D-209
verification: test
rationale: The learner who chose that order would see nothing happen.
```

### SWR-CMS-073 Situations in a release

Each content release shall contain the approved traffic situations of its package.

```req
id: SWR-CMS-073
title: Situations in a release
type: functional
status: draft
priority: must
phase: pilot
parents: SYS-180
sources: D-144, ADR-001
verification: test
rationale: The situations reach the phone with the questions and the lessons, and work without a connection.
```

### SWR-CMS-074 Moment of a situation

The content build shall reject a traffic situation whose knowledge point belongs to no moment of the release.

```req
id: SWR-CMS-074
title: Moment of a situation
type: functional
status: draft
priority: must
phase: pilot
parents: SYS-190
sources: D-144, D-151
verification: test
rationale: The result of a situation counts in the mastery of its moment, and an explanation leads to its lesson.
```

### SWR-CMS-075 Someone who yields

The content build shall reject a right-of-way situation in which the right-of-way rules of the simulator make nobody yield to anybody.

```req
id: SWR-CMS-075
title: Someone who yields
type: functional
status: draft
priority: must
phase: pilot
parents: SYS-181
sources: D-144
verification: test
rationale: Every order would be right, so there would be nothing to learn from the answer.
```

## 4. Languages and translations

### SWR-CMS-013 All content languages

The content checks shall reject a content release in which a published question, answer option, explanation, road sign name, road sign meaning or theory section lacks a text in Swedish, English, Arabic or Somali.

```req
id: SWR-CMS-013
title: All content languages
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-054, SYS-109
sources: D-007
verification: test
rationale: Every learner must get the whole package in their language.
```

### SWR-CMS-014 Translation verification

The content checks shall reject a content release in which a translated language version of a published item has no passed verification record against the Swedish original of the same item version.

```req
id: SWR-CMS-014
title: Translation verification
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-058
sources: D-037
verification: test
rationale: A translation can change the meaning of a traffic rule, and AI translation is used in the pilot.
```

### SWR-CMS-015 Text alternatives in every language

The content checks shall reject an image answer option, or a question image marked as needed to answer, that lacks a text alternative in any content language.

```req
id: SWR-CMS-015
title: Text alternatives in every language
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-063
verification: test
rationale: The app reads the text alternative to screen reader users (SYS-063).
```

## 5. Read-aloud audio

### SWR-CMS-016 Somali audio generation

The content build shall generate an MP3 file, mono at 16 kHz and 32 kbit/s, with the voice so-SO-UbaxNeural for the Somali text of every published question, answer option and explanation.

```req
id: SWR-CMS-016
title: Somali audio generation
type: functional
status: approved
priority: must
phase: pilot
parents: SYS-059
sources: ADR-006
verification: test
rationale: Many devices have no Somali voice, so Somali is read from generated audio (ADR-006).
```

### SWR-CMS-017 Speech text

Before synthesis, the content build shall replace symbols and abbreviations in the Somali text with words, using a list kept in the repository.

```req
id: SWR-CMS-017
title: Speech text
type: functional
status: approved
priority: should
phase: pilot
parents: SYS-059
sources: ADR-006
verification: test
rationale: The Somali voices do not support pronunciation lexicons, so the text itself must be speakable.
```

### SWR-CMS-018 Audio only for new texts

The content build shall name each audio file by a hash of its speech text and voice, and shall generate audio only for speech texts that have no file yet.

```req
id: SWR-CMS-018
title: Audio only for new texts
type: functional
status: approved
priority: must
phase: pilot
parents: SYS-059, SYS-162
sources: ADR-006
verification: test
rationale: Regenerating unchanged texts would waste the free allowance.
```

### SWR-CMS-019 Free allowance for audio

The content build shall stop generating audio before the characters generated in the current month would exceed the free allowance of the voice service, and shall list the texts that remain.

```req
id: SWR-CMS-019
title: Free allowance for audio
type: constraint
status: approved
priority: must
phase: pilot
parents: SYS-162
sources: ADR-006, D-039
verification: test
rationale: The pilot runs at zero cost, and paid use needs the PO's approval (D-039).
```

### SWR-CMS-020 Audio for every Somali text

The content checks shall reject a content release in which a published Somali text lacks its audio file.

```req
id: SWR-CMS-020
title: Audio for every Somali text
type: functional
status: approved
priority: must
phase: pilot
parents: SYS-059, SYS-109
sources: ADR-006
verification: test
rationale: Read-aloud must work for every Somali text that learners see.
```

### SWR-CMS-021 Somali audio download

The content build shall package the Somali audio of each package as a separate download, and shall list its size and the hash of every audio file in the release manifest.

```req
id: SWR-CMS-021
title: Somali audio download
type: functional
status: approved
priority: must
phase: launch
parents: SYS-061
sources: ADR-006
verification: test
rationale: The app shows the size before the download and verifies every file (ADR-001, principle 2).
```

## 6. Package size

### SWR-CMS-022 Images for the app

The content build shall convert every image to AVIF or WebP at the sizes the app displays, and shall fail when the car B package in one content language exceeds 150 MB without audio.

```req
id: SWR-CMS-022
title: Images for the app
type: quality
status: approved
priority: should
phase: launch
parents: SYS-069
verification: test
rationale: Many learners have phones with little free storage.
```

## 7. Content model and states

### SWR-CMS-023 Question model

The content schema shall define a question with its package, test area, knowledge point, text, media, answer options, correct option, explanation per option, source references, language versions, version and state.

```req
id: SWR-CMS-023
title: Question model
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-102
sources: D-011, D-037
verification: test
rationale: Every part of a question is needed for practice, exams, explanations and verification.
```

### SWR-CMS-024 Schema validation

The content checks shall reject a content file that does not validate against the content schema.

```req
id: SWR-CMS-024
title: Schema validation
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-102, SYS-109
verification: test
rationale: Invalid content must never reach a release.
```

### SWR-CMS-025 Content states

The content schema shall give every content item one of the states draft, verified, approved and withdrawn.

```req
id: SWR-CMS-025
title: Content states
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-103
sources: D-037
verification: test
rationale: The state shows how far an item has come in the verification flow (D-037).
```

### SWR-CMS-026 Verification before approval

The content checks shall reject an item in the state verified or approved that lacks a passed verification record for any of its language versions or cited provisions.

```req
id: SWR-CMS-026
title: Verification before approval
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-103, SYS-104
sources: D-037
verification: test
rationale: No item can skip verification (D-037).
```

### SWR-CMS-027 Approved items only

The content build shall put only item versions in the state approved into a release.

```req
id: SWR-CMS-027
title: Approved items only
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-103
verification: test
rationale: Only verified and approved content reaches learners (SYS-103).
```

### SWR-CMS-028 Published state

The content system shall record an item version as published from the time that an approved content release first contains it.

```req
id: SWR-CMS-028
title: Published state
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-103, SYS-105
sources: D-037
verification: test
rationale: Learners get an item only through an approved release, so publication is a fact of the release.
```

### SWR-CMS-029 Verification record

The content schema shall store, for each item version, language version and cited provision, a verification record with the result, the verifier and the time, where the verifier is a named person or an AI agent with its model name.

```req
id: SWR-CMS-029
title: Verification record
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-104
sources: D-037
verification: test
rationale: Each verification must be traceable to who or what verified it (D-037).
```

### SWR-CMS-030 Release approval in the pilot

In the pilot, the content build shall build releases only from the main branch, to which only the approver can merge.

```req
id: SWR-CMS-030
title: Release approval in the pilot
type: constraint
status: approved
priority: must
phase: pilot
parents: SYS-105
sources: D-037
verification: inspection
rationale: The approver's merge of the release pull request is the approval (ADR-001, section 3).
```

### SWR-CMS-031 Review sample

For each content release, the content build shall draw a random sample of 10% of the new or changed items, at least 20 items or all items if fewer, and list the sample with its random seed for the approver.

```req
id: SWR-CMS-031
title: Review sample
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-106
sources: D-037
verification: test
rationale: The approver reviews a sample instead of every item (D-037), and the seed makes the sample reproducible.
```

### SWR-CMS-032 Content origin

The content checks shall reject an item that does not state whether it is original work or comes from a named free source, and whether AI took part in writing it.

```req
id: SWR-CMS-032
title: Content origin
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-107
sources: D-012, A-002
verification: test
rationale: We must be able to show that no content is copied (D-012).
```

### SWR-CMS-033 Version numbers

The content build shall give each changed item a new version number and keep every published version in the release archive.

```req
id: SWR-CMS-033
title: Version numbers
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-108
verification: test
rationale: Answers and error reports point to the exact version that the learner saw.
```

### SWR-CMS-034 Withdraw a question

The content build shall leave items in the state withdrawn out of the next release.

```req
id: SWR-CMS-034
title: Withdraw a question
type: functional
status: approved
priority: must
phase: pilot
parents: SYS-110
verification: test
rationale: A wrong question can be taken out at once.
```

### SWR-CMS-035 Checks on every pull request

In the pilot, CI shall run the content checks on every pull request and block the merge when a check fails.

```req
id: SWR-CMS-035
title: Checks on every pull request
type: constraint
status: approved
priority: must
phase: pilot
parents: SYS-109
verification: inspection
rationale: Errors are caught before a release is built.
```

## 8. Packages

### SWR-CMS-036 Package definition

The content schema shall define a package by its country, licence category, content languages, test areas and exam format.

```req
id: SWR-CMS-036
title: Package definition
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-114
sources: D-010
verification: test
rationale: New packages are data, not code (D-010). Prices are kept in the API's price table.
```

### SWR-CMS-037 Pilot package

In the pilot, the content shall contain only the car B package for Sweden.

```req
id: SWR-CMS-037
title: Pilot package
type: constraint
status: approved
priority: must
phase: pilot
parents: SYS-155
sources: D-036
verification: inspection
rationale: The pilot is limited to car B (D-036).
```

### SWR-CMS-052 Pilot question bank

The car B content release that the pilot starts with shall contain at least 300 questions, with at least 60 in each test area.

```req
id: SWR-CMS-052
title: Pilot question bank
type: constraint
status: approved
priority: must
phase: pilot
parents: SYS-170
sources: D-109
verification: inspection
rationale: The PO set the size of the bank for the pilot (D-109). Every question in a release is approved and in all four content languages (SWR-CMS-013, SWR-CMS-026).
```

### SWR-CMS-038 Free tier selection

The content schema shall mark the questions and the fixed exam simulation of a package that belong to its free tier.

```req
id: SWR-CMS-038
title: Free tier selection
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-095
sources: D-017, D-134
verification: test
rationale: The business owner chooses the free tier as content (D-017).
```

### SWR-CMS-053 Free exam format

The content schema shall give the free exam simulation of a package an exam format of its own.

```req
id: SWR-CMS-053
title: Free exam format
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-095
sources: D-134
verification: test
rationale: The free exam is shorter than the full one (D-134), and the app takes the format of every exam from the release (SWR-APP-117). The checks of SWR-CMS-005 cover this format too.
```

### SWR-CMS-054 Car B free tier

The car B package for Sweden shall mark five practice questions and ten other questions, two from each test area, as its free tier, and shall give the free exam simulation of the ten a pass mark of eight correct answers, a time limit of seven minutes and extended time limits of 11 and 13 minutes.

```req
id: SWR-CMS-054
title: Car B free tier
type: constraint
status: implemented
priority: must
phase: pilot
parents: SYS-176
sources: D-134
verification: inspection
rationale: These are the values of SYS-176. The PO approves which questions are free.
```

### SWR-CMS-039 New package release

The content build shall build a release for a new package without changes to the code of the app or the API.

```req
id: SWR-CMS-039
title: New package release
type: functional
status: approved
priority: must
phase: later
parents: SYS-115
sources: D-010
verification: test
rationale: New countries and categories are added as content (D-006, D-010).
```

## 9. Content tool and releases from the launch

### SWR-CMS-040 Web content tool

From the launch, content editors and approvers shall work in Payload CMS 3 in `apps/cms/` through a web browser.

```req
id: SWR-CMS-040
title: Web content tool
type: constraint
status: approved
priority: must
phase: launch
parents: SYS-111
sources: ADR-008, D-013
verification: inspection
rationale: Editors need a web tool when the content grows (D-013, ADR-008).
```

### SWR-CMS-041 Roles in the content tool

The content tool shall give each staff user the role editor or approver, and let only approvers approve a release.

```req
id: SWR-CMS-041
title: Roles in the content tool
type: functional
status: approved
priority: must
phase: launch
parents: SYS-111, SYS-105
sources: ADR-008
verification: test
rationale: Approval stays with the people who have that right (D-037).
```

### SWR-CMS-042 Pilot content import

Before the launch, the content system shall import the pilot's content files into the content tool with their versions, states and verification records.

```req
id: SWR-CMS-042
title: Pilot content import
type: functional
status: approved
priority: must
phase: launch
parents: SYS-111, SYS-108
sources: ADR-008
verification: test
rationale: The history of the pilot content must not be lost.
```

### SWR-CMS-043 Agent access

The content tool shall let AI agents create drafts and verification records through its REST API, with one API key per agent.

```req
id: SWR-CMS-043
title: Agent access
type: functional
status: approved
priority: should
phase: launch
parents: SYS-104, SYS-111
sources: ADR-008
verification: test
rationale: AI agents write and verify content at scale, and each key can be revoked (ADR-008).
```

### SWR-CMS-044 Release signing

The content build shall sign every approved release with Ed25519, with a private key kept outside the repository and outside the content tool's database.

```req
id: SWR-CMS-044
title: Release signing
type: functional
status: approved
priority: must
phase: launch
parents: SYS-105, SYS-112
sources: ADR-008
verification: test
rationale: The app installs only signed releases.
```

### SWR-CMS-045 Release storage

The content build shall upload each signed release to Object Storage in Scaleway's Paris region.

```req
id: SWR-CMS-045
title: Release storage
type: functional
status: approved
priority: must
phase: launch
parents: SYS-112
sources: ADR-008
verification: test
rationale: The API gives devices access to the releases from there.
```

### SWR-CMS-046 Content tool in the EU

The content tool and its database shall run in Scaleway's Paris region.

```req
id: SWR-CMS-046
title: Content tool in the EU
type: constraint
status: approved
priority: must
phase: launch
parents: SYS-138
sources: ADR-008
verification: inspection
rationale: The content tool holds staff accounts, which are personal data (SYS-138).
```

### SWR-CMS-047 Content tool over HTTPS

The content tool shall be served only over HTTPS with TLS 1.2 or later.

```req
id: SWR-CMS-047
title: Content tool over HTTPS
type: constraint
status: approved
priority: must
phase: launch
parents: SYS-148
verification: test
rationale: Staff sign in and work with unpublished content through it.
```

### SWR-CMS-048 Content tool security review

Before the public launch and before each major release, the content tool shall pass a review against OWASP ASVS level 2, with the findings and their resolution recorded in the repository.

```req
id: SWR-CMS-048
title: Content tool security review
type: constraint
status: approved
priority: must
phase: launch
parents: SYS-151
sources: ADR-008
verification: inspection
rationale: A compromised content tool could publish wrong rules to every learner.
```

## Change log

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-12-07 | First version, approved by the PO's merge. |
| 1.1 | 2026-12-07 | Added SWR-CMS-023 to SWR-CMS-048 for SYS-070 to SYS-168, approved by the PO's merge. |
| 1.2 | 2026-12-08 | SWR-CMS-001, -002, -003, -013, -014, -015, -023, -024, -025, -026, -029, -032 and -036 are verified: WP-002 added the content schema and the checks on single items, and their test cases pass. |
| 1.3 | 2026-12-09 | SWR-CMS-004, SWR-CMS-005, SWR-CMS-009, SWR-CMS-027, SWR-CMS-028, SWR-CMS-031 and SWR-CMS-033 are verified: WP-003 added the provision files, the release build, the release archive and the review sample, and TC-CMS-004, TC-CMS-005, TC-CMS-018 and TC-CMS-020 pass. |
| 1.4 | 2026-12-10 | WP-014: SWR-CMS-049, SWR-CMS-050 and SWR-CMS-051 add the road sign category and meaning that the road sign library needs (SWR-APP-043). SWR-CMS-013 adds the road sign meaning to the texts that need every content language, and returns to approved until TC-CMS-008 passes again. Approved by the PO's merge. |
| 1.5 | 2026-12-10 | Change request for D-109: SWR-CMS-052 sets the size of the car B release that the pilot starts with. |
| 1.6 | 2026-12-11 | SWR-CMS-013, SWR-CMS-049, SWR-CMS-050 and SWR-CMS-051 are verified: WP-014 adds the sign category and meaning to the road sign, the road sign categories to the package and the release check of the categories, and TC-CMS-008 and TC-CMS-028 pass. |
| 1.7 | 2026-12-13 | SWR-CMS-006, SWR-CMS-007 and SWR-CMS-008 are verified, because TC-CMS-006 passed. The content build now requires the record of the check of the exam format against the authority's pages with the first release of a package and with every release that changes the format. The record stays in the package folder, so the release format stays the same. |
| 1.8 | 2026-12-16 | Change request for D-134: the free tier comes into the pilot, so SWR-CMS-038 moves from the launch to the pilot. SWR-CMS-053 gives the free exam simulation an exam format of its own, and SWR-CMS-054 sets the free tier of car B. |
| 1.9 | 2026-12-16 | SWR-CMS-038 and SWR-CMS-053 are verified: WP-085 adds the free tier with its own exam format to the package definition, the checks of the free tier and the free exam format, and the release check that each release has a free tier whose questions it holds. Releases move to format 3. TC-CMS-024 and TC-CMS-030 pass. SWR-CMS-054 waits for the approved car B questions (WP-089). |
| 1.10 | 2026-12-20 | Change request for the plan (D-151, D-152, D-155): SWR-CMS-055 stores the moments, SWR-CMS-056 and SWR-CMS-057 store the goals of the course plan and reject a release that leaves one without a moment, SWR-CMS-058 and SWR-CMS-059 store three to five check questions for each moment, and SWR-CMS-060 rejects a lesson paragraph without a source. SWR-CMS-010 stores one lesson for each moment, SWR-CMS-011 links a question to the theory through the moment of its knowledge point, and both move from the launch to the pilot. The introduction counts every requirement, also SWR-CMS-052 to SWR-CMS-054. |
| 1.11 | 2026-12-21 | SWR-CMS-055, SWR-CMS-056 and SWR-CMS-057 are verified, and SWR-CMS-011 is implemented: WP-124 adds the moment and the course plan to the content schema, the course plan of car B from TSFS 2011:20 with its 50 goals, the 60 moments of car B, and the release checks of the places, the knowledge points and the goals of the moments. Releases move to format 4. TC-CMS-032, TC-CMS-033 and TC-CMS-036 pass. TC-CMS-007 also checks the lessons and the video, so SWR-CMS-011 is verified when they are built (WP-129). |
| 1.12 | 2026-12-21 | SWR-CMS-058, SWR-CMS-059 and SWR-CMS-060 are verified, and SWR-CMS-010 is implemented: WP-129 adds the lesson of a moment with its check to the content schema, its checks and release format 5, and the first lessons of car B. TC-CMS-007 still waits for the explanation with a video block. |
| 1.13 | 2026-12-21 | D-160: SWR-CMS-061 requires a short name of a source whose name is long, so that a lesson names it in one short line. |
| 1.14 | 2026-12-21 | SWR-CMS-061 is verified: WP-132 adds the short name to the provisions of the content schema and its check, and TC-CMS-037 passes. |
| 1.15 | 2026-12-23 | WP-154, D-189: SWR-CMS-062 stores the signs that a learner easily takes a sign for. SWR-CMS-063, SWR-CMS-064 and SWR-CMS-066 store the description of a road sign category, the moment that teaches its signs and the sign that stands for it. SWR-CMS-065 rejects a release that lacks a sign or a moment that they name. Releases move to format 6. |
| 1.16 | 2026-12-23 | The PO accepted SWR-CMS-062 to SWR-CMS-066 on 2026-12-23. They are verified, because TC-CMS-038 and TC-CMS-039 passed (WP-154). SWR-CMS-054 is implemented: the package of car B has its 15 free questions, which the PO approved the same day (D-197). TC-CMS-031 is recorded with the first release of car B, whose questions have to be approved first (WP-089). |
| 1.17 | 2026-12-24 | D-198: the name is Teoriproffs in place of the working name. No requirement changes its meaning (WP-159). |
| 1.18 | 2026-12-26 | WP-102, D-209, D-213: SWR-CMS-067 to SWR-CMS-075 store a traffic situation as one description, and check its order, its provisions and its playback before a release. |
