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

## Where the code is

The repository is a pnpm workspace with one app, one service, the shared packages and the tools. Look here before you search.

| What | Where |
|---|---|
| The domain rules without a user interface: the exam's assembly, mastery, spaced repetition, readiness, study time and the plan's engine (`plan.ts`: `nextStep`, `sessionPlan` and `dailyGoal`) | `packages/core/src/` |
| The store on the device in SQLite: the content releases, the answers, the checks, the exams, the study time, the saved questions, the purchases and the outbox of the sync | `packages/local-store/src/` |
| The content schema and its checks, for the content build, the API and the app | `packages/content-schema/src/` |
| The engine of the simulator without a picture: the crossing, who drives first by the rules, and how everyone drives (ADR-013) | `packages/simulator/src/` |
| The AI coach's gateway: the question check, the grounded request, the limits and the cost cap | `packages/coach/src/` |
| The synthetic test package: 90 questions and 9 moments in 3 test areas, and 9 traffic situations | `packages/test-package/`, in the app's development build as `apps/learner/src/dev/test-release.json` |
| The API: accounts, entitlements, the sync, the content releases, the payments and the AI gateway | `services/api/src/` |
| The content of car B in Sweden | `content/se-b/` |
| The tools behind the `pnpm` scripts: the trace, the git checks, the texts, the licences and trackers, the content build, the admin commands and the AI evaluation | `tools/` |
| The sources of the mockups by part, which headless Chrome renders | `docs/06-ux/mockups/src/`, with the command in `docs/06-ux/mockups/README.md` |
| The specs of the flowcharts, which `docs/03-system/flowcharts/src/build.sh` draws | `docs/03-system/flowcharts/src/specs/` |

The learner app, `apps/learner`, runs on Expo Router:

| What | Where |
|---|---|
| The routes. Each route file only exports its screen, and `app/_layout.tsx` holds the providers | `app/` |
| The screens | `src/screens/<Name>Screen.tsx` |
| The tests of the screens, through the app's router and store with the test package, and their helpers | `src/screens/*.test.tsx` and `src/test/` |
| The design tokens and the shared components, such as `AppText`, `Button`, `Sheet` (C31), `Icon` and `fit` | `src/design/` |
| The interface texts in Swedish, English, Arabic and Somali. `pnpm check:texts` needs every key and plural form in all four | `src/i18n/texts/` |
| Home: the head, the doors and the road | `src/home/` |
| Din plan (S32): the facts from the store, what the page shows, and its cards and sheets | `src/plan/`, with `planFacts.ts` and `planView.ts` |
| Teorikunskap: the chapters, the lessons, the checks and the states of the moments | `src/book/`, and the screens `BookScreen`, `LessonScreen` and `CheckScreen` |
| Vägmärken: the page of the groups, a group, a sign in its sheet, the search and the rounds of practice | `src/signs/`, and the screens `SignsScreen`, `SignGroupScreen`, `SignSearchScreen` and `SignRoundScreen` |
| Practice, the exam and the progress | `src/practice/`, `src/exam/` and `src/progress/` |
| The locks, and Hela vägen with its offer and its purchase | `src/access/` and `src/purchase/` |
| The settings (S24 to S27), and the purchases with their receipts (S51) | `src/settings/` and `src/receipts/`, and the screens `SettingsScreen`, `ChangeEmailScreen`, `LegalScreen`, `OpenSourceScreen` and `ReceiptsScreen` |
| The settings of a tester (S50) for `haidar@test.se`, and the test server of the development build with its accounts and its purchases. No release contains them | `src/tester/` |
| The new learner's questions and the welcome tour | `src/newLearner/` and `src/welcome/` |
| The account, the sign-in and the sync | `src/account/`, `src/signIn/` and `src/sync/` |

The app's tests run on Jest: `pnpm exec jest <file>` in `apps/learner`. The packages, the API and the tools test with Vitest: `pnpm exec vitest run <file>` at the root.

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
