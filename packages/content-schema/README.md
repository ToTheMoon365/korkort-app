# @teoriproffs/content-schema

The content schema, the content checks and the release build (ADR-002, decision 8). The content build, the API and the learner app share it.

| Import                           | Gives                                                                                                                                  |
| -------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `@teoriproffs/content-schema`       | The Zod schemas, their types, `validateContent`, the checks, `buildRelease` and `parseRelease`. It has no YAML, so the app can use it. |
| `@teoriproffs/content-schema/files` | `readContentFile`, which reads one YAML content file. Only the content build and the tools use it.                                     |

## Content files

A package is a folder of YAML files with one item per file:

```text
package.yaml            the package definition
questions/<id>.yaml     a question
road-signs/<id>.yaml    a road sign
theory/<id>.yaml        a theory section
moments/<id>.yaml       a moment of the plan and the book
lessons/<id>.yaml       the lesson of a moment, with its check
<id>.yaml               the course plan, at most one per package
provisions/<id>.yaml    the wording of a provision that items cite
media/                  the images and videos that the items name
```

Each file states its `kind`: `package`, `question`, `road-sign`, `theory-section`, `moment`, `lesson`, `course-plan` or `provision`. An item's file is named after its `id`, which uses lowercase letters and digits joined by hyphens. A key that the schema does not know is an error, so a misspelled key is caught. [packages/test-package/content](../test-package/content/) is a complete example.

A question has this shape:

```yaml
kind: question
id: se-b-q-0001
package: se-b
version: 1
state: draft
testArea: rules
knowledgePoint: give-way-to-the-right
text:
  sv: ...
options:
  - id: a
    correct: true
    text:
      sv: ...
    explanation:
      sv: ...
  - id: b
    text:
      sv: ...
    explanation:
      sv: ...
sources:
  - name: Trafikförordningen
    number: 1998:1276
    section: 3 kap. 18 §
origin:
  work: original
  ai: true
```

- An option has a text, an image (`image: { file, alt }`) or both. It keeps its `id` across versions, because the app stores the chosen option with each answer.
- `media` is an image or a video with `neededToAnswer` and a text alternative `alt`.
- `origin` is `work: original`, or `work: free-source` with `source` naming the free source. `ai` says whether AI took part in writing the item.
- The parser reads YAML 1.2, so `1998:1276` stays text.

A road sign has this shape:

```yaml
kind: road-sign
id: se-b-sign-a1
package: se-b
version: 1
state: draft
code: A1
category: warning
name:
  sv: ...
meaning:
  sv: ...
image: media/sign-a1.svg
similar: [se-b-sign-a2]
sources:
  - name: Vägmärkesförordningen
    number: 2007:90
    section: 2 kap. 2 §
origin:
  work: free-source
  source: Vägmärkesförordningen (2007:90), bilaga 1
  ai: false
```

- `category` is the ID of one of the road sign categories of the package (SWR-CMS-049).
- `name` also serves as the text alternative of the image. `meaning` says what the sign warns of, forbids, requires or tells.
- `similar` lists the IDs of the signs that a learner easily takes the sign for (SWR-CMS-062). One of two such signs names the other, and it holds for both. A sign may lack the field.

The package definition lists its road sign categories in `roadSignCategories`, in the order in which the app shows them (SWR-CMS-050). Each category has an `id`, and a `name` and a description, `about`, in every content language of the package (SWR-CMS-063). `about` says how to know the signs, such as by their shape and colours. `sign` is the ID of the sign that stands for the category in a list, one of its own (SWR-CMS-066). `moment` is the ID of the moment that teaches the signs, when the package has one (SWR-CMS-064). Countries group their signs differently, so each package defines its own categories, as it does its test areas.

The package definition marks its free tier, which a learner can use without an account (SWR-CMS-038, D-134): practice questions, and a fixed exam simulation of other questions with an exam format of its own (SWR-CMS-053).

```yaml
freeTier:
  practiceQuestions: [ se-b-q-0003, se-b-q-0017, ... ]
  examQuestions: [ se-b-q-0021, se-b-q-0040, ... ]
  examFormat:
    questions: 10
    scored: 10
    passMark: 8
    timeLimitMinutes: 7
    extendedTimeLimitsMinutes: [ 11, 13 ]
    questionsPerTestArea:
      traffic-rules: 2
      ...
```

- The exam has as many questions as its format, and takes from each test area the number that the format gives. The checks of the full format cover this one too (SWR-CMS-005).
- No question is listed twice, and no question is both a practice question and an exam question.
- A package folder may lack its free tier while its questions are written, but a release needs it, and every question that it names must be in the release.
- The free format follows no authority, so it needs no record of a check (SWR-CMS-007).

A moment is one topic of the theory in one test area (SWR-CMS-055). It has the item fields of a question, such as its state, sources and verification records, and this shape:

```yaml
kind: moment
id: se-b-moment-give-way
package: se-b
version: 1
state: draft
testArea: traffic-rules
name:
  sv: Väjningsplikt och högerregeln
  en: Giving way and the right-hand rule
book: 7
plan: 5
knowledgePoints: [right-hand-rule, showing-give-way, ...]
goals: [3-2-1-1, 3-2-2]
sources:
  - name: Transportstyrelsens föreskrifter om kursplan, behörighet B
    number: TSFS 2011:20
    section: 3 kap. 2 §
```

- `book` is the moment's place in the book within its test area, and `plan` its place in the plan of the package. Both count from 1.
- `knowledgePoints` lists at least one knowledge point, and `goals` the goals of the course plan that the moment covers (SWR-CMS-056). Neither lists an ID twice.
- From the state `verified` on, the name needs every content language of the package (SWR-CMS-013).

A lesson is Teoriproffs' own theory of one moment, and ends with the check of three to five questions that sets the moment's state (SWR-CMS-010, SWR-CMS-058, D-152). It has the item fields of a question and this shape:

```yaml
kind: lesson
id: se-b-lesson-give-way
package: se-b
version: 1
state: draft
moment: se-b-moment-give-way
title:
  sv: Väjningsplikt och högerregeln
blocks:
  - type: paragraph
    text:
      sv: När din väg korsar en annan bils väg ska du släppa fram bilen som kommer från höger.
    sources:
      - name: Trafikförordningen
        number: 1998:1276
        section: 3 kap. 21 §
  - type: scene
    scene: crossroads-right-hand-rule
    alt:
      sv: En korsning ovanifrån. En bil kommer från höger, och din bil väntar.
check:
  - id: give-way-from-a-car-park
    text:
      sv: Du kör ut från en parkering, och en bil kommer från vänster. Vem ska släppa fram den andra?
    options:
      - id: a
        text: { sv: Du ska släppa fram bilen }
        correct: true
      - id: b
        text: { sv: Bilen ska släppa fram dig }
    explanation:
      sv: Den som kör ut från en parkering har väjningsplikt mot alla på vägen.
    sources:
      - name: Trafikförordningen
        number: 1998:1276
        section: 3 kap. 21 §
sources:
  - name: Trafikförordningen
    number: 1998:1276
    section: 3 kap. 21 §
origin: { work: original, ai: true }
```

- `moment` is the ID of the moment that the lesson teaches. A moment has one lesson.
- `blocks` are the lesson in order: a `paragraph` with the sources that back it, a `picture` from the media folder or a `scene`, each with its text alternative. A scene is a picture that the app draws and animates, named by a slug that the app knows, as the traffic simulator draws its situations (D-146). With reduced motion the app shows it still.
- Every paragraph references at least one source: a provision, the course plan or a publication of an authority (SWR-CMS-060).
- `check` holds three to five questions (SWR-CMS-059). Each has an ID of its own that stays across versions, because the app stores the answers with it, two to five options with exactly one right, one explanation of the right answer, and its sources (SWR-CMS-058). Check questions stay apart from the question bank.
- `sources` lists every source that a paragraph or a check question cites, so that the verification records cover each one (SWR-CMS-026).
- From the state `verified` on, every text needs every content language of the package (SWR-CMS-013).

A situation is a scene of the traffic simulator as a description, with what the learner does in it (SWR-CMS-067, ADR-013). It has the item fields of a question and this shape:

```yaml
kind: situation
id: se-b-situation-main-road
package: se-b
version: 1
state: draft
knowledgePoint: main-road-signs
task: order
summary:
  sv: Tre möts vid en större väg.
place:
  signs: { south: B4, east: B2, north: B4, west: B2 }
  turned: 0
light: day
weather: snow
roadUsers:
  - { id: you, kind: car, from: south, to: west }
  - { id: truck, kind: truck, from: north, to: south }
  - { id: taxi, kind: taxi, from: east, to: west }
order: [truck, you, taxi]
sources:
  - name: Trafikförordningen
    number: 1998:1276
    section: 3 kap. 19 §
  - name: Trafikförordningen
    number: 1998:1276
    section: 3 kap. 24 §
origin: { work: original, ai: true }
```

- `knowledgePoint` belongs to a moment of the package, so that the result counts there (SWR-CMS-074).
- `task` is `order`: the learner says who drives first, and who after that. Other tasks come with their work packages.
- `summary` is the scene in one sentence, and needs every content language from the state `verified` on (SWR-CMS-013). The app writes the question and the reasons itself, from the rules.
- `place` is a crossing of two roads. The learner comes from the south, which is lowest in the picture. `signs` gives the sign of each road that has one, by its code: B1 gives way, B2 stops and B4 is the main road. `turned` turns the houses and gardens by quarters, so that the same crossing looks like another one.
- `light` is `day`, `dusk` or `night`, and `weather` is `dry`, `rain`, `snow` or `fog`. Without them it is a dry day.
- `roadUsers` lists the learner's own car, `you`, and one to three others: a `taxi`, a `bus`, a `truck` or a `bike`. Each comes on a road of its own.
- `order` is an order in which they may drive (SWR-CMS-068). [The simulator](../simulator/) works the order out from the signs too, and the check fails when the two disagree (SWR-CMS-069). It fails also when a provision that decides the order is not cited (SWR-CMS-070), when two touch in an order that is right (SWR-CMS-071), when a mistake shows nothing (SWR-CMS-072), and when nobody yields at all (SWR-CMS-075).

The course plan holds the goals of the authority's course plan for the package's licence (SWR-CMS-056). A package folder has at most one:

```yaml
kind: course-plan
id: se-b-course-plan
package: se-b
name: Transportstyrelsens föreskrifter om kursplan, behörighet B
number: TSFS 2011:20
source: https://www.transportstyrelsen.se/tsfs/TSFS%202011_20.pdf
retrieved: 2026-12-20
goals:
  - id: 3-2-1-1
    section: 3 kap. 2 §
    point: 1
    dash: 1
    wording: redogör för de trafikregler som gäller för bilkörning
```

- `section` is the chapter and section that the goal comes from, `point` its numbered point and `dash` its dash under the point, when it has them.
- No goal ID appears twice. The course plan stays in the package folder, and a release does not hold it.

## States and checks

| State       | Meaning                                    | The checks require                                                                                                                                            |
| ----------- | ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `draft`     | Being written or translated                | The schema, 2 to 5 options with exactly one correct, at least one source reference, the origin, and a text alternative for an image that is needed to answer. |
| `verified`  | Passed verification and waits for approval | Everything for drafts, and also every text in Swedish, English, Arabic and Somali, an explanation for every option, and the verification records below.       |
| `approved`  | Goes into the next content release         | The same as `verified`.                                                                                                                                       |
| `withdrawn` | Left out of the next release (SWR-CMS-034) | The same as `draft`.                                                                                                                                          |

## Verification records

Each record verifies one language version of one item version:

```yaml
verifications:
  - version: 1
    language: ar
    against: original
    result: passed
    verifier: { kind: agent, name: translation-checker, model: claude-sonnet-5-5 }
    at: 2026-12-01T12:00:00Z
  - version: 1
    language: ar
    against: Trafikförordningen (1998:1276) 3 kap. 18 §
    result: passed
    verifier: { kind: agent, name: fact-checker, model: claude-sonnet-5-5 }
    at: 2026-12-01T12:05:00Z
```

- From the state `verified` on, every language version needs a passed record against each cited provision (SWR-CMS-026). Every translation also needs one against the Swedish original (SWR-CMS-014). Both apply to the item's current version.
- `against` is `original`, or the provision as `formatSourceReference` writes it.
- When an item changes, its version grows by one, and the records of older versions no longer count. The release build rejects a changed item that keeps its version.
- The latest record decides, and a failed record wins a tie.
- A verifier is a person (`kind: person`, `name`) or an AI agent with its model (`kind: agent`, `name`, `model`).

## Provisions

Each release carries the wording of every provision that its items cite (SWR-CMS-004), so the app can show it offline. A provision file holds the wording of one section:

```yaml
kind: provision
id: trafikforordningen-3-18
package: se-b
name: Trafikförordningen
number: 1998:1276
section: 3 kap. 18 §
wording: Den officiella lydelsen av paragrafen.
source: https://www.riksdagen.se/sv/dokument-och-lagar/dokument/svensk-forfattningssamling/trafikforordning-19981276_sfs-1998-1276/
retrieved: 2026-12-01
```

A provision matches a source reference of an item by its `name`, `number` and `section`. `wording` is the official text in the language of the statute, `source` the address it was copied from and `retrieved` the day it was copied.

## Releases

`buildRelease(content, { builtAt, previous })` builds the next release of a package from its folder and the previous release:

- Only item versions in the state `approved` go in (SWR-CMS-027). An item whose new version is still a draft or verified keeps its published version, so it does not disappear while it is changed. A withdrawn item, or one whose file is gone, leaves the release (SWR-CMS-034).
- An item version is published from the build time of the first release that contains it (SWR-CMS-028).
- An item that changed after its version was published needs a new version number, and a version number never goes back, not even to an older version's content (SWR-CMS-033).
- The release carries the wording of every cited provision (SWR-CMS-004).
- Every test area has at least as many knowledge points among the released questions as the exam format takes questions from it (SWR-CMS-009).
- Every released question belongs to the package and to one of its test areas (SWR-CMS-023).
- Every released road sign is in one of the road sign categories of the package (SWR-CMS-051), and the signs that a sign or a category names and the moments of the categories are in the release (SWR-CMS-065).
- The package has a free tier whose questions are in the release (SWR-CMS-038), and whose exam matches its format (SWR-CMS-053).
- Every released moment belongs to the package and to one of its test areas, and has a place in the plan that no other moment has and a place in the book that no other moment of its test area has (SWR-CMS-055).
- The knowledge point of every released question belongs to a released moment, and no knowledge point belongs to two moments (SWR-CMS-011).
- The moments name only goals of the package's course plan, each moment at least one (SWR-CMS-056), and every goal is covered by a moment (SWR-CMS-057).
- Every released lesson belongs to the package and teaches a released moment, and no two lessons teach the same moment (SWR-CMS-010).

The package definition must also have a consistent exam format (SWR-CMS-005): the test areas add up to the number of questions, and neither the scored questions nor the pass mark exceed it. The pass mark may not exceed the scored questions either, because no one could pass.

A release holds the package definition, the released items with their `publishedAt`, the cited provisions, and the index `published`. The index lists every item version that any release of the package has published, with its first publication time and a fingerprint of its content. Each release therefore knows the whole history, also of withdrawn items.

`parseRelease(data)` reads a release that comes from outside the code, such as a file in the archive or in the app. It refuses a release in another format before it checks the shape, so an app that is older than the content build says what is wrong. The release command and the app's [local store](../local-store/) read releases only through it.

`releaseFormat` grows with each change of the shape of a release. Format 2 added the category and meaning of each road sign and the road sign categories of the package, format 3 the free tier of the package, format 4 the moments, format 5 the lessons with their checks, format 6 the signs that are easily confused, and the description, the moment and the typical sign of each road sign category, and format 7 the traffic situations. The local store replaces a release that it holds in another format, also with a lower number. The development releases in the app start the new format at number 1.

The command `pnpm content:release` runs the content checks on a package folder and builds its next release on top of the newest release in an archive folder:

```sh
pnpm content:release packages/test-package/content --archive build/archive/test --check
```

- It lists the review sample of SWR-CMS-031 with its seed: 10 % of the new and changed items, rounded up, but at least 20, or all of them when there are fewer. `--seed <n>` repeats a draw.
- `--check` writes nothing. Without it, the command adds the release to the archive as `<number>/release.json` with the media files that its items name. It never changes or removes a release that is already there.
- It exits with 1 when the content has problems, and lists them.

## Problems

A problem names the item, the place in it and the requirement that it breaks:

```text
q-2: options[1].explanation.so: the explanation of option b lacks Somali (SWR-CMS-002)
```
