# Flowcharts

These charts show how Kortklar flows: one chart of the whole system, and one chart for each subsystem of the learner app (D-142). A subsystem's chart shows every case, where each choice leads, and where the flow goes on in another chart. Each chart is drawn from the code and from the [UX specification](../../06-ux/ux-specification.md), so it also shows what is missing in each of them.

The work on a subsystem goes in this order: the PO approves its flow here, then its UX, and only then is it built ([process handbook](../../01-process/process-handbook.md), section 7). A pull request that changes a flow, or builds or designs a screen, updates the charts that show it.

## The charts

| Chart | What it shows | Screens | Requirements | Work packages |
|---|---|---|---|---|
| [First start](first-start.drawio.svg) | From the moment the app opens until Home: the launch screen, the welcome tour and where the sign-in leads, at the first start and at later starts. | S29, S30 | SWR-APP-126, SWR-APP-150, SWR-APP-151 | WP-053, WP-055 |
| [Sign-in](sign-in.drawio.svg) | The email and the code, every message and problem, and where the sign-in leads: over the tour, from a lock, and from the settings, the coach or the purchase. | S02, S03, S04, S05 | SWR-APP-081, SWR-APP-082, SWR-APP-085, SWR-APP-152, SWR-APP-153, SWR-APP-156, SWR-API-009 to SWR-API-012 | WP-057, WP-058, WP-059, WP-095 |
| [Getting to know a new learner](new-learner.drawio.svg) | Once for each new account: the welcome, the five optional questions, the end, the sheet that says why S31 asks, every way out, and what the answers do not do yet. | S31 | SWR-APP-049, SWR-APP-154, SWR-APP-155, SWR-APP-157, SWR-APP-158, SWR-API-106 | WP-095 to WP-100 |
| [Home](home.drawio.svg) | What Home shows with the whole package, the free tier or nothing to study, the exam that was in progress, the locks, the notices over Home and the questions at the start. | S01, S22, S23 | SWR-APP-001, SWR-APP-017, SWR-APP-018, SWR-APP-095, SWR-APP-096, SWR-APP-100, SWR-APP-120, SWR-APP-121, SWR-APP-127, SWR-APP-144, SWR-APP-147 to SWR-APP-149, SWR-APP-152, SWR-APP-158 | WP-035, WP-060, WP-082, WP-083, WP-087, WP-088 |
| [Practice](practice.drawio.svg) | The choice of what to practise, the question, the answer with its explanation, and what opens beside them: the image, the law, the error report and the coach. | S06 to S10, S20 | SWR-APP-001 to SWR-APP-011, SWR-APP-025, SWR-APP-028, SWR-APP-053, SWR-APP-054, SWR-APP-062 to SWR-APP-066, SWR-APP-072, SWR-APP-077, SWR-APP-096, SWR-APP-097, SWR-APP-128, SWR-APP-129 | WP-007, WP-031, WP-032, WP-037, WP-061 to WP-065, WP-067 |
| [Exam](exam.drawio.svg) | The exam start with its format and time limit, the questions under time pressure, the overview and the submission, the result and the review. | S11 to S15 | SWR-APP-012, SWR-APP-013, SWR-APP-015 to SWR-APP-022, SWR-APP-035, SWR-APP-053, SWR-APP-062, SWR-APP-064, SWR-APP-096, SWR-APP-100 | WP-008, WP-068 to WP-072 |
| [Road signs](road-signs.drawio.svg) | The library of the package's road signs, and the two kinds of sign practice to its end. | S18, S19 | SWR-APP-043 to SWR-APP-046, SWR-APP-100 | WP-014, WP-074, WP-075 |
| [Progress](progress.drawio.svg) | The progress before and with the readiness estimate, the progress in each test area, and the report of an official result. | S16, S21 | SWR-APP-031 to SWR-APP-034, SWR-APP-054, SWR-APP-056 | WP-024, WP-047, WP-073, WP-081 |
| [Coach](coach.drawio.svg) | Who may ask the coach, the AI notice, the question, the API's checks and the model, every answer the coach may give, and why the coach is off. | S17 | SWR-APP-035 to SWR-APP-042, SWR-AI-009, SWR-AI-014, SWR-AI-026 | WP-016, WP-021, WP-022, WP-066 |
| [Access and purchase](access-and-purchase.drawio.svg) | Where a locked function leads, S28, and the pilot's purchase in test mode through the web checkout and Mollie, to the access that the next sync brings. | S28, W01, W02 | SWR-APP-099, SWR-APP-100, SWR-APP-152, SWR-API-033, SWR-API-036, SWR-WEB-001, SWR-WEB-002, SWR-WEB-004 to SWR-WEB-006 | WP-028, WP-029, WP-030, WP-080, WP-084 |

## How to read a chart

Each chart has a legend at its bottom. The shapes are the same in every chart:

- A white box is a screen. Its title starts with the screen's ID in the UX specification, such as S02.
- A grey box is what the app or a server does, a red box is a message or a problem, and a green box is a success.
- A yellow diamond is a choice. The labels on its arrows say which way each answer goes.
- A light blue pill is another chart. In a browser, a click on it opens that chart.
- A blue line on the left marks a note, and a red line a gap between the code and the UX specification.
- A blue label on an arrow is a button, and blue text a link, with the app's Swedish text. The app's other Swedish texts stand in quotes.

At the bottom of each screen, two labels give its status, and the IDs trace it:

| Label | Means |
|---|---|
| Built | The screen is in the app today. |
| Partly built | The screen is in the app, without all that the UX specification asks. |
| Not built | The screen is not in the app yet. Its box has a dashed red border. |
| Designed | The PO has approved its drawings in [docs/06-ux/mockups](../../06-ux/mockups/README.md). |
| Described | The UX specification describes the screen, but nobody has drawn it yet. |
| No UX | The UX specification does not describe it. |

The IDs are the screen's requirements (SWR-APP, SWR-API), the decisions behind it (D) and the work packages that build or design it (WP).

## How to edit a chart

A chart is a `.drawio.svg` file: GitHub and VS Code show it as an image, and the free draw.io editor opens it as a diagram.

1. Open [app.diagrams.net](https://app.diagrams.net) in a browser and choose the file from the computer, or open it in the draw.io desktop app or in VS Code with the extension "Draw.io Integration".
2. Edit the chart. The shapes keep their styles when copied.
3. Save it under the same name, as an editable SVG with the diagram included.

## How Claude draws a chart

Claude draws the charts from the scripts in [src](src): each chart has a spec in `src/specs/<name>.spec.js`, and `src/build.sh <name>` lays it out in Chrome with the app's font, Readex Pro, so that every text fits its box, exports it with the draw.io desktop app 32.8 and embeds the font. The font is embedded as a subset of its Latin letters, under the SIL Open Font License 1.1 (ADR-012). A chart that someone edits in draw.io gets its spec updated in the same pull request, so that the next build keeps the edit.
