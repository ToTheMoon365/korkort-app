# CLAUDE.md

This file guides Claude Code sessions in this repository. The rules live in the [process handbook](docs/01-process/process-handbook.md) and the [decision log](docs/decisions/decision-log.md). This file sums them up and says where things are.

Claude's local memory may be missing or out of date, for example on a new machine. The repository, the issues and the board on GitHub are the source of truth for the state of the project. To resume work, open the card in In progress and read the Progress section of its draft pull request (D-106).

## Roles

- The Product Owner (PO) sets the goals, decides what ships and approves every pull request by merging it (D-101).
- Claude is the senior systems engineer, developer and tester. Claude makes the technical decisions and records them as ADRs or decisions with a short reason. Ask the PO only about product scope, priorities, money, the legal entity and the go or no-go of a release.
- Claude never merges a pull request and never pushes to `main` or `release/*`.

## Language

- Talk with the PO in Swedish (D-029).
- Write everything in the repository in English: documents, requirements, code, comments, commits, pull requests and issues (D-100).

## Hard rules

- Never copy or paraphrase questions or texts from competitors. Raw competitor material goes only in `.research/`, which git ignores. Laws, regulations and official syllabi may be used.
- When you look at a competitor's product, only look. Never send messages, change settings, save forms, challenge other users or buy anything, and start a test only when the PO allows it.
- Never commit secrets, `.env` files or personal data.
- Any cost needs the PO's approval first (D-039). The live AI model is called only within the monthly cap and after the quality gate (D-042, D-105, ADR-005).
- Requirement and test case IDs are fixed. Add new IDs at the end, and never renumber or reuse an ID.

## Where things are

| What | Where |
|---|---|
| Process: roles, requirements, workflow, git, checks and dependencies | [docs/01-process/process-handbook.md](docs/01-process/process-handbook.md) |
| Decisions, ADRs, the tools landscape, the risk register and the data inventory | [docs/decisions/](docs/decisions/) |
| Requirements: StRS, SyRS and SRS | [docs/02-stakeholder/](docs/02-stakeholder/), [docs/03-system/](docs/03-system/), [docs/04-software/](docs/04-software/) |
| Test plan and test cases | [docs/05-test/](docs/05-test/) |
| Flowcharts of every subsystem and the whole system, from the code and the UX (D-142) | [docs/03-system/flowcharts/](docs/03-system/flowcharts/README.md) |
| UX specification: screens, flows and components for a designer | [docs/06-ux/ux-specification.md](docs/06-ux/ux-specification.md) |
| Epics (EP-nnn) and work packages (WP-nnn) | GitHub issues with the labels `epic` and `work package` |
| Board with the columns Backlog, Ready, In progress, Review and Done | https://github.com/users/ToTheMoon365/projects/1 |

The skills in `.claude/skills/` apply the process: `requirements-process`, `development-process` and `git-process`.

## How a work package flows

1. Take the top work package in Ready and check the Definition of Ready (handbook, section 7). The flowchart of the subsystem comes first, then the UX, then the code (D-142).
2. Move its card to In progress and create a branch such as `feat/WP-012-exam-timer`.
3. Commit in small steps with Conventional Commits and a `Refs` trailer (handbook, section 8). Run the checks below, and push after every commit that builds.
4. After the first commit, open a draft pull request with the template, and write `Closes #n` with the issue number so that the merge closes it. CI fails a pull request that names no issue. Keep its Progress section current, so that any computer can resume the work (handbook, section 7). While the PO is at the computer, keep only one pull request open, and open the next after the PO has merged it (D-122). Add the pull request to the board too, with the status In progress, so that the PO can follow the whole flow on the phone (D-150).
5. When the Definition of Done passes, remove the Progress section, mark the pull request ready and move its card and the pull request to Review.
6. The PO merges, and the board moves the card to Done.

New issues and pull requests are not added to the board automatically. Add each one with `gh project item-add 1 --owner ToTheMoon365 --url <url>`. The GitHub CLI needs the `project` scope for this. Give each work package and epic one horizon label: `pilot` (now), `launch` or `later` (later), `maybe` or `maybe not` (D-147). Every idea gets an issue, also one that nobody will build yet.

## Checks

The tools need Node.js 26 and pnpm 12; the README says how to install them. `pnpm install` also activates the git hooks.

| Command | Does |
|---|---|
| `pnpm check` | Runs every check of the Build job: lint, type check, tests, knip, trackers, licences and audit. |
| `pnpm trace` | Checks the traceability chain. |
| `pnpm check:branch <name>` | Checks a branch name. |
| `pnpm check:commits origin/main..HEAD` | Checks the commit messages on a branch. |
| `pnpm demo` | Starts the learner app in Expo. |

CI runs the process checks and a secret scan as "Process checks", and the checks of `pnpm check` as "Build". Both must pass, and the branch must be up to date with `main`, before the PO can merge. A pull request that changes only documents skips "Build".
