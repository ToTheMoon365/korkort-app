# @kortklar/content-schema

The content schema and the content checks on single items (ADR-002, decision 8). The content build, the API and the learner app share it.

| Import | Gives |
|---|---|
| `@kortklar/content-schema` | The Zod schemas, their types, `validateContent` and the checks. It has no YAML, so the app can use it. |
| `@kortklar/content-schema/files` | `readContentFile`, which reads one YAML content file. Only the content build and the tools use it. |

## Content files

A package is a folder of YAML files with one item per file:

```text
package.yaml            the package definition
questions/<id>.yaml     a question
road-signs/<id>.yaml    a road sign
theory/<id>.yaml        a theory section
media/                  the images and videos that the items name
```

Each file states its `kind`: `package`, `question`, `road-sign` or `theory-section`. An item's file is named after its `id`, which uses lowercase letters and digits joined by hyphens. A key that the schema does not know is an error, so a misspelled key is caught. [packages/test-package/content](../test-package/content/) is a complete example.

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

## States and checks

| State | Meaning | The checks require |
|---|---|---|
| `draft` | Being written or translated | The schema, 2 to 5 options with exactly one correct, at least one source reference, the origin, and a text alternative for an image that is needed to answer. |
| `verified` | Passed verification and waits for approval | Everything for drafts, and also every text in Swedish, English, Arabic and Somali, an explanation for every option, and the verification records below. |
| `approved` | Goes into the next content release | The same as `verified`. |
| `withdrawn` | Left out of the next release (SWR-CMS-034) | The same as `draft`. |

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
- When an item changes, its version grows by one, and the records of older versions no longer count.
- The latest record decides, and a failed record wins a tie.
- A verifier is a person (`kind: person`, `name`) or an AI agent with its model (`kind: agent`, `name`, `model`).

## Problems

A problem names the item, the place in it and the requirement that it breaks:

```text
q-2: options[1].explanation.so: the explanation of option b lacks Somali (SWR-CMS-002)
```
