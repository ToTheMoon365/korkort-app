---
id: DATA-INV
title: Data Inventory
type: register
status: living document
version: 0.38
date: 2026-12-25
owner: Claude (senior systems engineer)
approver: Product Owner
sources: D-019, D-021, D-027, D-037, D-038, D-040, D-043, D-102, D-103, D-110, A-001, ADR-003 to ADR-010
---

# Data Inventory

This register lists every personal data item that the system stores or sends to another service (SYS-141, SWR-API-081). It also lists every external service that receives personal data (SYS-139, SWR-API-082). The system collects only what this register lists. The privacy notice (SYS-144), the data export (SWR-API-084) and the retention job (SWR-API-083) are built from it.

Claude keeps the register current, and the PO approves each change by merging it (D-101). The PO's merge also approves the legal bases in section 3.

## 1. Rules for keeping it current

- A pull request updates this register when it stores a new personal data item, sends one to a service, or adds a service that receives one.
- The IDs `PD-nnn` and `SVC-nnn` are never reused or renumbered. When the system stops storing an item, the item moves to section 8 with the date.
- TC-API-043 compares the register with the database schemas, the analytics events and the services. It runs before the pilot starts and before each release.
- A change to section 4 that a tester would notice also changes the privacy notice in the app (`apps/learner/src/legal/documents.ts`), which then gets a new version and date.
- "Personal data" has the meaning of the GDPR: any information about a person who can be identified. Pseudonymous data, such as data under an analytics ID, is personal data while the system can link it to an account.

## 2. Roles, data subjects and scope

**Controller.** The controller decides why and how personal data is processed, and the privacy notice names it.

- The pilot has no company (D-038). The person who runs the pilot, the PO, is therefore the controller (G-6). The privacy notice and the terms of use in the app name the PO with a contact address, which the app's build takes from its environment (`EXPO_PUBLIC_CONTROLLER_NAME` and `EXPO_PUBLIC_CONTROLLER_EMAIL`), so that the repository holds neither.
- From the public launch, the company is the controller.

**Data subjects:**

- Testers: the invited learners of the pilot. Learners may be 15 to 17 years old (D-021). In the pilot, the PO chooses whom to invite, from 15 years, and invites a tester under 18 only after a guardian has accepted the terms of use (D-123).
- Invited people who have not yet created an account.
- Learners who use the free tier without an account (D-134). Their study stays on their device until they sign in, and before that the app sends nothing to the API, so the system receives no personal data about them.
- Staff: the business owner and anyone else with a staff account. In the pilot, this is only the PO.
- From the launch, also buyers, guardians and supervisors (D-021, D-203).

**Scope.** The register covers the following parts of the system and the services they use:

- the learner app;
- the API, with its database and the AI gateway;
- the admin;
- the content build;
- the web pages.

Development tools, such as GitHub and EAS Build, are in scope where they receive personal data about testers or staff. Messages that the PO sends to testers outside the system are not in this register. The privacy notice covers them as well.

## 3. Legal bases

The register uses three of the legal bases in Article 6(1) of the GDPR. The pilot does not use consent as a legal basis.

| Basis | Article | Used for |
|---|---|---|
| Contract | 6(1)(b) | What the service needs in order to do what the terms of use promise: the account, sign-in, study data, the coach and the settings. |
| Legitimate interest | 6(1)(f) | Uses that the service itself does not need, but that serve the testers and the product. They affect the person little because each one is pseudonymous, short-lived or voluntary. They cover the invitations, the limit on sign-in codes, error reports, surveys, pseudonymous product measures, crash reports, the staff access log and the logs. |
| Legal obligation | 6(1)(c) | From the launch: purchase records. The Bookkeeping Act (bokföringslagen, 1999:1078, 7 kap. 2 §) requires them to be kept until the end of the seventh year after the calendar year in which the financial year ended. |

The system processes no identity numbers. Swedish law allows it without consent only when it is clearly justified by the purpose, the importance of a secure identification, or another considerable reason (lag (2018:218), 3 kap. 10 §), and no function needs one since the account is enough to buy and use a package (D-203, SYS-140). The picture of an official result shows the number, so the phone covers it before it sends the picture (WP-081).

## 4. Personal data in the pilot

These terms are used in the tables:

- **"With the account"** means until 24 months after the account's last entitlement ended (SYS-142, SWR-API-083), or until the account is erased at the person's request (SYS-147, SWR-API-085). In the pilot, the PO handles a request by hand within one month (GDPR, Article 12(3)).
- **"API database"** is Scaleway's managed PostgreSQL in Paris (SVC-001).
- **"Device"** is the app's local store, or the platform's secure storage, on the tester's phone. Data on the device stays until the app is removed or its data is cleared, unless the table says otherwise.

### 4.1 Account and sign-in

| ID | Data | Purpose | Legal basis | Where | Retention | Requirements |
|---|---|---|---|---|---|---|
| PD-001 | The account (table `users`): a random account ID, the email address, whether the address is verified, and the times of creation and change. | Sign-in with one-time codes, and messages about the account. | Contract | API database; the email address also in the device's secure storage with the session (PD-005), and as the account that each of the device's stores belongs to, so that the answers in it never go to another account (D-192) | With the account. When the address changes, the old address gets one notice and is not kept. | SWR-API-009, SWR-API-012, SWR-API-015, SWR-API-016, SWR-APP-081 |
| PD-002 | An invitation (table `invitations`): the email address, the time of sending, the end date of the access, the time of use and the account that used it. | Only invited people get an account in the pilot, and the invitation sets when their access ends. | Legitimate interest: a closed pilot with testers whom the PO chose. Contract once the invitation is used. | API database | A used invitation: with the account. An unused invitation: deleted 30 days after it expired, which is 60 days after it was sent. | SWR-API-012, SWR-API-013, SWR-ADM-007, SWR-ADM-008 |
| PD-003 | A sign-in code, or a code that confirms a new email address (table `verifications`): a hash of the code, an identifier that contains the email address, the wrong attempts and the expiry time. The code itself goes only into the email. | Sign-in, and the change of the email address. | Contract | API database | Until it is used, or for 10 minutes. A daily job deletes expired codes (G-3). | SWR-API-009, SWR-API-010, SWR-API-015 |
| PD-004 | A request for a code (table `sign_in_code_requests`): the email address and the time. A request for a code to a new address records the new address. | The limit of 5 codes per address and hour, which stops misuse of the emails with codes. | Legitimate interest | API database | 1 hour. Each new request deletes the requests that are older than an hour, and a daily job deletes the rest (G-3). | SWR-API-011, SWR-API-015 |
| PD-005 | A device session (table `sessions`): a random token, its expiry, and the times of creation and last use. The API stores no IP address or user agent with it. The device keeps the token in expo-secure-store. The admin scripts keep the token of a staff session in a file that only the staff member can read (`tools/admin`). | Keep a device signed in. | Contract | API database; on the device the token only in secure storage (expo-secure-store, SWR-APP-084) | Until the device signs out, until 90 days pass without a request, or until the account moves to another address. A daily job deletes ended sessions (G-3). | SWR-API-014, SWR-API-016, SWR-APP-084 |
| PD-006 | An entitlement (table `entitlements`): the account, the package, the source, the invitation or the order that gave it, the start, the end date, and the time when the business owner ended it before the end date. | Access to the packages that the account was given or bought. | Contract | API database | With the account. | SWR-API-013, SWR-API-036, SWR-API-037, SWR-API-041, SWR-API-103 |
| PD-025 | An order (table `orders`): the account, the package or bundle, its packages, the access period, the price with VAT, the VAT, the currency, the status of the payment, Mollie's payment ID, whether Mollie's test key made it, and the times of the order and the payment. A checkout token (table `checkout_tokens`): a hash of a random token, the account and the expiry time. The token itself goes only to the app and the web checkout. Mollie receives the amount, the currency, a description such as "Teoriproffs, behörighet B, 3 månader", the order ID and the two addresses, and no name, email address or account ID (SVC-005). Mollie's answers can hold a card's last four digits, which the API drops. | Sell access, and grant it when Mollie confirms the payment (SYS-085, SYS-088). | Contract | API database | Orders stay when the account is deleted, without the account. In the pilot they are test payments that move no money. Before the launch, the period for which the Bookkeeping Act requires live orders to be kept is set with an accountant. A checkout token holds for 60 minutes and is deleted with the account, or when the account gets a new token after it expired. | SWR-API-033, SWR-API-034, SWR-API-035, SWR-API-036, SWR-APP-099, SWR-WEB-002 |
| PD-034 | The purchases on the device. For each order of the signed-in account (PD-025), the table `purchases` holds its ID and number, where it was paid, its packages, the access period, the last day, the price with VAT, the VAT, the currency, whether it is paid or waits, whether it was a test, and the times of the order, the payment and a refund. The table `ended_access` holds each package that the account no longer has access to, with its last day and the time when the device heard of it. The file of a receipt, which the learner makes, also holds the email address (PD-001). | Show the purchases and their receipts without a connection, give the learner a receipt to keep, and say when the access ended (SWR-APP-327 to SWR-APP-332, SWR-APP-348). | Contract | Device. The file goes only where the learner sends it from the phone's own sheet. | Until a sync no longer gives the purchase, the access comes back, or the app is removed. The file lies in the app's cache until the phone clears it. | SWR-APP-327, SWR-APP-328, SWR-APP-330, SWR-APP-331, SWR-APP-332, SWR-APP-348, SWR-API-110 |

The tables `users` and `accounts` come from Better Auth. The columns `users.name` and `users.image` stay empty: a new account keeps no name or picture address from the sign-in request (G-2). The answers that a learner gives after the first sign-in, the chosen name and the name of a drawn picture among them, are kept in the table `profiles` with the account (PD-027, SWR-API-106). The table `accounts` stays empty in the pilot, because sign-in with email codes creates no row in it. From the launch, it holds the link to the eID.

### 4.2 Study

| ID | Data | Purpose | Legal basis | Where | Retention | Requirements |
|---|---|---|---|---|---|---|
| PD-007 | An answer event (table `answer_events` on the device): an ID created on the device, the question ID and version, the content release, the answer, whether it was correct, the study session ID and the time. The answers in an exam simulation are answer events too, and the device keeps an exam in progress, with the questions that the learner marked to see again (table `exam_marks`), which go when the exam is submitted or ended. An answer given without an account is marked as such (column `without_account`), and so is an exam started without one. The answers of a check in Teorikunskap (named Boken until D-163) are answer events too, in the table `check_answers` on the device: an ID created on the device, the package, the moment, the lesson and its version, the content release, the question, the answer, whether it was correct, the check's ID and number of questions, the time, and whether it was given without an account. | Progress, the state of each moment in Teorikunskap, adaptive practice, the readiness estimate, exam results, and sync between devices. | Contract | Device, and the API database (table `answer_events`) after sync. An answer given without an account stays only on the device until the sign-in. Then the API adds it to the account if its question is in the free tier, and otherwise it stays on the device. The answers of the checks stay only on the device until the app uploads them (SWR-APP-178). | Device: until the app is removed. API: with the account. | SWR-APP-018, SWR-APP-077, SWR-API-006, SWR-API-064, SWR-API-065, SWR-APP-097, SWR-API-105, SWR-APP-178 |
| PD-008 | Settings: the interface language, which is also the primary content language, the secondary content language (D-117), the read-aloud settings, the reminder times and the appearance. | Apply the learner's choices on every device. | Contract | Device, API database (table `settings`) | Device: until the app is removed. API: with the account. | SWR-API-065, SWR-API-068 |
| PD-009 | A report of an official theory test result (table `official_results`): the date, the licence category, the attempt number, pass or fail, the readiness estimate on the test date, and the time of the report. | Measure how many learners pass (BG-003) and calibrate the readiness estimate. From the launch, also the pass guarantee. | Legitimate interest. Reporting is voluntary. From the launch, contract for the guarantee. | Device (table `outbox`) until sent, then the API database | With the account. | SWR-APP-056, SWR-API-004 |
| PD-024 | A saved question (table `saved_questions` on the device): the package, the question ID and the time of saving. | Let the learner practise the questions they saved. | Contract | Device | Until the learner takes the question off the list or removes the app. | SWR-APP-006, SWR-APP-007 |
| PD-026 | The last use of the app (table `app_use` on the device): the time when the app was last in the foreground. | Ask for the reason after a break of 14 days or more (SWR-APP-121). | Legitimate interest. It never leaves the device. | Device | Until the app is removed. | SWR-APP-121 |
| PD-028 | The lesson opened last in Teorikunskap (the key `bookLastLesson:` and the package in the app's key-value store on the device): the ID of its moment. | Show on top of Teorikunskap the lesson that the learner is reading, until they have understood its moment (S39). | Contract. It never leaves the device. | Device | Until the learner opens another lesson or removes the app. | SWR-APP-047 |
| PD-029 | The study time (table `study_time` on the device): for each activity, such as a lesson, a check, a practice session, a road sign practice, an exam simulation or its review, the package, the kind of activity, an ID created on the device or the ID of its session, exam or check, the day, the time when it started, the milliseconds of study and the number of questions answered. The time counts only while the activity is in the foreground, and it stops 3 minutes after the last touch of the screen. | Plan the learner's day and the minutes of the plan's steps in Din plan, show the study time of each day by part, and pause the plan after a break (SWR-APP-173, SWR-APP-197). | Contract. In the pilot it never leaves the device. | Device | Until the app is removed. | SWR-APP-173, SWR-APP-188, SWR-APP-193, SWR-APP-197 |
| PD-027 | The answers of getting to know a new learner (S31, D-140): the name that the learner wants the app to use, such as a first name or a nickname, of at most 40 characters, the picture that the learner chose, one of eight drawings or the initial of the name, the licence package that the learner studies for, how far the learner has come with the theory, and the day of the learner's test, with the email address of the account that gave them. Each answer is optional. Each account on a device has its own answers, so that one learner's answers never show for another (D-192). The app takes no photo. | Greet the learner by name, make the app their own and count down to the test (SWR-APP-154, SWR-APP-156, SWR-APP-049). | Contract | Device (the key `learnerAnswers` in expo-sqlite's key-value store, with the time of the last change), and API database (table `profiles`), which the sync keeps in step on every device of the account (SWR-APP-154, SWR-API-106). | Device: until the learner changes the answer, or the app is removed. API: with the account, and deleted with it. | SWR-APP-154, SWR-APP-155, SWR-APP-049, SWR-API-106 |
| PD-030 | Din plan's plan of the day (the key `plan` in expo-sqlite's key-value store on the device, D-167): the order of the plan's moments that the plan set at the first start of the day, whether it follows the test areas, the daily goal of that day with the planned test day it was set for, the day since when the learner is provklar, and whether the learner has seen the first result (Här står du), with the email address of the account whose plan it is. | Keep the order and the daily goal for the rest of the day, show at the head of Din plan since when the learner is provklar, and show the first result on Home only once (SWR-APP-050, SWR-APP-166, SWR-APP-194, SWR-APP-182). | Contract. In the pilot it never leaves the device. | Device | Until the plan of a new day replaces it, or the app is removed. Each account on the device has its own (D-192). | SWR-APP-050, SWR-APP-166, SWR-APP-194, SWR-APP-182 |
| PD-032 | The time that the learner chose for the latest exam simulation (the key `examTime` in expo-sqlite's key-value store on the device): the normal time or one of the extended times, with the email address of the account that chose it. Trafikverket offers extended time for example for dyslexia (SWR-APP-022), so the choice can hint at the reason for it. | Start the next exam simulation with the same time, so that the learner need not choose it again (SWR-APP-022). | Contract. It never leaves the device, and it never shows for another account on it. | Device | Until the learner chooses another time, or the app is removed. Each account on the device has its own (D-192). | SWR-APP-022 |

### 4.3 AI coach

| ID | Data | Purpose | Legal basis | Where | Retention | Requirements |
|---|---|---|---|---|---|---|
| PD-010 | A coach conversation (tables `coach_conversations` and `coach_turns`), linked to the account: the package and the practice question, the time of the last message, and each question of the learner with contact details replaced, with the coach's answer and the time. The number of questions that the learner asked today (table `coach_question_counts`), which the daily limit uses. | Answer follow-up questions in the same conversation, and apply the daily limit. | Contract | API database | Conversations: 90 days after the last message. Counts: until the day ends in Swedish time. A daily job deletes both (SWR-AI-024). | SWR-AI-002, SWR-AI-009, SWR-AI-023, SWR-AI-024 |
| PD-011 | The text sent to the model: the question with contact details replaced, the earlier turns of the conversation, the practice question with its explanations, and the wording of the cited provisions. No account ID, name or contact details are sent. | Answer the coach question. | Contract | Amazon Bedrock in the EU (SVC-002) | Not stored. Bedrock's data retention is set to `none`, and invocation logging is off (ADR-005). | SWR-AI-002, SWR-AI-022, SWR-AI-023 |
| PD-031 | The coach history on the device (table `coach_exchanges`): for each answered coach question, the package and the practice question, the learner's question as written, the coach's answer, the IDs of the provisions that it cites, whether the test coach of a development build gave it (D-177), and the time. The learner is asked not to write personal data in a question (SWR-APP-039). | Show the earlier questions and answers of a practice question when the coach opens for it again, so that the learner need not ask again (SWR-APP-233). | Contract. In the pilot it never leaves the device. | Device | Until the app is removed. | SWR-APP-233 |
| PD-033 | The learner's answers about road signs on the device (table `sign_answers`): an ID created on the device, the package, the sign and its version, the content release, whether the learner chose a name for a picture or a picture for a name, the sign that the learner chose, the round, the time, and whether it was given without an account. | Say what the learner knows of each sign, choose the signs of the next round, set the signs that the learner has mixed up against each other, and show how a round went (SWR-APP-270 to SWR-APP-276). | Contract. In the pilot it never leaves the device. | Device | Until the app is removed. | SWR-APP-276 |

### 4.4 Reports and measures

| ID | Data | Purpose | Legal basis | Where | Retention | Requirements |
|---|---|---|---|---|---|---|
| PD-012 | The analytics ID (`users.analytics_id`): a random ID for each account, different from the account ID, and kept with the account. Error reports use it as the account's pseudonymous ID. | Link the pseudonymous data in PD-013 to PD-016 to an account without the account ID. | Legitimate interest | API database, device | With the account. Once it is deleted, the data stored under it is anonymous. | SWR-API-001, SWR-API-070, SWR-APP-131 |
| PD-013 | Analytics events: the start of each app session (table `app_sessions`) with the analytics ID, the app version, the platform, the operating system version and the time. A session starts when the app starts and when it comes back to the foreground after 30 minutes or more in the background. They also include other product events under the analytics ID. They contain no name, identity number, email address or text that the learner wrote. | The pilot exit measures (D-040) and the product metrics. | Legitimate interest | Device until sent, then the API database | Anonymous once the analytics ID is deleted with the account. | SWR-API-069, SWR-API-070, SWR-API-071, SWR-APP-131 |
| PD-014 | A crash report (table `crash_reports`): the app version, the platform, the operating system version, the error's name, message and stack trace, whether it ended the app, the time and the app session. It contains no email address, sign-in code, session token, coach text or free text (SWR-APP-133): the app replaces addresses, codes, tokens and quoted text before it stores the report. | Find and fix crashes, and measure the share of sessions without a crash (SYS-132). | Legitimate interest | Device until sent, then the API database | 90 days: a daily job, `crash:retention`, deletes older reports. | SWR-APP-132, SWR-APP-133, SWR-API-075 |
| PD-015 | An error report (tables `error_reports` and `error_report_changes`): the question ID, the content version, the content language, the category, the comment, the analytics ID and the time. It also holds each change of state with its time. | Correct content errors within 7 days (D-040), and measure how long it takes. | Legitimate interest. Reporting is voluntary. | Device (table `outbox`) until sent, then the API database | The comment and the analytics ID are deleted with the account: the database sets the analytics ID to null and a trigger empties the comment. The rest stays as part of the content's history. | SWR-APP-054, SWR-API-001, SWR-API-002 |
| PD-016 | Survey answers and reasons for stopping: the chosen options, the ratings and the free texts, stored with the analytics ID and apart from the account data (tables `survey_replies` and `stop_reasons`). A dismissed survey is a reply without answers, so the API knows for each account whether it answered or dismissed a survey. The API removes email addresses, phone numbers and identity numbers from the free texts before it stores them. On the device, the table `surveys` keeps each survey that a sync gave and whether the learner answered or dismissed it, and a reply waits in the table `outbox` until the API has it. | The pilot exit measures on willingness to pay and rating (D-040), and the reasons why testers stop. | Legitimate interest. Answering is voluntary. | Device (table `outbox`) until sent, then the API database | The free texts and the analytics ID are deleted with the account: the foreign keys clear the analytics ID and triggers empty the free texts. The rest is then anonymous. | SWR-ADM-013, SWR-ADM-014, SWR-API-072, SWR-API-073, SWR-API-074, SWR-APP-120, SWR-APP-121 |

### 4.5 Staff and operations

| ID | Data | Purpose | Legal basis | Where | Retention | Requirements |
|---|---|---|---|---|---|---|
| PD-017 | A staff account: the email address, the two-factor secret and the role. The table `staff` marks an account (PD-001) as a staff account and holds the time when it became one. The two-factor secret follows with SWR-API-088. The business owner's address also gets the cost cap warning. | Secure staff access to the admin and the content tool. | Legitimate interest | API database | Until the staff account is closed. | SWR-API-088, SWR-AI-014 |
| PD-018 | The staff access log: the staff account, the time, the action and the affected account. | Show who accessed personal data, for security and accountability. | Legitimate interest | API database | 12 months. | SWR-API-089 |
| PD-019 | Application logs: the request, its status and timing, error codes, and the token counts and costs of coach calls. They include the account's random ID where a request needs it. They contain no IP address, identity number, payment data, sign-in code, session token or coach text. | Run the service and find faults. | Legitimate interest | Scaleway Cockpit, Paris (SVC-001) | 7 days, Cockpit's free default for logs. | SWR-API-091, SWR-AI-025 |
| PD-020 | The IP address of each request to the API and the web pages. | Deliver the response. | Contract for testers. Legitimate interest for requests without an account, such as for the free tier (SWR-API-062), and for other visitors of the web pages. | Scaleway's network (SVC-001). The API neither logs nor stores it (G-4). | Not stored by the system. | SWR-API-091, SWR-API-062 |
| PD-021 | The emails that the API sends: sign-in codes, codes that confirm a new address, invitations, notices of a changed address and the cost cap warning to the business owner. For each email, Scaleway keeps the recipient address, the subject, the time and the delivery status. It deletes the content once the recipient's mail server accepts it. Subjects carry no code and no other personal data (G-5). | Deliver the email. | Contract. Legitimate interest for invitations. | Scaleway Transactional Email, Paris (SVC-001) | Content: until it is delivered. Sending records: as long as the sending domain is active. The sending records of an erased account are deleted on request to Scaleway's support (G-5). | SWR-API-009, SWR-API-015, SWR-ADM-007 |
| PD-022 | A verification record of a content item: the result, the verifier and the time. A person is recorded by role, such as "Product Owner", and never by name, because every release carries the records to every device. An AI agent is recorded with its model. | Show who verified each item against its sources (D-037). | Legitimate interest | The repository, and every content release | As long as the release archive keeps the item version. | SWR-CMS-029, SWR-CMS-033 |

### 4.6 Updates and the APK download

| ID | Data | Purpose | Legal basis | Where | Retention | Requirements |
|---|---|---|---|---|---|---|
| PD-023 | Requests for an update or for the APK. Each reveals the IP address. With expo-updates, each update request also sends a random installation ID, the platform, the runtime and update versions, the channel and the text of the last launch error. The API's update server reads only the protocol version, the platform and the runtime version, and counts the requests that got each update in the table `app_updates`, without any ID of the device. | Deliver new versions of the pilot app. | Contract | Scaleway's network (SVC-001) and the API's update server (ADR-010). The app asks for updates once part 2 of WP-012 turns them on. | Not stored by the system. The API neither logs nor stores the IP address, the installation ID or the launch error (G-4). | SWR-APP-135, SWR-APP-136, SWR-APP-137, SWR-APP-138, SWR-API-099 |

### 4.7 Data that is not personal

- Content releases, provisions and the Somali audio files.
- The app's updates: their manifests, signatures and files (tables `app_updates` and `app_update_assets`).
- The month's AI cost total, the daily product metrics and other totals over many learners.
- Container images.

The app contains no advertising ID and no tracking library (SYS-154, SWR-APP-140).

## 5. Personal data planned for the public launch

Each item gets a full row in section 4 when its work package starts. Retention is "with the account", except where the table says otherwise.

| Data | Purpose | Legal basis | Requirements |
|---|---|---|---|
| The acceptance of the terms of use, which set the minimum age of 15 | The minimum age (D-021). | Contract | SYS-079, SWR-API-022 |
| The device list: the device name, the platform and the last use | Let the learner see their devices and sign them out. | Contract | SWR-API-025, SWR-APP-090 |
| A guardian or supervisor: the email address, the invitation, the link to the learner, and sign-in by email code | The guardian view. | Contract | SWR-API-030, SWR-API-031, SWR-API-032, SWR-APP-093, SWR-APP-094 |
| A gift code: the account that bought it, the package, the access period and the account that redeemed it | A parent or a relative buys for a learner (D-203). | Contract | SWR-API-052, SWR-WEB-011 |
| Purchase records beyond the pilot's orders (PD-025): the consent to immediate access, the guarantee conditions, the receipt and the store purchase IDs | Deliver the purchase, the receipt and any refund. | Contract. Legal obligation for the records that the Bookkeeping Act requires, which are kept for its period. | SWR-API-043 to SWR-API-048, SWR-API-056, SWR-APP-102, SWR-APP-105 |
| The engagement log, and guarantee claims with their decisions and the picture of the official result, which is deleted once a person has looked at it | The pass guarantee (D-015, D-203). | Contract | SWR-API-055, SWR-API-057, SWR-API-059, SWR-ADM-018, SWR-APP-111 |
| Study session events, and answers marked as guesses | The study time per day for the engagement log, and marking guesses. | Contract | SWR-APP-029, SWR-APP-110 |
| The reason given when deleting the account | Learn why learners leave. | Legitimate interest. Answering is voluntary. | SWR-APP-122 |
| The data export file | The right of access (SYS-145). | Legal obligation (GDPR, Article 15) | SWR-API-084 |
| The buyer's billing data for a payment by Klarna: the given and family name, the street address, the postal code, the city, the country and the email address, with the order lines | Pay with Klarna (D-127). The API sends them to Mollie only with a payment by Klarna, and Mollie passes them on to Klarna (SVC-007). | Contract | SWR-API-104, SWR-WEB-023 |

## 6. External services

### 6.1 Processors

| ID | Service | Personal data it receives | Agreement | Processing locations | Transfer basis | Status |
|---|---|---|---|---|---|---|
| SVC-001 | Scaleway: Serverless Containers, Managed Database for PostgreSQL, Transactional Email and Cockpit. Object Storage is added at the launch. | Everything that the API stores or logs (section 4), and the emails. | Scaleway's data processing agreement, which is part of its contract with every customer (ADR-003). | Paris, France (`fr-par`). Transactional Email keeps all its data in France. | None needed. Scaleway is a French company and processes the data in the EU. | Used from the pilot. The database is paid (D-104), and the rest is on free plans. |
| SVC-002 | Amazon Web Services: Amazon Bedrock with the EU inference profile. | The coach text in PD-011. | AWS's GDPR data processing addendum, which is part of the AWS Service Terms for every customer. It includes the EU standard contractual clauses for any transfer outside the EEA. | Paris, Frankfurt, Stockholm, Milan, Spain and Ireland (ADR-005). | None needed for the processing, which stays in the EU. The standard contractual clauses cover any access from outside the EEA. | Used from the coach's go-live, paid within the cap (D-105). |
| SVC-003 | Expo: EAS Update, and Expo Go on iPhone. Expo's privacy policy also describes its own use of the update requests, to count installations. | PD-023. | None published. Expo relies on its certification under the EU-U.S. Data Privacy Framework. | United States. | The EU-U.S. Data Privacy Framework. | Not used. It would break SYS-138 and SYS-139 (G-1). Our own update server replaces EAS Update (ADR-010), and no tester uses Expo Go, because the pilot runs only on Android (D-110). |

### 6.2 Independent controllers

These services decide themselves how they use the data they receive. They sign no data processing agreement, and the privacy notice names them as recipients (SYS-139, SYS-144).

| ID | Service | Personal data it receives | Agreement | Processing locations | Transfer basis | Status |
|---|---|---|---|---|---|---|
| SVC-004 | Idura Verify, with BankID and Freja eID (ADR-004) | The person's eID sign-in: identity number, name and date of birth. | None. Idura is the controller of the authentication data. | Microsoft Azure in Ireland and the Netherlands, and AWS in Germany. | None needed. Idura is an EU company and hosts in the EU. | Not used. The account is enough to buy and use a package, so the launch has no eID broker (D-203). |
| SVC-005 | Mollie, a hosted checkout with Swish and cards (ADR-007) | None from the system in the pilot. The buyer enters their payment details at Mollie. From the launch, the billing data of a payment by Klarna (section 5). | None. Mollie is the controller of the payment data. | The EU. Mollie's privacy statement allows third parties outside the EEA. | Mollie's own: standard contractual clauses for its third parties. | Test mode in the pilot, where only the team makes test payments. Live from the launch. |
| SVC-006 | Apple App Store and Google Play (ADR-009) | The account's random purchase ID with each purchase. | None. The stores are the controllers of the purchases. | Their own, worldwide. | Their own, as controllers. Checked again before the launch. | From the launch. |
| SVC-007 | Klarna, through Mollie (D-127) | The billing data of a payment by Klarna (section 5), and what Klarna itself asks the buyer for. | None. Klarna is the controller of its credit check and of the payment. | Checked before the launch. | Checked before the launch. | From the launch. The privacy notice names it before then. |

### 6.3 Services that receive no personal data

- **Microsoft Azure AI Speech** receives only content text, when the content build creates the Somali audio (ADR-006).
- **GitHub** holds the code, the content and CI. It holds no tester data. The content's verification records name people only by role (PD-022).
- **EAS Build** builds the APK from the repository.

## 7. Gaps and follow-ups

| ID | Gap | Handling | Owner | Status |
|---|---|---|---|---|
| G-1 | EAS Update and Expo Go would send each tester's IP address and a random installation ID to Expo in the United States (SVC-003). No data processing agreement keeps that processing in the EU/EEA, so it would break SYS-138 and SYS-139. Updates are off in the app today, so nothing is sent yet. | ADR-010 moves the updates and the APK to our own server on Scaleway, and SWR-APP-136 names that server. WP-012 builds it. The PO decided that iPhone waits for the launch, so no tester uses Expo Go (D-110). | Claude; the PO for iPhone | Closed |
| G-2 | Better Auth accepts a name and a picture address at the first sign-in. A changed client could therefore store data that this register does not list. D-140 adds a chosen name and picture, which are answers in the table `profiles` that the sync checks (PD-027), not Better Auth's columns. | WP-095 makes the API store an empty name and no picture address for a new account, with a test in services/api/test/sign-in.test.ts. | Claude | Closed |
| G-3 | Expired sign-in codes, old code requests, ended sessions and unused invitations stay in the database until something deletes them. | WP-010 part 2 adds a daily job that deletes them as section 4.1 says. | Claude | Open |
| G-4 | Request loggers, such as pino-http, log the remote IP address by default. | WP-010 part 2 sets up the API's logger to leave out the IP address, with a test. | Claude | Open |
| G-5 | Scaleway keeps the subject and the recipient of every email for as long as the sending domain is active. The sign-in email in #65 puts the code in its subject. | The subject carries no code (fixed in #65). When an account is erased, the PO asks Scaleway's support to delete its sending records. This continues until Scaleway lets customers set the retention, which it plans for 2027. | Claude; the PO | Open |
| G-6 | The pilot has no company, so the PO is the controller as a private person, and the privacy notice must name them with contact details. | Decided on 2026-12-13: the privacy notice and the terms name the PO with full name and a contact address, which the app's build takes from its environment, so that the repository holds neither. | PO | Closed |
| G-7 | Testers may be 15 to 17 years old. Under föräldrabalken (9 kap. 1 §), a person under 18 cannot take on obligations without a guardian, so a guardian may need to accept the terms of use. | The PO decided to invite testers of every age from 15 (D-123). A guardian accepts the terms of use before a tester under 18 is invited, and the terms and the privacy notice say so. | PO | Closed |

## 8. Items no longer stored

None yet.

## Change log

| Version | Date | Change |
|---|---|---|
| 0.1 | 2026-12-10 | First version (WP-017). It covers the pilot's personal data, the data planned for the launch, the external services and the gaps. |
| 0.2 | 2026-12-10 | G-1 is closed: our own update server replaces EAS Update (ADR-010), and the pilot runs only on Android (D-110). |
| 0.3 | 2026-12-11 | WP-010: PD-006 holds the time when the business owner ended an entitlement (SWR-API-103), PD-005 the staff session that the admin scripts keep, and PD-017 the table `staff`, which marks the staff accounts. |
| 0.4 | 2026-12-12 | WP-037: PD-024, the questions that the learner saved, stored on the device. |
| 0.5 | 2026-12-12 | WP-032: PD-008 names the secondary content language that the learner may choose (D-117). It is kept on the device. |
| 0.6 | 2026-12-12 | WP-023: PD-009, PD-012 and PD-015 name their tables, and PD-015 says how the database deletes the comment and the analytics ID with the account. |
| 0.7 | 2026-12-12 | WP-024: an error report (PD-015) and an official result (PD-009) wait in the table `outbox` on the device until the API has them. |
| 0.8 | 2026-12-12 | WP-025: answer events (PD-007) and settings (PD-008) reach the API in the tables `answer_events` and `settings` with the sync |
| 0.9 | 2026-12-12 | WP-011: the app keeps the session token and the email address only in the device's secure storage (PD-001, PD-005) |
| 0.10 | 2026-12-13 | WP-020: PD-010 names the coach's tables and keeps the count of questions only for the current day, and PD-021 adds the cost cap warning. |
| 0.11 | 2026-12-13 | WP-026: the device keeps the address of the account whose answers its store holds in secure storage (PD-001). Settings (PD-008) carry the time of their last change to the API. |
| 0.12 | 2026-12-13 | WP-027: the code that confirms a new address is kept like a sign-in code (PD-003), and its requests count towards the same limit (PD-004, PD-021). When the address changes, the device's secure storage follows the new address (PD-001). |
| 0.13 | 2026-12-13 | WP-034: PD-013 names the table `app_sessions` and when a session starts, and PD-014 names the table `crash_reports`, what a report holds and the daily job that deletes reports after 90 days. |
| 0.14 | 2026-12-13 | WP-035: PD-016 names the tables `survey_replies` and `stop_reasons`, the removal of contact details from the free texts and the triggers that empty the free texts when the account is deleted. |
| 0.15 | 2026-12-13 | WP-012: PD-023 names the API's update server, what it reads from a request and the count of requests per update. The updates themselves are not personal data (section 4.7). |
| 0.16 | 2026-12-13 | WP-028: PD-025 names the orders and the checkout tokens, and what Mollie receives with a payment. PD-006 names the start of an entitlement and the order that gave it. The planned purchase records of the launch keep the consent, the guarantee conditions, the receipt and the store purchase IDs. |
| 0.17 | 2026-12-13 | WP-035: on the device, the survey replies and the reasons after a break (PD-016) wait in the table `outbox` until the API has them, and PD-026 names the last use of the app, which only the device keeps. A report now leaves the device as soon as the API took or refused it, as PD-009 and PD-013 to PD-016 say; before, the device kept the reports that it had sent. |
| 0.18 | 2026-12-13 | WP-011: the app shows the privacy notice, which follows section 4, and the terms of use (SWR-APP-082, SWR-APP-083). G-6 and G-7 are closed: the PO is named as the controller with a contact address from the build's environment, and the pilot invites testers from 15 with a guardian's acceptance of the terms for those under 18 (D-123). A new rule keeps the privacy notice in step with section 4. |
| 0.19 | 2026-12-14 | D-127: from the launch, a payment by Klarna sends the buyer's billing data to Mollie, which passes it on to Klarna. Section 5 plans the data, SVC-005 names it, and SVC-007 adds Klarna as an independent controller. |
| 0.20 | 2026-12-16 | WP-086 (D-134): a learner who tries the app without an account has no contract with us yet, so legitimate interest is the basis for the IP address of their requests to the API, such as for the free tier (PD-020, SWR-API-062). |
| 0.21 | 2026-12-17 | WP-087 (D-134): learners who use the free tier without an account are data subjects whose study stays on the device until they sign in (section 2). PD-007 marks the answers and exams given without an account, which stay only on the device until the sign-in, when the API adds those to free questions (SWR-APP-097, SWR-API-105). In the pilot the app takes the free tier from its own release and asks the API for nothing before the sign-in, so PD-020 names legitimate interest for requests without an account in general. |
| 0.22 | 2026-12-18 | WP-096 to WP-098 (D-140): PD-027, the name, the picture, the licence and the level that a new learner chooses after the first sign-in, stored only on the device for now, with the account that gave them. The privacy notice 1.2 says so. |
| 0.23 | 2026-12-18 | WP-099 (D-140): PD-027 adds the day of the learner's test, which S31 asks for and the app counts down to. The privacy notice 1.2 says so. |
| 0.24 | 2026-12-21 | WP-095 (D-140): the API can keep the answers of PD-027 with the account in the table `profiles`, and deletes them with the account. They reach it once the app sends them with the sync, and the privacy notice changes then, because it says that the answers stay on the phone. G-2 is closed: a new account keeps no name or picture address from the sign-in request. |
| 0.25 | 2026-12-21 | WP-134 (D-140): the app sends the answers of PD-027 with the sync, so the API keeps them with the account and every device of the account gets them. The privacy notice 1.3 says so. |
| 0.26 | 2026-12-21 | WP-132: the answers of the checks in Boken are answer events in the table `check_answers` on the device (PD-007). They stay on the device until the app uploads them with the sync (SWR-APP-178). PD-028 is the lesson opened last, which Boken shows on top and which never leaves the device. The privacy notice 1.4 says both. |
| 0.27 | 2026-12-21 | D-163: Boken is named Teorikunskap in PD-007 and PD-028, and in the privacy notice 1.5. Nothing else changes. |
| 0.28 | 2026-12-21 | WP-140: PD-029 is the study time of each activity and day, which the plan of Din plan uses and which stays on the device in the pilot (SWR-APP-173, SWR-APP-197). The privacy notice 1.6 says it. |
| 0.29 | 2026-12-21 | WP-125 (D-167, D-168): PD-030 is Din plan's plan of the day: the order and the daily goal that hold for the rest of the day, and the day since when the learner is provklar. It stays on the device with the address of the account. The privacy notice 1.7 says it. |
| 0.30 | 2026-12-22 | WP-136 (D-172): PD-030 also keeps whether the learner has seen the first result, Här står du, so that Home shows it only once for each account. The privacy notice 1.8 says it. |
| 0.31 | 2026-12-22 | WP-149 (D-179): PD-031 is the coach history on the device. The notification of a coach answer is made on the phone and sends nothing. |
| 0.32 | 2026-12-23 | WP-126 (D-184): PD-007 holds the questions marked in an exam in progress, and PD-032 is the time chosen for the latest exam, which stays on the device. The privacy notice 1.9 says both, and that the coach history (PD-031) is on the phone, which 1.8 left out. |
| 0.33 | 2026-12-23 | WP-156 (D-191, D-192): each account that signs in on a device has a store of its own there, with its answers and its small choices, and secure storage holds which account each store belongs to (PD-001, PD-027, PD-030, PD-032). Nothing new is collected, but the data of several accounts can lie on one phone at once, until the app is removed. After a sign-out, the app shows the study of the last account. The privacy notice 1.10 says it. |
| 0.34 | 2026-12-23 | WP-074 and WP-075 (D-189, D-196): PD-033 is the answers about road signs, which stay on the device. A round of road signs counts as study time (PD-029), as SWR-APP-173 says. The privacy notice 1.11 says what the answers are used for. |
| 0.35 | 2026-12-24 | WP-158 (D-198): the app is named Teoriproffs, also in the description that Mollie receives. The privacy notice 1.12 and the terms of use 1.1 say the new name. No data changes. |
| 0.36 | 2026-12-25 | WP-080 (D-203): an order is for 1, 3 or 12 months, and the description that Mollie receives says so (PD-025). |
| 0.37 | 2026-12-25 | WP-080 (D-203): the system processes no identity numbers and no date of birth from an eID, and Idura (SVC-004) is not used. The data of the launch has the gift code in place of a purchase by a guardian, and the picture of the official result. |
| 0.38 | 2026-12-25 | WP-167 (D-207): PD-034 is the purchases on the device, with the access that has ended and the receipt that the learner makes as a file. The privacy notice 1.13 says it. |
