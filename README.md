# Teoriproffs

Theory practice for driving licences and other licences with theory tests. iOS and Android first, with the goal of competing in Sweden and across the Nordics.

## Status

Iteration 0 (inception) is complete, and all questions in [questions-iteration-0.md](docs/00-inception/questions-iteration-0.md) are answered. The Product Owner's answers are recorded as decisions in the [decision log](docs/decisions/decision-log.md), and the process handbook is approved. The requirements are baselined: the stakeholder requirements (StRS), the system requirements (SyRS), the 359 software requirements (SRS) and the [test plan](docs/05-test/test-plan.md) with 219 test cases. The architecture and technology choices are recorded in ADR-001 to ADR-009 and in the [tools landscape](docs/decisions/tools-landscape.md). The backlog is in GitHub issues and on the project board. Development has started with WP-001, the repository skeleton and CI, and the board shows the work in progress.

## Language

All project documentation, requirements, code and commits are in English (D-029, D-100), so that any English-speaking developer can take over. App texts are written in the supported languages. Store names and quotes from Swedish sources stay in the original language.

## Getting started

Requires git, Node.js 26 and pnpm 12 on macOS, Windows or Linux. Working with Claude Code also needs the GitHub CLI.

1. Install Node.js 26. The file `.node-version` names the version, and version managers read it. With [fnm](https://github.com/Schniz/fnm), run `fnm install` and `fnm use` in the repository folder.
2. Install Corepack, which Node.js no longer includes from version 25, and let it provide the pnpm version that `package.json` pins. On Windows with Node.js in Program Files, run these in a terminal opened as administrator.

   ```sh
   npm install --global corepack
   corepack enable pnpm
   ```

3. Clone the repository and install. The install also activates the git hooks in `.githooks/`.

   ```sh
   git clone https://github.com/ToTheMoon365/teoriproffs.git teoriproffs
   cd teoriproffs
   pnpm install
   pnpm check
   ```

`pnpm check` runs every check that the Build job in CI runs. It takes about a minute.

To work with Claude Code, sign in to the GitHub CLI with access to the project board (`gh auth login --scopes project`). Start Claude Code in the repository folder, so that it loads [CLAUDE.md](CLAUDE.md) and the skills in `.claude/skills/`.

## Demo of a release

Every release branch `release/RBnnn` shall always build and demo from a clean clone:

```sh
git switch release/RB001
pnpm install --frozen-lockfile
pnpm demo
```

`pnpm demo` starts the learner app in the Expo development server. Scan the QR code with Expo Go for SDK 58 on a phone, or press `a` for an Android emulator or `i` for the iOS simulator. The app starts in the phone's language when it is Swedish, English, Arabic or Somali, and in Swedish otherwise. The gear on Home opens the settings. They switch the language, and with Arabic every screen reads from right to left. At their foot they show the privacy notice and the terms of use, and list the open-source software in the app with the licence text of each package. The privacy notice and the terms name the controller of the pilot's personal data, whose name and address the build takes from `EXPO_PUBLIC_CONTROLLER_NAME` and `EXPO_PUBLIC_CONTROLLER_EMAIL`. Put both in `apps/learner/.env.local`, which git ignores, or in the environment of the pilot's build. Without them, the texts say that the information is missing. Without `TEORIPROFFS_API_URL`, the app works without an account, and a development build answers the sign-in with a test server inside the app, so that it can be tried on a phone (D-137): any address gets a code, the code 123456 signs in, 000000 is blocked, 111111 gets no answer and every other code is wrong. Sign out in the settings to try it again. With the address of an API, for example `http://192.168.1.20:8080` for one that runs on a computer in the local network, the app signs in and syncs with it, and with an https address it also loads its updates from it ([tools/admin](tools/admin/README.md#updates-of-the-app)). Without an account, the app has the free version of the package, with its free practice questions and its free exam, and shows the rest of the package locked. A lock says what is behind it and leads to the offer of Hela vägen, the paid version. With the test server, any account can buy Hela vägen there without money, and choose how the purchase ends: paid, cancelled, declined, waiting for approval or without a connection. The accounts haidar@test.se, saif@test.se and test_tp@test.se have Hela vägen from the start. With the address of an API, the offer can be read, and it says that the purchase is not open yet (D-145). The first row of the settings says whether the account has the free version or Hela vägen, and until which day. Köp och kvitton has the receipt of each purchase, and Ladda ner kvitto makes a PDF of it.

With haidar@test.se, the settings of a development build end with Test och utveckling, which no release contains and `pnpm check:licences` looks for. From there the whole app can be tested without waiting and without paying: switch between Gratis and Köpt, make up a purchase with its receipt, jump to six moments from the first start to the day after the test, change the day, the content and the answer of the update server, and try the app without a connection. A small tag on Home says what is changed, and leads back. Nollställ appen deletes everything on the phone, for every account.

The start screen leads to practice. Choose all test areas, one test area or your mistakes, then select an option and answer. The app marks your answer as right or wrong, shows the correct option, explains the option you chose and lists the legal basis. Tap a reference to read the wording of the provision, also in flight mode. A session of your mistakes ends when you have answered each of them right.

At its first start, the development build installs two releases in the app's local store, so that the app has content before the first real release exists. The first is a preview of the car B questions in [content/se-b](content/README.md), drafts included, and the app studies it first. The questions are in Swedish only and cover all five test areas. The second is a release of the synthetic [test package](packages/test-package/README.md), which the automated tests use. A production build carries neither, and `pnpm check:licences` fails if it does.

The start screen also leads to Teorikunskap, Teoriproffs' own book: the test areas as chapters, each with its moments from the course plan and the state of each moment. In the preview, four moments have a lesson and a check so far: Grundregler och polisens anvisningar, Förarplatsen, reglage och varningslampor, Varningsmärken, and Väjningsplikt och högerregeln. The others say that their lesson comes soon. Read a lesson to its end, which opens its check, tap a source to read its provision, and take the check: its end shows the moment's new state, which Teorikunskap then shows too. A tap on the symbol of a state says what it means, and lists the questions to practise. The test package has made-up texts only, so choose Bil B under Innehåll in Test och utveckling if these lessons are missing.

The start screen also leads to an exam simulation. The app shows the exam format: 70 questions, of which 65 count, a pass mark of 52, and 50 minutes, or an extended 75 or 90. For a shorter exam, choose Testpaketet under Innehåll in Test och utveckling: 12 questions, of which 10 count, a pass mark of 8, and 10 minutes. During the exam the time left counts down on every screen, no answer is marked right or wrong, and the overview leads to any question. The back action switches between the question and the overview, so the exam ends only when you submit it or the time runs out, also if you close the app in the meantime. The result shows pass or fail, the score, the pass mark and each test area, and the review goes through every question with its explanation.

## Folder structure

| Path | Contents |
|---|---|
| [docs/00-inception/](docs/00-inception/) | Market analysis, questions to the Product Owner, name proposals, competitor deep dive |
| [docs/01-process/](docs/01-process/) | The process handbook: requirements, development, test, git and AI agents |
| [docs/02-stakeholder/](docs/02-stakeholder/) | Business goals (BG) and stakeholder requirements (STK) |
| [docs/03-system/](docs/03-system/) | System requirements (SYS) |
| [docs/04-software/](docs/04-software/) | Software requirements per subsystem (SWR) |
| [docs/05-test/](docs/05-test/) | Test plan and test cases (TC) |
| [docs/06-ux/](docs/06-ux/) | The UX specification: the screens, flows and components of the app and the web pages, for a designer |
| [docs/07-pilot/](docs/07-pilot/) | The pilot's guides for testers, in Swedish: the [installation guide](docs/07-pilot/installation.md) |
| [docs/decisions/](docs/decisions/) | Decision log, architecture decision records (ADR), the [tools landscape](docs/decisions/tools-landscape.md), the [risk register](docs/decisions/risk-register.md) and the [data inventory](docs/decisions/data-inventory.md) |
| [apps/learner/](apps/learner/) | The learner app: Expo, React Native and Expo Router |
| [packages/core/](packages/core/) | The shared domain core: exam assembly, scoring, mastery and adaptive practice |
| [packages/coach/](packages/coach/) | The core of the AI gateway: the coach question check, the grounded model request, the answer events, the daily limit and the cost cap |
| [packages/content-schema/](packages/content-schema/) | The content schema, the content checks and the release build, with the content file format |
| [packages/local-store/](packages/local-store/) | The learner's local store on the device: the installed content releases and the answer events in SQLite |
| [packages/test-package/](packages/test-package/) | The synthetic test package of the test plan, for the tests of every subsystem. It is never shipped. |
| [content/](content/README.md) | The study content: the car B package for Sweden, and how a question is written, checked and recorded |
| [services/api/](services/api/) | The API: invitations, sign-in and the learner's data |
| [tools/](tools/) | Traceability, git and dependency checks, the content build, the evaluation of the coach and the admin scripts of the pilot |
| [.claude/skills/](.claude/skills/) | Skills that monitor the requirements, development and git processes |
| [CLAUDE.md](CLAUDE.md) | Guidance for Claude Code sessions: roles, hard rules and where things are |
| [.github/](.github/) | CI, Dependabot and the pull request template |

## Way of working

Everything is described in the [process handbook](docs/01-process/process-handbook.md). In short:

- Requirements follow the chain BG, STK, SYS, SWR and TC. Every requirement has a unique ID and a parent, and `pnpm trace` checks the chain locally and in CI.
- Work flows continuously in epics (EP) that are broken down into work packages (WP). The Product Owner decides what ships.
- `main` is protected. Work happens on short branches such as `feat/WP-012-exam-timer` and is squash-merged after review.
- Commits follow Conventional Commits. The types feat, fix, req, perf, refactor and test require a `Refs:` line with a requirement, work package or decision.
- Languages, libraries and tools are listed in the [tools landscape](docs/decisions/tools-landscape.md). A new dependency follows section 12 of the process handbook.
- Competitor material and screenshots go only in `.research/`, which git ignores, and are never committed.

| Command | Does |
|---|---|
| `pnpm demo` | Starts the learner app in the Expo development server |
| `pnpm check` | Runs every check of the Build job in CI |
| `pnpm lint` | Runs ESLint and checks the formatting |
| `pnpm format` | Formats the files with Prettier |
| `pnpm typecheck` | Type checks every package |
| `pnpm test` | Runs the tests: Vitest, and Jest for the app |
| `pnpm knip` | Finds unused files, exports and dependencies |
| `pnpm check:texts` | Fails when an interface text of the app lacks a translation or a plural form (SWR-APP-059) |
| `pnpm check:trackers` | Fails on advertising and tracking libraries in the app (SWR-APP-140) |
| `pnpm check:licences` | Bundles the app for production, and fails when a package that ships in the app or in the API's container, or a native library of the Android build, has a licence outside the allow-list, when the app's open-source notices do not match the packages that ship, when the native libraries were listed from other npm packages with native code, or when test content or the preview of the drafts ships |
| `pnpm notices` | Writes the open-source notices that the app shows, after a dependency of the app changes ([tools/deps/licence-texts](tools/deps/licence-texts/README.md)) |
| `pnpm notices:native` | Lists the native libraries of the Android build with their licence texts, when the licence check asks for it. It needs Java 17 and the Android SDK ([tools/deps/licence-texts](tools/deps/licence-texts/README.md)) |
| `pnpm check:audit` | Fails on high or critical security advisories |
| `pnpm simulate:plan` | Runs the analysis of the plan before each delivery: 1,000 simulated learners at each level follow Din plan, and it prints the report of TC-APP-146 and fails when fewer than 9 in 10 of those whose test is 21 days or more ahead are provklar on the test day. It takes about 8 minutes |
| `pnpm content:release <folder> --archive <folder>` | Checks a package folder and builds its next content release, with the review sample |
| `pnpm admin` | The business owner's admin scripts for invitations and the ending of access in the pilot ([tools/admin](tools/admin/README.md)) |
| `pnpm content:dev-release` | Builds the two releases that the development build of the app installs, after a change to the test package or to `content/se-b`: the release of the test package and the preview of the car B content |
| `pnpm content:sign <eps> <svg>` | Turns a road sign file from Transportstyrelsen into the SVG picture that the app shows, as [content/README.md](content/README.md) describes |
| `pnpm trace` | Checks traceability |
| `pnpm trace:matrix` | Writes the traceability matrix to build/ |
| `pnpm check:branch <name>` | Checks a branch name |
| `pnpm check:commits <from>..<to>` | Checks the commits in a range |
