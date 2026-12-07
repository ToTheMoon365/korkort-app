# Kortklar (working name)

Theory practice for driving licences and other licences with theory tests. iOS and Android first, with the goal of competing in Sweden and across the Nordics.

## Status

Iteration 0 (inception) is complete, and all questions in [questions-iteration-0.md](docs/00-inception/questions-iteration-0.md) are answered. The Product Owner's answers are recorded as decisions in the [decision log](docs/decisions/decision-log.md), and the process handbook is approved. The requirements are baselined: the stakeholder requirements (StRS), the system requirements (SyRS), the 356 software requirements (SRS) and the [test plan](docs/05-test/test-plan.md) with 216 test cases. The architecture and technology choices are recorded in ADR-001 to ADR-009 and in the [tools landscape](docs/decisions/tools-landscape.md). The backlog is in GitHub issues and on the project board. The next step is WP-001, the repository skeleton and CI.

## Language

All project documentation, requirements, code and commits are in English (D-029, D-100), so that any English-speaking developer can take over. App texts are written in the supported languages. Store names and quotes from Swedish sources stay in the original language.

## Getting started

Requires git and Node 22 or later. Working with Claude Code also needs the GitHub CLI.

```sh
git clone https://github.com/ToTheMoon365/korkort-app.git korkort-app
cd korkort-app
npm run setup        # enables the git hooks in .githooks
npm run trace        # checks requirements traceability
```

To work with Claude Code, sign in to the GitHub CLI with access to the project board (`gh auth login --scopes project`). Start Claude Code in the repository folder, so that it loads [CLAUDE.md](CLAUDE.md) and the skills in `.claude/skills/`.

## Demo of a release

Every release branch `release/RBnnn` shall always build and demo from a clean clone:

```sh
git switch release/RB001
npm ci
npm run demo
```

The app does not exist yet. The `demo` command is added with the first work package that contains code, and CI makes sure it works on every release branch.

## Folder structure

| Path | Contents |
|---|---|
| [docs/00-inception/](docs/00-inception/) | Market analysis, questions to the Product Owner, name proposals, competitor deep dive |
| [docs/01-process/](docs/01-process/) | The process handbook: requirements, development, test, git and AI agents |
| [docs/02-stakeholder/](docs/02-stakeholder/) | Business goals (BG) and stakeholder requirements (STK) |
| [docs/03-system/](docs/03-system/) | System requirements (SYS) |
| [docs/04-software/](docs/04-software/) | Software requirements per subsystem (SWR) |
| [docs/05-test/](docs/05-test/) | Test plan and test cases (TC) |
| [docs/decisions/](docs/decisions/) | Decision log, architecture decision records (ADR) and the [tools landscape](docs/decisions/tools-landscape.md) |
| [tools/](tools/) | Traceability check and git checks without external dependencies |
| [.claude/skills/](.claude/skills/) | Skills that monitor the requirements, development and git processes |
| [CLAUDE.md](CLAUDE.md) | Guidance for Claude Code sessions: roles, hard rules and where things are |
| [.github/](.github/) | CI and the pull request template |

## Way of working

Everything is described in the [process handbook](docs/01-process/process-handbook.md). In short:

- Requirements follow the chain BG, STK, SYS, SWR and TC. Every requirement has a unique ID and a parent, and `npm run trace` checks the chain locally and in CI.
- Work flows continuously in epics (EP) that are broken down into work packages (WP). The Product Owner decides what ships.
- `main` is protected. Work happens on short branches such as `feat/WP-012-exam-timer` and is squash-merged after review.
- Commits follow Conventional Commits. The types feat, fix, req, perf, refactor and test require a `Refs:` line with a requirement, work package or decision.
- Languages, libraries and tools are listed in the [tools landscape](docs/decisions/tools-landscape.md). A new dependency follows section 12 of the process handbook.
- Competitor material and screenshots go only in `.research/`, which git ignores, and are never committed.

| Command | Does |
|---|---|
| `npm run trace` | Checks traceability |
| `npm run trace:matrix` | Writes the traceability matrix to build/ |
| `npm run check:branch -- <name>` | Checks a branch name |
| `npm run check:commits -- <from>..<to>` | Checks the commits in a range |
