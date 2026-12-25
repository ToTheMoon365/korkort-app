---
id: PROC-001
title: Process Handbook
type: process
status: approved
version: 0.21
date: 2026-12-25
owner: Claude (senior systems engineer)
approver: Product Owner
sources: D-028, D-029, D-030, D-031, D-032, D-033, D-034, D-039, D-106, D-128, D-142, ADR-002
---

# Process Handbook

This handbook defines how Teoriproffs is specified, built, verified and released. It binds the PO, Claude and every AI agent. The process skills in `.claude/skills/` guide the work locally, and CI enforces the rules on GitHub.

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

`pnpm trace` checks the rules below. Errors block CI; warnings are listed in the pull request.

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

`pnpm trace:matrix` writes the traceability matrix to `build/trace-matrix.md`. CI attaches it to every run. Commits reference requirements and work packages through the `Refs` trailer described in section 8.

## 6. Baselines and change control

- A specification is baselined when the PO approves the pull request that sets its requirements to `approved`.
- Every release branch is a baseline of requirements, code and tests together. The release tag identifies it.
- Approved requirements change only through a `req/` branch and a pull request. The change is recorded in the change log of the affected document, and the PO approves it.
- Every specification document ends with a change log.

## 7. Workflow

Work flows continuously. Epics group system capabilities and trace to SYS requirements. Work packages are deliverable slices of an epic and trace to SWR requirements. The board has the columns Backlog, Ready, In progress, Review and Done. The PO decides which finished work packages go into the next delivery.

**Horizons**

Each work package and epic carries one label for its horizon, so that the board shows what is done now, later, maybe and maybe not (D-147):

| Label | Horizon | Means |
|---|---|---|
| `pilot` | Now | Needed for the pilot. |
| `launch` | Later | Needed for the public launch. |
| `later` | Later | Needed after the launch. |
| `maybe` | Maybe | An idea that the PO decides on later. |
| `maybe not` | Maybe not | An idea that the PO has said no to for now. Its issue keeps the reason, so that the idea is not lost and does not come back without a new reason. |

A new idea, from the PO or from Claude, becomes an issue with one of these labels at once, even when nobody will build it yet.

**Definition of Ready for a work package**
- It links to requirements that are approved, or in review and accepted by the PO for this package.
- Its acceptance criteria are testable and listed.
- Its test cases are identified, at least by title.
- Its dependencies and open questions are resolved or recorded.
- The flowchart of the subsystem that it changes is approved by the PO, and for a screen, its UX too (D-142).
- It can be finished within a few days.

**Flowcharts**

Every subsystem and the whole system have a flowchart in [docs/03-system/flowcharts](../03-system/flowcharts/README.md) (D-142). The work on a subsystem goes in this order: the PO approves its flow, then its UX, and only then is it built. A chart is drawn from the code and the UX specification, and marks for each screen whether it is built and whether its UX is designed. A pull request that changes a flow, or builds or designs a screen, updates the charts that show it.

**Definition of Done for a work package**
- The code is merged to main through a pull request approved by the PO.
- Unit tests and relevant integration or end-to-end tests are added and pass.
- Test cases are updated and `pnpm trace` passes.
- Lint, type check and build pass in CI.
- UI changes meet WCAG 2.2 AA (D-024), work right-to-left for Arabic (D-007) and have texts in all launch languages.
- Documentation and demo steps are updated.
- The data inventory is updated when the work package stores a new personal data item, sends one to a service or adds a service that receives one (SWR-API-081).
- No secrets, personal data or competitor material are committed.

**Handover between computers and sessions**

Work can be resumed from any computer and in any new session at any moment (D-106). GitHub holds the state of the work, because local files and Claude's local memory stay on one machine.

- Commit in small steps, and push the work branch after every commit that builds. Finished work never stays only on one machine.
- Open the pull request as a draft after the first commit, and link the work package issue. While it is a draft, its description starts with a section "Progress" that lists what is done, the next step and the open questions. Update the section at every push.
- When the Definition of Done passes, remove the Progress section, complete the template, mark the pull request ready for review and move its card and the pull request to Review.
- To resume, open the card in In progress, read the Progress section of its draft pull request and switch to its branch.

## 8. Git process

### Branches

| Branch | Purpose | Rules |
|---|---|---|
| `main` | Integrated and always green | Protected. Changes only through pull requests approved by the PO. |
| `<type>/<ref>-<slug>` | Short-lived work | Types: `feat`, `fix`, `req`, `docs`, `test`, `refactor`, `perf`, `build`, `ci`, `chore`, `spike`. `ref` is a work package or issue when one exists, for example `feat/WP-012-exam-timer`. Merged within a few days. |
| `release/RBnnn` | A delivery chosen by the PO | Cut from main. Always buildable and demoable with one command. Receives only fixes cherry-picked from main. |
| `hotfix/<ref>-<slug>` | Urgent fix of a release | Merged into the release branch and into main. |

Dependabot names its own branches (`dependabot/...`), writes its own commit messages and opens pull requests without an issue, so CI does not check them against these rules.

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
- The description names the issue of the work, so that every change on `main` traces to a card on the board: `Closes #n` when the merge finishes the work package, or `Part of #n` when more pull requests follow. Work that has no issue gets one first.
- Every pull request is on the board too, beside the issue of its work, so that the PO can follow the whole flow on the phone (D-150). Claude adds it when it opens it, with the status In progress, and moves it to Review when it is marked ready. The board moves it to Done when it is merged.
- CI must pass before merge.
- While the PO is at the computer, only one pull request is open at a time. The next one opens after the PO has merged the last, so that open pull requests never conflict on change logs, migrations or shared files (D-122).
- The PO approves a pull request by merging it (D-101). Pull requests are opened from the PO's GitHub account, and GitHub does not let an author approve their own pull request. Branch protection therefore requires the passing CI check but no review approval. Claude never merges.

### Releases

1. The PO selects the work packages for a delivery.
2. Claude cuts `release/RBnnn` from main. Numbers run from RB001 upwards.
3. The release branch sets the version in `package.json` and in `apps/learner/app.json`, whose version the settings of the app show, and lists the included work packages and requirement IDs in `RELEASE.md`. Versions follow SemVer and stay at 0.y.z until public launch.
4. CI builds every push to a release branch.
5. Anyone can demo a release with `git switch release/RBnnn`, `pnpm install --frozen-lockfile` and `pnpm demo`.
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
| Linked issue | git-process skill warns | Pull request description; blocks |
| Traceability | `pnpm trace` | Blocks on errors |
| Secrets in the git history | Not checked | gitleaks; blocks |
| Lint, formatting, type check and tests | `pnpm check` | Blocks |
| The app bundles for Android and iOS | `pnpm check:licences` | Blocks |
| The app's production bundles contain no test content (test plan, section 5) | `pnpm check:licences` | Blocks |
| The app's open-source notices name every package that ships, with its licence text (SWR-APP-142) | `pnpm check:licences` | Blocks |
| The app's interface texts are complete in all four languages, with every plural form (SWR-APP-059) | `pnpm check:texts` | Blocks |
| Dependencies: tracking libraries, licences, security advisories and unused packages (section 12) | `pnpm check` | Blocks |

CI runs the first five rows as "Process checks" and the rest as "Build". A pull request that changes only files in `docs/` and Markdown files skips "Build", which then counts as passed. Pushes to `main` and release branches always run both.

## 10. AI agents

Claude may delegate work to specialist subagents. Their definitions are added to `.claude/agents/` when first needed.

| Agent | Task |
|---|---|
| Requirements reviewer | Reviews requirements against sections 4 and 5 before the PO reviews them. |
| Test designer | Derives test cases from requirements. |
| Code reviewer | Reviews pull requests for correctness, security and accessibility. |
| Content verifier | Checks every question against the public source it cites. |

Agents never approve anything. Claude reviews their output, and the PO approves.

Every Claude Code session that starts in the repository loads `CLAUDE.md` from the repository root. It sums up the roles and the hard rules and points to this handbook, the decision log and the board. If it ever differs from this handbook, the handbook applies.

## 11. Setup

The README lists the tools that a new machine needs: git, Node.js 26 and pnpm 12. `pnpm install` activates the hooks in `.githooks/`, and `pnpm check` runs the checks of the "Build" job.

## 12. Dependencies

The [tools landscape](../decisions/tools-landscape.md) lists every language, library, service and tool with its ring: Adopt, Trial, Assess or Hold. These rules keep the dependencies few, current and safe. Dependabot (`.github/dependabot.yml`), the pnpm settings (`pnpm-workspace.yaml`) and the dependency checks in `tools/deps/` apply them.

### Adding a dependency

A pull request that adds a dependency also adds it to the tools landscape as Adopt or Trial. Its description answers these questions:

1. **Need:** Which requirement or work package needs it, and why is a platform feature or a little code of our own not enough?
2. **Expo Go:** During the pilot, is a runtime library for the learner app built into Expo Go or plain JavaScript (ADR-002)?
3. **Licence:** If it ships, is its licence on the allow-list below?
4. **Health:** Was it released in the last 12 months, or is it small and stable with no open security issues? Is it maintained by more than one person or by a company?
5. **Size:** What does it add to the app bundle, measured with Expo Atlas?
6. **Security:** Does it have known advisories? Does it run an install script? Install scripts are allowed only for packages added to `allowBuilds` with a reason. Does it ship agent skills? They are denied in `permissions`, because only the skills in the repository's `.claude/skills/` guide AI agents. These are the repository's own skills and, by exception, the design skills that the PO gave (D-128), as copies at a fixed commit that were read through and licence-checked. `.claude/skills/README.md` lists each copy with its source, commit and licence.
7. **Privacy:** Does it send anything to third parties (SYS-154)? A service that processes personal data must meet SYS-139.

Development tools answer questions 1, 4 and 6.

### Licences

Everything that ships in the app, the backend or the web pages uses one of these licences: MIT, ISC, BSD-2-Clause, BSD-3-Clause, Apache-2.0, 0BSD, CC0-1.0, BlueOak-1.0.0, or SIL OFL 1.1 for fonts. Any other licence needs a PO decision in the decision log. Tools that only run in development or CI may use any open-source licence.

`pnpm check:licences` enforces the list for the learner app and for the API's container. A package ships in the app if it has code in the Android or iOS JavaScript bundle or if autolinking links its native code into the app. A package ships in the API's container if it is a production dependency of the API, or of a workspace package that the API uses, or a dependency of one of these, because the container installs them (ADR-003). Build and development tools such as Metro, Babel and Vitest do not ship. The allow-list and the exceptions that the PO has approved are in `tools/deps/licence-allowlist.json`. The native libraries that Gradle adds to the Android build are checked as well, from the list that `pnpm notices:native` makes. The libraries that CocoaPods adds to an iOS build are outside the check until the app ships on iOS (D-110).

The app shows the licence text of every package that ships (SWR-APP-142). `pnpm notices` writes them to `apps/learner/src/legal/open-source.json` from the licence files in the packages. A package without a licence file needs a source for its text in `tools/deps/licence-texts.json`. `pnpm check:licences` fails when the file does not match the packages that ship, so run `pnpm notices` and commit the file after a dependency of the app changes. `pnpm notices:native` writes the native libraries of the Android build, with their licence texts and the notices of their NOTICE files, to `apps/learner/src/legal/native-libraries.json`. A library under MIT or BSD without a licence file in its artifact needs a source for its text in `tools/deps/native-licence-texts.json`. It needs Java 17 and the Android SDK, so it runs on a developer computer and not in CI. The file records the npm packages with native code that it was made from, and `pnpm check:licences` fails when those differ from the packages that ship, so run `pnpm notices:native` and commit the file then.

### Versions and updates

- **Lockfile.** `pnpm-lock.yaml` is committed, and CI installs with `--frozen-lockfile`.
- **One version per dependency.** Versions shared by several packages are kept in pnpm catalogs.
- **The seven-day rule.** pnpm installs no version younger than seven days (`minimumReleaseAge: 10080`), and Dependabot waits seven days before it proposes a new version (`cooldown`).
- **Security fixes are not delayed.** Dependabot security updates skip the cooldown. If the fixed version is younger than seven days, the pull request adds the package to `minimumReleaseAgeExclude` with the advisory ID, and the exception is removed once the version is seven days old.
- **Weekly updates.** Dependabot opens grouped pull requests once a week for development tools, shipped libraries and GitHub Actions. CI must pass, and the PO merges them like any other pull request.
- **Security advisories.** `pnpm check:audit` fails CI on a high or critical advisory in any dependency, development tools included, because they run in CI next to the code. An advisory that does not affect the project is ignored by its GHSA ID under `auditConfig.ignoreGhsas` in `pnpm-workspace.yaml`, where pnpm 12 keeps the exceptions, with the reason in a comment and in the pull request.
- **Expo SDK upgrades.** Packages that the Expo SDK manages are not updated one by one, and Dependabot ignores them. The SDK is upgraded in its own pull request with `npx expo install --fix` as soon as Expo Go supports the new SDK, because Expo Go only supports recent SDKs (ADR-002).
- **Native peers.** When a package needs a native module as a peer dependency, such as `react-native-reanimated`, which the drawer in Expo Router needs, the app declares it with the version that the Expo SDK names. Otherwise pnpm installs the newest version, which the SDK may not support, and autolinking builds it into the app.
- **GitHub Actions.** Third-party actions are pinned to a full commit SHA, with the version in a comment.
- **Removal.** knip reports unused dependencies in CI, and they are removed.

### Changing a ring

A pull request that moves a tool to another ring updates the tools landscape and gives the reason. Moving an adopted tool to Hold also plans its replacement. A choice that changes the architecture needs an ADR.

## Change log

| Version | Date | Change |
|---|---|---|
| 0.1 | 2026-12-05 | First draft based on D-028 to D-034. Approved by the PO through the merge of PR #1. |
| 0.2 | 2026-12-05 | Added the attributes `phase`, `measure` and `target` and their trace rules. The PO approves pull requests by merging them (D-101). |
| 0.3 | 2026-12-05 | Coverage gaps are grouped into one warning line per rule. |
| 0.4 | 2026-12-05 | Added section 12 with the rules for adding and updating dependencies and the licence allow-list, and a dependency row in section 9. Approved by the PO's merge. |
| 0.5 | 2026-12-07 | Section 10 describes `CLAUDE.md`, and section 11 points to the setup steps in the README. Approved by the PO's merge. |
| 0.6 | 2026-12-08 | Section 7 adds the handover rule from D-106: push after every commit that builds, and keep a Progress section in a draft pull request, so that any computer can resume the work. Approved by the PO's merge. |
| 0.7 | 2026-12-08 | WP-001: the commands use pnpm, `pnpm install` activates the git hooks, and section 9 lists the checks that CI runs. Section 8 requires every pull request to name its issue. Section 12 describes the licence check, the audit, Dependabot and the rule for native peers. |
| 0.8 | 2026-12-09 | WP-009: section 9 lists the check of the interface texts, and section 12 denies the agent skills that dependencies ship. |
| 0.9 | 2026-12-10 | WP-006: section 9 lists the check that no test content reaches the app's production bundles. |
| 0.10 | 2026-12-11 | Section 7: the Definition of Done includes the update of the data inventory (WP-017). |
| 0.11 | 2026-12-11 | WP-013: section 9 lists the check of the app's open-source notices, and section 12 says how to write them after a dependency changes. |
| 0.12 | 2026-12-13 | WP-010: section 12 extends `pnpm check:licences` to the production dependencies of the API, which ship in its container. |
| 0.13 | 2026-12-13 | Section 8: only one pull request is open at a time while the PO is at the computer (D-122). |
| 0.14 | 2026-12-14 | WP-013: section 12 adds the native libraries of the Android build to the licence check and the open-source notices, with `pnpm notices:native`. |
| 0.15 | 2026-12-14 | Section 12: the design skills that the PO gave come into `.claude/skills/` as reviewed copies at a fixed commit, as an exception to the rule that only the repository's own skills guide AI agents (D-128). |
| 0.16 | 2026-12-19 | Section 7: every subsystem has a flowchart, its flow is approved before its UX and its UX before its code, and the Definition of Ready asks for them (D-142, WP-101). |
| 0.17 | 2026-12-20 | Section 7: every work package and epic carries a label for its horizon: now, later, maybe or maybe not (D-147). |
| 0.18 | 2026-12-20 | Sections 7 and 8: every pull request is on the board too, beside the issue of its work (D-150). |
| 0.19 | 2026-12-21 | Section 12: an advisory that does not affect the project is ignored under `auditConfig.ignoreGhsas` in `pnpm-workspace.yaml`, where pnpm 12 keeps the exceptions, instead of with `--ignore` in the script. |
| 0.20 | 2026-12-24 | D-198: the name is Teoriproffs in place of the working name. (WP-159) |
| 0.21 | 2026-12-25 | Section 8: the release branch sets the version of the learner app too, because the settings show it (SWR-APP-321). (WP-079) |
