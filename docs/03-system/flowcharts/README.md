# Flowcharts

These charts show how Teoriproffs flows as the app is today: one chart of the whole system, and one chart for each part of the learner app (D-142, D-143). A part's chart shows every case, where each choice leads, and where the flow goes on in another chart. Each chart is drawn from the code, with the screen IDs of the [UX specification](../../06-ux/ux-specification.md). What the app does not have yet is not in the charts, but in the list [Not in the app yet](#not-in-the-app-yet).

The work on a part goes in this order: the PO approves its flow, then its UX, and only then is it built ([process handbook](../../01-process/process-handbook.md), section 7). The flow and the UX of a change are drawn on the branch of its work package, and they reach `main` with the code, so that the charts on `main` always show the app as it is (D-143). A pull request that changes a flow, or builds or designs a screen, updates the charts that show it.

Each part of the app has a folder of its own, numbered in the order that a learner meets the parts, as the images in [docs/06-ux/mockups](../../06-ux/mockups/README.md) have. A part's folder holds its flowchart and a README with its screens and IDs. When the part's screens are built with their design, the folder also holds its screen flow: the screens as the app shows them, in the order that the learner meets them. The chart of the whole system stays at the top.

## The charts

| Part | What it shows | Screens | Design |
|---|---|---|---|
| [The whole system](system.drawio.svg) | The parts of the pilot that run today and the services outside them: the parts of the app with links to their charts, the API's modules, the coach, the content and the staff's tools, and how they talk. | All the screens below | |
| [01 Welcome tour](01-welcome-tour/README.md) | From the moment the app opens until the sign-in or Home: the launch screen and the welcome tour, at the first start and at later starts. The folder has the [flowchart](01-welcome-tour/flowchart.drawio.svg) and the [screen flow](01-welcome-tour/screen-flow.drawio.svg). | S29, S30 | Designed |
| [02 Sign-in](02-sign-in/README.md) | The email address with the terms, the code, every message and problem, and where the sign-in leads: over the tour, from the popup of a lock or of the free version, and from the settings, the coach or Hela vägen. The folder has the [flowchart](02-sign-in/flowchart.drawio.svg) and the [screen flow](02-sign-in/screen-flow.drawio.svg). | S02, S03, S04 | Designed |
| [03 Getting to know a new learner](03-new-learner/README.md) | Once for each new account: the welcome, the five optional questions, the end, the sheet that says why S31 asks, and every way out. The folder has the [flowchart](03-new-learner/flowchart.drawio.svg) and the [screen flow](03-new-learner/screen-flow.drawio.svg). | S31 | Designed |
| [04 Home](04-home/README.md) | What Home shows with the whole package, the free tier or nothing to study, the locks, the popup of an exam that the learner left, the popup of the free version, the notices over Home and the questions at the start. Teorikunskap, its lessons and its checks. | S01, S22, S23, S39 to S41 | Designed, apart from S22 and S23 |
| [05 Practice](05-practice/README.md) | Övning's page, the question, the answer with its explanation, what opens beside them: the image, the law, the error report and the coach, and the end of a session. | S43, S07 to S10, S20, S44 | Designed |
| [06 Exam](06-exam/README.md) | Prov's page, the start of an exam with its format and time limit, the questions under time pressure, the overview and the submission, the result and the review. | S33, S11 to S15 | Designed |
| [07 Road signs](07-road-signs/README.md) | The page of the road signs with its groups and its search, a group, a sign with the ones that it is easily taken for, and a round of ten signs to its end. | S18, S19, S46, S47, S44 | Designed |
| [08 Progress](08-progress/README.md) | Framsteg: where the learner stands before and with the likely score, how it has gone, a test area with the moments behind its mistakes, and the report of an official result. | S16, S48, S21 | Designed, apart from S21 |
| [09 Coach](09-coach/README.md) | Who may ask the coach, the AI notice, the question, the API's checks and the model, every answer the coach may give, and why the coach is off today. The folder also has the [conversations](09-coach/conversations.drawio.svg) of AI-coachen, with their search and choices. | S17, S45 | Designed, apart from the AI notice; the pictures of S45 come with WP-153 (#330) |
| [10 Locks, the free version and Hela vägen](10-access-and-purchase/README.md) | What a lock says, what the free version holds and when it is used up, and what the app says when the access is about to end. The offer, the purchase and the opened road, which end at "Köpet öppnar när Teoriproffs lanseras." until the launch. | C52, C53, C63, S28, S49 | Designed |
| [11 Settings](11-settings/README.md) | The settings of a learner and what each one changes, the account, the updates and the texts to read, the receipts, and the settings of a tester. | S24 to S27, S50, S51 | Designed |
| [12 After the real test](12-after-the-test/README.md) | How the official test went, the picture of the result, the 60 free days, and Din plan or the driving test after it. | S21 | The flow is approved (D-205) and not built yet. WP-081 (#211) waits for a real result to look at |
| [13 Simulator](13-simulator/README.md) | The page of the traffic simulator, a situation in which the learner acts, what the choice leads to, why, and the end of a round. The folder has the [flowchart](13-simulator/flowchart.drawio.svg), [the drive with a teacher](13-simulator/teacher.drawio.svg) (D-212), and [the engine](13-simulator/engine.drawio.svg): how a situation is written, checked against the traffic rules, judged and drawn, and where AI takes part. It also has the two other ways in: [ask the simulator](13-simulator/ask.drawio.svg) and [drive your own road](13-simulator/road.drawio.svg). | S34, S36, S44, S52 | The flows are approved (D-209, D-210, D-212) and so is the design of S34, S36 and S44 (D-211, D-213). Nothing is built in the app yet (WP-102, #253) |

## Not in the app yet

What the app and the system do not have yet, as of 2026-12-25. Each line names the part it belongs to. The work package that builds a line draws it into the chart of that part, on its own branch.

| Part | What is not there yet | IDs |
|---|---|---|
| 01 Welcome tour | The time from a cold start to Home is not measured yet. | SWR-APP-126 |
| 02 Sign-in | S05, a screen that shows the restore after the sign-in on a phone without the learner's data. Today the app goes straight on, and the first sync brings the data back in the background. | WP-059 |
| 11 Settings | The study reminders, which the settings turn on or off and whose time they change (D-165). | SWR-APP-051, SWR-APP-202, WP-139 |
| 04 Home | The pages of the parts: S34 Simulator and S35 Övningskörning, whose design is approved and saved before the code (D-148, D-153). | WP-127, WP-128 |
| 04 Home | Din plan with the moments of the course plan and their states (D-151, D-155), and the lessons and checks of the moments that have none yet (D-152). How the plan chooses the next step, with the weak spots first, its reason and the daily goal (D-155, D-167). The plan follower, in its own chart: today's session, the phases, the pause, the suggestion to book the test, Din vecka and the offer of reminders (D-165, D-167). | WP-129, WP-125, WP-136 |
| 04 Home | In Teorikunskap, named Boken until D-163: the read-aloud of a lesson, the scenes, the way from an explanation to the lesson of its moment, the practice after a check, and the answers of the checks in the sync. | WP-132, WP-110, SWR-APP-048, SWR-APP-160, SWR-APP-176, SWR-API-109 |
| 04 Home | Recorded practice drives (S37, S38) (D-149). | EP-024, WP-114, WP-119 to WP-122 |
| 05 Practice | Read-aloud in Somali. | SWR-APP-066, SWR-API-008, SWR-CMS-016 to SWR-CMS-020, WP-031 |
| 05 Practice | The time to the next question is not measured yet. | SWR-APP-128 |
| 06 Exam | The learner's exams on another phone: the sync brings back the answers, but the exams stay on the phone where they were taken. | UX specification, S33 |
| 07 Road signs | The check of the texts of 284 of the 324 signs, without which they are drafts and no release for users holds them (D-195). The answers about signs on another phone. The signs in English, Arabic and Somali. | WP-157, SWR-APP-276, WP-093 |
| 08 Progress | The design of S21, the report of an official result. | WP-081 |
| 09 Coach | The quality and safety gate, without which the running API keeps the coach off. | SWR-AI-007, SWR-AI-015 to SWR-AI-017, SWR-AI-019 to SWR-AI-021, WP-016, WP-021 |
| 10 Locks, the free version and Hela vägen | Payments in the running API, which has no Mollie keys. They come with the launch, because the pilot takes no payments (D-145). | WP-028 |
| 10 Locks, the free version and Hela vägen | The purchase through the App Store and Google Play. The app has the whole way of a purchase on its test server, and a release says that it opens at the launch (D-145). | ADR-009, SWR-APP-309, SWR-APP-315, EP-016 |
| 12 After the real test | The whole part: the picture of the result, the 60 free days, and Din plan or the driving test after it. Today S21 is a plain form, which the chart of Progress shows. | WP-081, WP-163 |
| 10 Locks, the free version and Hela vägen | The web pages W01 and W02, the checkout and the payment result. They come with the launch (D-145). | SWR-WEB-001, SWR-WEB-002, SWR-WEB-004 to SWR-WEB-006, WP-030 |
| 10 Locks, the free version and Hela vägen | The web pages W03 and W04: the privacy notice with the terms, and the open-source notices. | SWR-WEB-014 to SWR-WEB-018, SWR-WEB-020, WP-029, WP-084 |
| 11 Settings | The appearance: system, light or dark, with the contrast in both. | SWR-APP-074, SWR-APP-075, WP-033, WP-052 |
| 11 Settings | For the launch: the devices that are signed in, the learner's data to download, and the deletion of the account. | SWR-APP-090, SWR-APP-123, SWR-APP-125 |
| 11 Settings | The seller's lines in the file of a receipt, which are filled in before the launch. | WP-164 |
| 04, 08 and 09 | The design of the screens that are test versions: the questions at the start (S22, S23), the report of an official result (S21) and the AI notice (D-128). | WP-060 to WP-083 |
| The whole app | The app's own icon. Today the phone shows the default icon of Expo. | WP-056 |
| The whole system | The question bank of car B with verified questions, and the PO's yes to its free questions, of which the first choice is in the package. | SWR-CMS-052, SWR-CMS-054, WP-049, WP-089 |
| 13 Simulator | The whole part: animated situations in which the learner gives the order of the road users, makes a decision or answers whether the car stops in time, and sees what happens. They come in the practice, from an explanation, from the coach and as the situation of the day, and three of them are free. | SYS-180 to SYS-195, SYS-200, SYS-201, SYS-203, SYS-204, SYS-236 to SYS-249, SYS-254 to SYS-275, D-144, D-209 to D-213, EP-023, WP-102 to WP-107, WP-127, WP-170 to WP-173 |
| 13 Simulator, 05 Practice | For the launch: hazard perception, the misunderstandings that a wrong answer shows, and the theory lessons with scenes, read aloud. | SYS-196 to SYS-199, SYS-202, D-146, WP-108 to WP-110 |
| The whole system | The pilot package, its release approval, the checks on every pull request and the withdrawal of a question. | SWR-CMS-030, SWR-CMS-034, SWR-CMS-035, SWR-CMS-037 |
| The whole system | The pilot exit report and its measures. | SWR-ADM-012, SWR-API-071, WP-035 |
| The whole system | The security baseline: the EU hosting and the encryption checked, the data inventory, and two-factor authentication and an access log for the staff. | SWR-API-080 to SWR-API-082, SWR-API-086 to SWR-API-090, WP-036 |
| The whole system | The free plans of the pilot's services, and the pilot's APK. | SWR-API-092, SWR-APP-135, WP-012 |
| The whole system | For the launch, after the pilot: in-app purchases and notifications, a web tool for the content, and Klarna in the checkout. | ADR-008, ADR-009, D-127, WP-050 |

SWR-APP-154 to SWR-APP-156 (S31 and its greeting), SWR-API-009 (the email codes) and SWR-API-107 (D-140) are in the app and the charts show them, but their status still says approved, and so do their test cases TC-APP-121, TC-APP-122 and TC-API-063. A `req/` pull request with the PO's approval moves them on.

## How to read a chart

Each chart has a legend at its bottom. The shapes are the same in every chart:

- A white box is a screen. Its title starts with the screen's ID in the UX specification, such as S02.
- A grey box is what the app or a server does, a red box is a message or a problem, and a green box is a success.
- A yellow diamond is a choice. The labels on its arrows say which way each answer goes.
- A light blue pill is another chart. In a browser, a click on it opens that chart.
- In the chart of the whole system, a white box is a part of the app with a chart of its own, which a click opens. A grey dashed box is a service outside Teoriproffs, and a dotted blue arrow carries data between two parts.
- A blue line on the left marks a note.
- A blue label on an arrow is a button, and blue text a link, with the app's Swedish text. The app's other Swedish texts stand in quotes.
- In a screen flow, the screens are the approved screenshots of the app, a blue frame on a screen marks where the learner taps, and a grey area holds the pages of one screen with its IDs. In a browser, a click on a screen opens its picture.

At the bottom of each screen, a label tells the state of its design, and the IDs trace it:

| Label | Means |
|---|---|
| Designed | The screen is built with its design. Its pictures are in [docs/06-ux/mockups](../../06-ux/mockups/README.md). |
| Test version | The screen is a plain version for testing the functions, until its design is made. |

The IDs are the screen's requirements (SWR-APP, SWR-API, SWR-AI and the others), the decisions behind it (D) and the work packages that built it (WP).

## How to edit a chart

A chart is a `.drawio.svg` file: GitHub and VS Code show it as an image, and the free draw.io editor opens it as a diagram.

1. Open [app.diagrams.net](https://app.diagrams.net) in a browser and choose the file from the computer, or open it in the draw.io desktop app or in VS Code with the extension "Draw.io Integration".
2. Edit the chart. The shapes keep their styles when copied.
3. Save it under the same name, as an editable SVG with the diagram included.

## How Claude draws a chart

Claude draws the charts from the scripts in [src](src): each chart has a spec at the same place under `src/specs`, such as `src/specs/01-welcome-tour/flowchart.spec.js` for `01-welcome-tour/flowchart.drawio.svg`, and `src/build.sh <name>` lays it out in Chrome with the app's font, Readex Pro, so that every text fits its box, exports it with the draw.io desktop app 32.8 and embeds the font. `src/build.sh 01-welcome-tour` draws all the charts of a part, and `src/build.sh` with no name draws them all. A screen flow takes its screens from the part's folder in docs/06-ux/mockups and keeps them in the chart as WebP pictures at twice their size on the page. The font is embedded as a subset of its Latin letters, under the SIL Open Font License 1.1 (ADR-012). A chart that someone edits in draw.io gets its spec updated in the same pull request, so that the next build keeps the edit.
