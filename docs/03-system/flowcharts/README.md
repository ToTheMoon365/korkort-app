# Flowcharts

These charts show how Kortklar flows: one chart of the whole system, and one chart for each subsystem of the learner app (D-142). A subsystem's chart shows every case, where each choice leads, and where the flow goes on in another chart. Each chart is drawn from the code and from the [UX specification](../../06-ux/ux-specification.md), so it also shows what is missing in each of them.

The work on a subsystem goes in this order: the PO approves its flow here, then its UX, and only then is it built ([process handbook](../../01-process/process-handbook.md), section 7). A pull request that changes a flow, or builds or designs a screen, updates the charts that show it.

Each part of the app has a folder of its own, numbered in the order that a learner meets the parts, as the images in [docs/06-ux/mockups](../../06-ux/mockups/README.md) have. A part's folder holds its flowchart, a README with its screens, IDs and gaps, and, once its screens have their design in the app, its screen flow: the screens as the app shows them, in the order that the learner meets them. A part that has no folder yet still has its chart here as a single file.

## The charts

| Chart | What it shows | Screens | Requirements | Work packages |
|---|---|---|---|---|
| [The whole system](system.drawio.svg) | The six subsystems of ADR-001 and the services outside them: the parts of the app with links to their charts, the API's modules, the coach, the content, the web pages and the staff's tools, how they talk, and what is built, missing or left for the launch. | S01 to S31, W01 to W04 | Each subsystem's pilot requirements, counted | WP-016, WP-021, WP-028 to WP-031, WP-035, WP-036, WP-049, WP-050, WP-059, WP-089, WP-095 |
| [First start](01-first-start/README.md) | From the moment the app opens until Home: the launch screen, the welcome tour and where the sign-in leads, at the first start and at later starts. The folder has the [flowchart](01-first-start/flowchart.drawio.svg) and the [screen flow](01-first-start/screen-flow.drawio.svg). | S29, S30 | SWR-APP-126, SWR-APP-150, SWR-APP-151 | WP-053, WP-055 |
| [Sign-in](sign-in.drawio.svg) | The email and the code, every message and problem, and where the sign-in leads: over the tour, from a lock, and from the settings, the coach or the purchase. | S02, S03, S04, S05 | SWR-APP-081, SWR-APP-082, SWR-APP-085, SWR-APP-152, SWR-APP-153, SWR-APP-156, SWR-API-009 to SWR-API-012 | WP-057, WP-058, WP-059, WP-095 |
| [Getting to know a new learner](new-learner.drawio.svg) | Once for each new account: the welcome, the five optional questions, the end, the sheet that says why S31 asks, every way out, and what the answers do not do yet. | S31 | SWR-APP-049, SWR-APP-154, SWR-APP-155, SWR-APP-157, SWR-APP-158, SWR-API-106 | WP-095 to WP-100 |
| [Home](home.drawio.svg) | What Home shows with the whole package, the free tier or nothing to study, the exam that was in progress, the locks, the notices over Home and the questions at the start. | S01, S22, S23 | SWR-APP-001, SWR-APP-017, SWR-APP-018, SWR-APP-095, SWR-APP-096, SWR-APP-100, SWR-APP-120, SWR-APP-121, SWR-APP-127, SWR-APP-144, SWR-APP-147 to SWR-APP-149, SWR-APP-152, SWR-APP-158 | WP-035, WP-060, WP-082, WP-083, WP-087, WP-088 |
| [Practice](practice.drawio.svg) | The choice of what to practise, the question, the answer with its explanation, and what opens beside them: the image, the law, the error report and the coach. | S06 to S10, S20 | SWR-APP-001 to SWR-APP-011, SWR-APP-025, SWR-APP-028, SWR-APP-053, SWR-APP-054, SWR-APP-062 to SWR-APP-066, SWR-APP-072, SWR-APP-077, SWR-APP-096, SWR-APP-097, SWR-APP-128, SWR-APP-129 | WP-007, WP-031, WP-032, WP-037, WP-061 to WP-065, WP-067 |
| [Exam](exam.drawio.svg) | The exam start with its format and time limit, the questions under time pressure, the overview and the submission, the result and the review. | S11 to S15 | SWR-APP-012, SWR-APP-013, SWR-APP-015 to SWR-APP-022, SWR-APP-035, SWR-APP-053, SWR-APP-062, SWR-APP-064, SWR-APP-096, SWR-APP-100 | WP-008, WP-068 to WP-072 |
| [Road signs](road-signs.drawio.svg) | The library of the package's road signs, and the two kinds of sign practice to its end. | S18, S19 | SWR-APP-043 to SWR-APP-046, SWR-APP-100 | WP-014, WP-074, WP-075 |
| [Progress](progress.drawio.svg) | The progress before and with the readiness estimate, the progress in each test area, and the report of an official result. | S16, S21 | SWR-APP-031 to SWR-APP-034, SWR-APP-054, SWR-APP-056 | WP-024, WP-047, WP-073, WP-081 |
| [Coach](coach.drawio.svg) | Who may ask the coach, the AI notice, the question, the API's checks and the model, every answer the coach may give, and why the coach is off. | S17 | SWR-APP-035 to SWR-APP-042, SWR-AI-009, SWR-AI-014, SWR-AI-026 | WP-016, WP-021, WP-022, WP-066 |
| [Access and purchase](access-and-purchase.drawio.svg) | Where a locked function leads, S28, and the pilot's purchase in test mode through the web checkout and Mollie, to the access that the next sync brings. | S28, W01, W02 | SWR-APP-099, SWR-APP-100, SWR-APP-152, SWR-API-033, SWR-API-036, SWR-WEB-001, SWR-WEB-002, SWR-WEB-004 to SWR-WEB-006 | WP-028, WP-029, WP-030, WP-080, WP-084 |
| [Settings](settings.drawio.svg) | The settings and what each one changes, the account with the change of the email address, the legal texts and the open-source notices, and what the UX specification asks that the app does not have yet. | S24 to S27 | SWR-APP-049, SWR-APP-058, SWR-APP-060, SWR-APP-062, SWR-APP-067, SWR-APP-074, SWR-APP-082, SWR-APP-083, SWR-APP-088, SWR-APP-142, SWR-APP-145, SWR-APP-146, SWR-APP-157, SWR-API-068 | WP-033, WP-052, WP-076 to WP-079 |

## What is missing

This list gathers the gaps that the charts show, as of 2026-12-19. A requirement counts as built when its status is implemented or verified.

### Not built yet

| Where | What | IDs |
|---|---|---|
| Sign-in | S05, the restore after the sign-in on a phone without the learner's data. | WP-059 |
| Sign-in, S31 | The new learner's answers with the account, so that another phone gets them and greets the learner by name. | SWR-API-106, SWR-API-108, WP-095 |
| S31, Settings | Changing the answers of S31 in the settings. | SWR-APP-049, SWR-APP-157 |
| Home | Home built from the answers of S31: the name, the picture, the days to the test and the first step. | SWR-APP-158 |
| Practice | Read-aloud in Somali. | SWR-APP-066, SWR-API-008, SWR-CMS-016 to SWR-CMS-020, WP-031 |
| Practice, First start | The time to the next question and the cold start are not measured yet. | SWR-APP-126, SWR-APP-128 |
| Settings | The appearance: system, light or dark, with the contrast in both. | SWR-APP-074, SWR-APP-075, WP-033, WP-052 |
| Coach | The quality and safety gate, without which the running API keeps the coach off. | SWR-AI-007, SWR-AI-015 to SWR-AI-017, SWR-AI-019 to SWR-AI-021, WP-016, WP-021 |
| Access and purchase | Payments in the running API, which has no Mollie keys. | WP-028 |
| Access and purchase | The web pages W01 to W04. | SWR-WEB-001 to SWR-WEB-006, SWR-WEB-014 to SWR-WEB-018, SWR-WEB-020, WP-029, WP-030, WP-084 |
| The whole system | The car B question bank and its free tier. | SWR-CMS-052, SWR-CMS-054, WP-049, WP-089 |
| The whole system | The pilot package, its release approval, the checks on every pull request and the withdrawal of a question. | SWR-CMS-030, SWR-CMS-034, SWR-CMS-035, SWR-CMS-037 |
| The whole system | The pilot exit report and its measures. | SWR-ADM-012, SWR-API-071, WP-035 |
| The whole system | The security baseline: the EU hosting and the encryption checked, the data inventory, and two-factor authentication and an access log for the staff. | SWR-API-080 to SWR-API-082, SWR-API-086 to SWR-API-090, WP-036 |
| The whole system | The free plans of the pilot's services, and the pilot's APK. | SWR-API-092, SWR-APP-135, WP-012 |

### In the code, but not in the UX specification

| Where | What the app does |
|---|---|
| First start | The tour counts as seen as soon as the sign-in opens, so a learner who closes the app during the sign-in gets Home without an account at the next start. |
| Home, Exam | S01 with the free tier, and the free exam of the free tier (SWR-APP-096, WP-087). The UX specification lists the free tier only for the launch. |
| Home | An ended access shows as a dialog over any screen, where the UX specification asks for a notice (C25) on Home. An exam in progress goes on at once, with no notice. |
| Settings | "Andra språk", the secondary language (SWR-APP-145, D-117), which the UX specification does not list on S24. |

### In the UX specification, but not in the code

| Where | What the UX specification asks |
|---|---|
| Practice | A proposal: the number of the question, such as "Fråga 4", where the app shows the counts, and the explanations of the options not chosen. |
| Exam | Practice from the result, S14. The app offers "Gå igenom provet" and "Klar". |
| Road signs | A page for each sign, and a search by name. The app shows every sign with its meaning in one list. |
| Progress | A proposal: S21 also from the settings. The app opens it only from S16. |
| Settings | The version of the app under "Om appen". |

### Not decided yet

| Where | What |
|---|---|
| Home | The navigation, a hub or tabs, and a summary of the progress on Home. |
| Home | The five reasons of S23, which the PO has not confirmed (UX specification, section 15). |

### Described, but not designed

Only S02 to S04, S29, S30 and S31 have drawings that the PO has approved. The other screens of the pilot, S01 and S05 to S28, and the web pages W01 to W04 are described in the UX specification but not drawn yet. The work packages WP-059 to WP-084 design them, one screen in each pull request (D-128).

### The status lags the code

SWR-APP-154 to SWR-APP-156 (S31), SWR-API-009 (the email codes) and SWR-API-107 (D-140) have code and tests, but their status still says approved, and so do their test cases TC-APP-121, TC-APP-122 and TC-API-063. TC-API-008, which verifies SWR-API-009, has passed. The chart of the whole system counts them as not built. A `req/` pull request with the PO's approval moves them on.

### The UX specification is out of date

- Section 6, the column "Built today": S06, S07, S09, S16, S18, S19, S20 and S21 are built, S01 is more than a basic start screen, and S05 belongs to WP-059, since WP-026 closed without it.
- Section 13: the app uses Readex Pro (ADR-012), not the system font.

## How to read a chart

Each chart has a legend at its bottom. The shapes are the same in every chart:

- A white box is a screen. Its title starts with the screen's ID in the UX specification, such as S02.
- A grey box is what the app or a server does, a red box is a message or a problem, and a green box is a success.
- A yellow diamond is a choice. The labels on its arrows say which way each answer goes.
- A light blue pill is another chart. In a browser, a click on it opens that chart.
- In the chart of the whole system, a white box with a coloured border is a subsystem with a chart of its own, which a click opens. A grey dashed box is a service outside Kortklar, and a dotted blue arrow carries data between two parts.
- A blue line on the left marks a note, and a red line a gap between the code and the UX specification.
- A blue label on an arrow is a button, and blue text a link, with the app's Swedish text. The app's other Swedish texts stand in quotes.
- In a screen flow, the screens are the approved screenshots of the app, a blue frame on a screen marks where the learner taps, and a grey area holds the pages of one screen with its status and IDs. In a browser, a click on a screen opens its picture.

At the bottom of each screen, two labels give its status, and the IDs trace it:

| Label | Means |
|---|---|
| Built | The screen is in the app today. |
| Partly built | The screen is in the app, without all that the UX specification asks. |
| Not built | The screen is not in the app yet. Its box has a dashed red border. |
| Designed | The PO has approved its drawings in [docs/06-ux/mockups](../../06-ux/mockups/README.md). |
| Described | The UX specification describes the screen, but nobody has drawn it yet. |
| No UX | The UX specification does not describe it. |
| Launch | It is planned for the launch, after the pilot. Its box has a dashed grey border. |

The IDs are the screen's requirements (SWR-APP, SWR-API, SWR-AI, SWR-CMS, SWR-ADM and SWR-WEB), the decisions behind it (D) and the work packages that build or design it (WP).

## How to edit a chart

A chart is a `.drawio.svg` file: GitHub and VS Code show it as an image, and the free draw.io editor opens it as a diagram.

1. Open [app.diagrams.net](https://app.diagrams.net) in a browser and choose the file from the computer, or open it in the draw.io desktop app or in VS Code with the extension "Draw.io Integration".
2. Edit the chart. The shapes keep their styles when copied.
3. Save it under the same name, as an editable SVG with the diagram included.

## How Claude draws a chart

Claude draws the charts from the scripts in [src](src): each chart has a spec at the same place under `src/specs`, such as `src/specs/01-first-start/flowchart.spec.js` for `01-first-start/flowchart.drawio.svg`, and `src/build.sh <name>` lays it out in Chrome with the app's font, Readex Pro, so that every text fits its box, exports it with the draw.io desktop app 32.8 and embeds the font. `src/build.sh 01-first-start` draws all the charts of a part. A screen flow takes its screens from the part's folder in docs/06-ux/mockups and keeps them in the chart as WebP pictures at twice their size on the page. The font is embedded as a subset of its Latin letters, under the SIL Open Font License 1.1 (ADR-012). A chart that someone edits in draw.io gets its spec updated in the same pull request, so that the next build keeps the edit.
