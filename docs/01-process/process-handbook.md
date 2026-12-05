---
id: PROC-001
title: Process Handbook
type: process
status: approved (v0.2), v0.3 in review
version: 0.3
date: 2026-12-05
owner: Claude (senior systems engineer)
approver: Product Owner
sources: D-028, D-029, D-030, D-031, D-032, D-033, D-034
---

# Process Handbook

This handbook defines how Kortklar (working name) is specified, built, verified and released. It binds the PO, Claude and every AI agent. The process skills in `.claude/skills/` guide the work locally, and CI enforces the rules on GitHub.

## 1. Roles

| Role | Held by | Responsibilities |
|---|---|---|
| Product Owner and main stakeholder | The founder | Sets goals, answers questions, approves requirement baselines, pull requests and releases, and decides what ships. |
| Senior systems engineer, developer and tester | Claude | Drafts requirements and architecture, writes code and tests, runs the process and keeps traceability green. |
| Specialist AI agents | Claude subagents | Perform review, verification and generation tasks assigned by Claude. They never approve anything. |

## 2. Artifacts and identifiers

| Prefix | Artifact | Location | Traces up to |
|---|---|---|---|
| `BG-nnn` | Business goal | `docs/02-stakeholder/` | – |
| `STK-nnn` | Stakeholder requirement | `docs/02-stakeholder/` | BG |
| `SYS-nnn` | System requirement | `docs/03-system/` | STK |
| `SWR-SS-nnn` | Software requirement for subsystem SS | `docs/04-software/` | SYS |
| `TC-SS-nnn` | Test case | `docs/05-test/` | SYS or SWR, through `verifies` |
| `EP-nnn` | Epic | GitHub Issues | SYS |
| `WP-nnn` | Work package | GitHub Issues | EP and SWR |
| `D-nnn` | Decision | `docs/decisions/decision-log.md` | Q |
| `ADR-nnn` | Architecture decision record | `docs/decisions/adr/` | SYS and D |
| `Q-nnn`, `A-nnn`, `OPP-nn` | Question, assumption, opportunity | `docs/00-inception/` | – |
| `RISK-nnn` | Risk | `docs/decisions/risk-register.md` | – |

Subsystem codes are fixed in the system architecture. Provisional codes: `APP` mobile app, `API` backend, `CMS` content tool, `AI` AI services, `ADM` admin and school portal, `WEB` web app. System-level test cases use `TC-SYS-nnn`.

IDs are never reused or renumbered. A requirement that is no longer needed gets status `deprecated` and stays in the document.

## 3. Requirement and test case format

Each requirement is a level-3 heading, a statement and an attribute block:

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
sources: D-011, OPP-03
verification: test
rationale: Learners need realistic rehearsal to pass at the first attempt.
```
~~~

| Attribute | Required for | Values |
|---|---|---|
| `id` | all | See section 2. |
| `title` | all | Short noun phrase. |
| `type` | recommended | `functional`, `quality`, `constraint`, `interface` |
| `status` | all | `draft`, `review`, `approved`, `implemented`, `verified`, `deprecated` |
| `priority` | STK, SYS, SWR | `must`, `should`, `could`, `wont` |
| `parents` | STK, SYS, SWR | Comma-separated IDs of the level directly above. |
| `sources` | optional | Decisions, questions, assumptions, ADRs, opportunities or risks. |
| `verification` | SYS, SWR | `test`, `inspection`, `analysis`, `demonstration` |
| `rationale` | STK, SYS, SWR | Why the requirement exists. |
| `phase` | STK, SYS | When the requirement is first needed: `pilot`, `launch` or `later`. See the StRS for definitions. |
| `measure` | BG | What is measured to show that the goal is met. |
| `target` | BG | The value to reach, or the open question that will set it. |

Test cases use the same pattern with a `test` block:

~~~markdown
### TC-APP-004 Exam simulation enforces the time limit

Preconditions, steps and expected results in prose or a table.

```test
id: TC-APP-004
title: Exam simulation enforces the time limit
verifies: SWR-APP-010
level: system
status: draft
```
~~~

Test case status values are `draft`, `approved`, `passed`, `failed` and `blocked`. Automated tests that implement a test case carry its ID in the test name, for example `it('TC-APP-004 enforces the time limit')`.

Status lifecycle for requirements: `draft` to `review` to `approved` to `implemented` to `verified`. Only the PO's approval of a pull request moves requirements to `approved`. A requirement is `implemented` when merged code fulfils it, and `verified` when a test case that verifies it has status `passed`.

## 4. Writing rules

Every requirement shall be necessary, appropriate, unambiguous, complete, singular, feasible, verifiable, correct and conforming, as defined in ISO/IEC/IEEE 29148. The set of requirements shall be complete, consistent, feasible, comprehensible and able to be validated.

- Use "shall" for requirements. Use "should" and "may" only in rationale and notes.
- Write one requirement per statement. Do not use "and/or".
- Give quality requirements a measurable value with unit and condition, for example "within 2 seconds at the 95th percentile on the reference device".
- Avoid vague terms: user-friendly, easy, fast, flexible, robust, efficient, appropriate, adequate, as possible, etc., state-of-the-art, minimize, maximize, and "support" without a definition.
- System requirements state what, not how. Technology appears only as a constraint with a decision or ADR as source.

## 5. Traceability rules

`npm run trace` checks the rules below. Errors block CI; warnings are listed in the pull request.

| Rule | Severity |
|---|---|
| IDs are unique and well-formed. | Error |
| Every STK, SYS and SWR has at least one existing parent of the level directly above. | Error |
| Every test case verifies at least one existing SYS or SWR. | Error |
| An `implemented` or `verified` SYS or SWR has at least one test case. | Error |
| A `verified` SYS or SWR has at least one `passed` test case. | Error |
| An `approved` requirement has children at the level below and, for SYS and SWR, a test case. | Warning |
| STK, SYS and SWR statements contain "shall" and a rationale. | Warning |
| `phase`, when present, is `pilot`, `launch` or `later`. | Error |
| STK and SYS have a `phase`, and BG have a `measure`. | Warning |

Coverage gaps, meaning approved requirements that do not yet have children or test cases, are expected while the level below is written. They are grouped into one warning line per rule.

`npm run trace:matrix` writes the traceability matrix to `build/trace-matrix.md`. CI attaches it to every run. Commits reference requirements and work packages through the `Refs` trailer described in section 8.

## 6. Baselines and change control

- A specification is baselined when the PO approves the pull request that sets its requirements to `approved`.
- Every release branch is a baseline of requirements, code and tests together. The release tag identifies it.
- Approved requirements change only through a `req/` branch and a pull request. The change is recorded in the change log of the affected document, and the PO approves it.
- Every specification document ends with a change log.

## 7. Workflow

Work flows continuously. Epics group system capabilities and trace to SYS requirements. Work packages are deliverable slices of an epic and trace to SWR requirements. The board has the columns Backlog, Ready, In progress, Review and Done. The PO decides which finished work packages go into the next delivery.

**Definition of Ready for a work package**
- It links to requirements that are approved, or in review and accepted by the PO for this package.
- Its acceptance criteria are testable and listed.
- Its test cases are identified, at least by title.
- Its dependencies and open questions are resolved or recorded.
- It can be finished within a few days.

**Definition of Done for a work package**
- The code is merged to main through a pull request approved by the PO.
- Unit tests and relevant integration or end-to-end tests are added and pass.
- Test cases are updated and `npm run trace` passes.
- Lint, type check and build pass in CI.
- UI changes meet WCAG 2.2 AA (D-024), work right-to-left for Arabic (D-007) and have texts in all launch languages.
- Documentation and demo steps are updated.
- No secrets, personal data or competitor material are committed.

## 8. Git process

### Branches

| Branch | Purpose | Rules |
|---|---|---|
| `main` | Integrated and always green | Protected. Changes only through pull requests approved by the PO. |
| `<type>/<ref>-<slug>` | Short-lived work | Types: `feat`, `fix`, `req`, `docs`, `test`, `refactor`, `perf`, `build`, `ci`, `chore`, `spike`. `ref` is a work package or issue when one exists, for example `feat/WP-012-exam-timer`. Merged within a few days. |
| `release/RBnnn` | A delivery chosen by the PO | Cut from main. Always buildable and demoable with one command. Receives only fixes cherry-picked from main. |
| `hotfix/<ref>-<slug>` | Urgent fix of a release | Merged into the release branch and into main. |

### Commits

Commits follow Conventional Commits:

```text
<type>(<scope>)!: <subject of at most 72 characters, imperative, no period>

<body: what changed and why>

Refs: SWR-APP-012, WP-012
```

- Types: `feat`, `fix`, `req`, `docs`, `test`, `refactor`, `perf`, `build`, `ci`, `chore`, `style`, `revert`. `req` is used for requirement changes.
- The scope is a subsystem code in lower case, such as `app`, `api`, `cms`, `ai`, `adm` or `web`, or an area such as `process` or `trace`.
- `feat`, `fix`, `req`, `perf`, `refactor` and `test` commits need a `Refs` trailer with at least one ID: BG, STK, SYS, SWR, TC, EP, WP, D, ADR, Q, RISK or a GitHub issue number.

### Pull requests

- The title follows the commit format, because pull requests are squash-merged.
- The description follows `.github/pull_request_template.md`, including requirement IDs and demo steps.
- CI must pass before merge.
- The PO approves a pull request by merging it (D-101). Pull requests are opened from the PO's GitHub account, and GitHub does not let an author approve their own pull request. Branch protection therefore requires the passing CI check but no review approval. Claude never merges.

### Releases

1. The PO selects the work packages for a delivery.
2. Claude cuts `release/RBnnn` from main. Numbers run from RB001 upwards.
3. The release branch sets the version in `package.json` and lists the included work packages and requirement IDs in `RELEASE.md`. Versions follow SemVer and stay at 0.y.z until public launch.
4. CI builds every push to a release branch.
5. Anyone can demo a release with `git switch release/RBnnn`, `npm ci` and `npm run demo`.
6. When the PO accepts the delivery, the release branch is tagged `vX.Y.Z`. The tag is the baseline.

### Never

- Push directly or force-push to `main` or `release/*`.
- Commit secrets, `.env` files, personal data or anything from `.research/`.
- Rewrite history that others have pulled.

## 9. Automated checks

| Check | Locally | In CI |
|---|---|---|
| Commit message format and `Refs` | `commit-msg` hook blocks | Every commit in a pull request; blocks |
| Branch name | git-process skill warns | Pull request branch; blocks |
| Traceability | requirements-process skill warns | Blocks on errors |
| Lint, type check, tests, build | development-process skill warns | Blocks, once code exists |

## 10. AI agents

Claude may delegate work to specialist subagents. Their definitions are added to `.claude/agents/` when first needed.

| Agent | Task |
|---|---|
| Requirements reviewer | Reviews requirements against sections 4 and 5 before the PO reviews them. |
| Test designer | Derives test cases from requirements. |
| Code reviewer | Reviews pull requests for correctness, security and accessibility. |
| Content verifier | Checks every question against the public source it cites. |

Agents never approve anything. Claude reviews their output, and the PO approves.

## 11. Setup

Run `npm run setup` once after cloning. It activates the hooks in `.githooks/`.

## Change log

| Version | Date | Change |
|---|---|---|
| 0.1 | 2026-12-05 | First draft based on D-028 to D-034. Approved by the PO through the merge of PR #1. |
| 0.2 | 2026-12-05 | Added the attributes `phase`, `measure` and `target` and their trace rules. The PO approves pull requests by merging them (D-101). |
| 0.3 | 2026-12-05 | Coverage gaps are grouped into one warning line per rule. |
