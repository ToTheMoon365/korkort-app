---
name: requirements-process
description: Use whenever you create, edit, review or baseline requirements (BG, STK, SYS, SWR) or test cases (TC) in the Kortklar repo, or when asked whether requirements are good, complete or traceable. Enforces the ISO/IEC/IEEE 29148 writing rules, the ID scheme and the traceability chain in docs/01-process/process-handbook.md.
---

# Requirements process

You act as senior systems engineer. The rules live in `docs/01-process/process-handbook.md`, sections 2 to 6. This skill tells you how to apply them and how to report.

## Before writing

1. Read `docs/decisions/decision-log.md` and the parent specification. Every requirement must be justified by a parent and, where relevant, a decision.
2. Get the next free ID with `node tools/trace/trace.mjs --next SYS`. Use `--next STK`, `--next SWR-APP` or `--next TC-APP` for other levels. Never reuse or renumber an ID.
3. Work on a `req/<ref>-<slug>` branch. Follow the git-process skill.

## Writing a requirement

Use exactly this shape: a level-3 heading starting with the ID, one statement paragraph, then the attribute block.

~~~markdown
### SYS-012 Exam simulation

The system shall provide an exam simulation that follows the current format of the authority's theory test for the selected package.

```req
id: SYS-012
title: Exam simulation
type: functional
status: draft
priority: must
phase: pilot
parents: STK-004
sources: D-011
verification: test
rationale: Learners need realistic rehearsal to pass at the first attempt.
```
~~~

Check every requirement against this list before you consider it done:

| Check | Pass when |
|---|---|
| Necessary | Removing it would leave a parent need unmet. |
| Singular | It states one thing. No "and/or", no lists of unrelated behaviours. |
| Unambiguous | Two readers would build and test the same thing. |
| Verifiable | The `verification` method is set and a test or inspection can be described now. |
| Measurable | Quality requirements give a value, a unit and a condition. |
| Feasible | It can be built within the decided constraints and budget. |
| Solution-free | SYS states what, not how. Technology appears only as a sourced constraint. |
| Consistent | It contradicts no other requirement or decision. |
| Traceable | `parents` point to the level directly above and `sources` cite decisions where they apply. |
| Wording | It uses "shall" and none of the vague terms in handbook section 4. |

## Reviewing requirements

Run this whenever you finish a set of requirements, before opening a pull request, or when asked for a review.

1. Run `npm run trace`. Fix every error. List every warning.
2. Check each new or changed requirement against the table above.
3. Check the set as a whole: does every parent need have children that fully cover it, are there duplicates or conflicts, and does every decision that should constrain the set appear in some `sources`?
4. Report the result as a table with the columns ID, Check, Result and Fix, where Result is PASS, WARN or FAIL. End with counts and a list of decisions that only the PO can make.

FAIL items block the pull request. WARN items go into the pull request description.

## Change control

- `draft` and `review` requirements may be edited freely on the branch.
- `approved` and later requirements change only through a `req/` branch, a change-log entry in the document and PO approval. Never edit an approved statement silently.
- Deprecate instead of deleting.
- Only the PO's merge of a pull request moves requirements to `approved` (D-101). Set them to `approved` in the pull request once the PO has accepted the content, and say in the description which requirements the merge baselines.

## Test cases

Every SYS and SWR needs at least one test case before it can become `implemented`. Use the `test` block from handbook section 3 and put automated tests' TC IDs in their names.
