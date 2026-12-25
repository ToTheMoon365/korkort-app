# @teoriproffs/api

The backend (ADR-003). WP-010 adds sign-in for the pilot's invited testers: one-time codes by email, the invitation that lets a tester create an account, the tester's entitlement to car B, and device sessions. It also adds the admin functions that invite testers and end their access, which the business owner uses through the scripts in [tools/admin](../../tools/admin/README.md).

The API runs on Node.js 26 with Hono, Better Auth and Drizzle on PostgreSQL. The tests call the API's routes in the test process against PGlite, PostgreSQL built for WebAssembly, so they need no database server. Other packages' tests use the same test API through `@teoriproffs/api/testing`, as the tests of the admin scripts do.

## Sign-in

The app signs in through Better Auth's routes under `/api/auth`:

| Route | Does |
|---|---|
| `POST /api/auth/email-otp/send-verification-otp` with `{ "email", "type": "sign-in" }` | Sends a sign-in code to the address |
| `POST /api/auth/sign-in/email-otp` with `{ "email", "otp" }` | Signs in, and returns the session token, `newAccount`, which says whether the code created the account (SWR-API-107), and `chosenName`, the name that the learner chose, or `null` (SWR-API-108) |
| `GET /api/auth/get-session` with `Authorization: Bearer <token>` | Returns the session and the user, or `null` |
| `POST /api/auth/email-otp/request-email-change` with `{ "newEmail" }` and the session | Sends a code to the new address (SWR-API-015) |
| `POST /api/auth/email-otp/change-email` with `{ "newEmail", "otp" }` and the session | Changes the address with that code, and sends a notice to the old address |

The rules:

- A code has 6 digits, is valid for 10 minutes and works once (SWR-API-009). The database keeps it hashed.
- After 5 wrong attempts, the code no longer works, not even the right one (SWR-API-010).
- An address gets at most 5 codes an hour (SWR-API-011). The sixth request gets status 429 before Better Auth makes a new code, so the code sent last still works. A lock per address in PostgreSQL keeps requests that arrive together from passing the limit.
- A code goes only to an address that has an account or a valid invitation. The answer is the same for every address.
- A session ends 90 days after its last request (SWR-API-014), because every request moves its end. The API keeps no IP address or user agent of a session.
- A change of address follows the same rules for its code, which goes only to the new address. A code to an address that another account has is never sent, and the answer is the same. The device keeps its session, now with the new address. The notice to the old address does not name the new one, and if it cannot be sent, the log says so without an address.

## Invitations and entitlements

In the pilot, only an address with an unused invitation sent less than 30 days ago can get an account (SWR-API-012). Better Auth creates the account at the first sign-in, and a hook refuses it without such an invitation.

At every sign-in, the API uses the valid invitations of the address. For each one it gives the account an entitlement to car B (`se-b`) with the source `invitation`, until the invitation's end date (SWR-API-013). Because this runs at every sign-in, a sign-in that failed between the new account and its entitlement completes at the next one, and a new invitation to an existing account extends the access.

## Admin functions

The admin routes under `/api/admin` need the session of a staff account (SYS-149), sent as a bearer token. Without a session they answer 401, and to an account that is not a staff account 403. Two-factor authentication and the log of staff access follow with SWR-API-088 and SWR-API-089 (WP-036).

| Route | Does |
|---|---|
| `POST /api/admin/invitations` with `{ "emails", "accessEndsOn" }` | Stores an invitation for each address and sends it by email (SWR-ADM-007). The addresses are trimmed, put in lowercase and taken once. The end date is a date such as `2027-03-31`, today or later in Sweden. |
| `GET /api/admin/invitations` | Every invitation, the newest first, with its state: `sent` while it can still create an account, `used`, or `expired` 30 days after sending (SWR-ADM-008) |
| `GET /api/admin/entitlements?email=` | The entitlements of the account with the address, and whether each holds now |
| `POST /api/admin/entitlements/<id>/end` | Ends access that the business owner gave before its end date (SWR-ADM-026) |
| `POST /api/admin/accounts/move` with `{ "from", "to" }` | Gives a tester's account a new address (SWR-ADM-009). The account keeps its entitlements and answers, and all its device sessions end (SWR-API-016). It answers 404 when no account has the old address, and 409 when another account has the new one. |

An invitation is stored only when its email was handed to the email service, so every invitation on the list was sent. The addresses that the service refused come back with the reason, and the answer is 502 when it refused them all.

Ending access sets the entitlement's `ended_at` to the time of ending (SWR-API-103). The access then ends at that time instead of at the end of its last day, and the account, its sessions and its answers stay, so the tester can still sign in and keeps their history if the access is given again. A new invitation to the same address gives a new entitlement at the next sign-in. Only access that the business owner gave can be ended: a purchase ends with a refund (SWR-ADM-017).

### Staff accounts

The table `staff` lists the accounts that may use the admin functions. Only someone who can reach the service's database adds one, so the first staff account comes from the operator:

```sh
DATABASE_URL=postgres://... pnpm --filter @teoriproffs/api staff:add owner@example.org
```

The command creates the account when the address has none. The staff member then signs in with a code by email, as a tester does.

## Content releases and the free tier

In the pilot the app carries its content releases (SWR-APP-112). The API holds the same releases, which the service reads at its start from the folder in `CONTENT_RELEASES` (WP-086). The folder holds release archives as `pnpm content:release` writes them: `<archive>/<number>/release.json` for each package. A release in an older format is left out, because it has no free tier, and a release that does not parse stops the start. Without the setting, the API holds no releases.

| Route | Does |
|---|---|
| `GET /api/packages/<id>/free-tier` | The free tier of the package from its newest release, without a session (SWR-API-062, D-134): `package`, `release`, `testAreas`, the free exam's `examFormat`, the `practiceQuestions` and `examQuestions` with all their content, and the wording of the `provisions` that they cite. It answers 404 when the API holds no release of the package, or its newest release has no free tier. |

No other content of a package comes without a session. The free tier holds no other question, and the coach needs an account (D-134). The pilot app takes the free tier from the release that it carries, so it asks this route for nothing (WP-087). The route is ready for the launch, when the app no longer carries the content. The route serves no images: in the pilot the app carries them, and at the launch the files of a release come through links (SWR-API-061).

## Sync

A device syncs with `POST /api/sync` and its session as a bearer token:

```json
{ "cursor": 1234, "events": [ ... ], "settings": { "values": { ... }, "changedAt": 1781000000000 }, "profile": { "values": { ... }, "changedAt": 1781000000000 } }
```

- `events` are the device's new answer events, as `@teoriproffs/local-store` stores them, at most 1000 at a time. The API stores each one once, by the ID that the device made, with its content version, and confirms every ID that it has, also one that came before (SWR-API-006, SWR-API-064).
- An answer that the device made without an account, before it signed in, carries `"withoutAccount": true` (SWR-APP-097). It joins the account only when its question is in the free tier of its own release (SWR-API-063, SWR-API-105). The others come back in `refused` and never join, so the device need not send them again. One from a release that the API does not hold is neither confirmed nor refused, so the device sends it again later.
- `settings` are the learner's settings with the time of their change: the interface language, the secondary language (D-117), the read-aloud speed, the reminder times and the appearance. The newest change wins (SWR-API-068).
- `profile` holds the answers of a new learner's first questions (S31, D-140) with the time of their change: `name`, at most 40 characters; `picture`, the name of one of the app's eight drawings, such as `scarf`; `licence`, `B`; `level`, `begun`, `some` or `soon`; and `testDate`, such as `2027-03-14`. Each is `null` when the learner has not given it. The newest change wins, and a value outside these is refused with 400 (SWR-API-106). The table `profiles` keeps them, and the deletion of the account deletes them.
- The answer has a new `cursor`, the answer events from the account's other devices since the old one, the settings and the answers of the first questions when they changed, and the entitlements that hold now, with their packages and end dates (SWR-API-065, SWR-API-007).
- A sync with `"cursor": null` is a restore: it returns all answer events, the settings, the answers of the first questions and the entitlements of the account (SWR-API-066).

Every change gets its place from one PostgreSQL sequence, `sync_changes`, and the syncs of one account run one at a time under a lock, so a device never skips a change. An event dated more than a day in the future is refused.

## Error reports and official results

The app sends these with the learner's session as a bearer token. Without a session the routes answer 401.

| Route | Does |
|---|---|
| `POST /api/error-reports` with `{ "id", "questionId", "contentVersion", "contentLanguage", "category", "comment" }` | Stores an error report as `new` (SWR-API-001, SWR-API-002). The category is one of `wrong-answer`, `explanation`, `translation`, `image` and `other`, and the comment is optional, up to 500 characters. The optional `id` is the UUID that the device gave the report: a report with the ID of one that the API holds was sent again after a lost response, and the API answers 201 without storing it twice (SWR-APP-054). |
| `POST /api/official-results` with `{ "id", "testDate", "licenceCategory", "attempt", "passed", "readiness" }` | Stores the result of an official theory test with the account (SWR-API-004). `readiness` is the readiness estimate on the test date in percent, or `null`. The date cannot be in the future. The optional `id` works as for an error report. |

An error report names the account only by its analytics ID, a random ID in `users.analytics_id` (PD-012). When an account is deleted, its reports lose the analytics ID and the comment, and the rest stays as part of the content's history (PD-015). A trigger in the migration empties the comment.

The admin handles the reports:

| Route | Does |
|---|---|
| `GET /api/admin/error-reports` | Every report, the newest first, with its state, the time when it was resolved, and whether it has been open for more than 7 days (SWR-ADM-004, SWR-ADM-006) |
| `POST /api/admin/error-reports/<id>/state` with `{ "state" }` | Sets the report to `accepted`, `rejected` or `fixed`, and stores the change with its time (SWR-ADM-005, SWR-API-002). A rejected or fixed report is resolved. |

The PO chose these categories (D-118).

## Surveys and reasons for stopping

The business owner shows short surveys to a group of testers, and the app asks a learner who comes back after a break of 14 days or more for the reason (WP-035). The answers are stored under the analytics ID only, apart from the account data (SWR-API-073, SWR-API-074, PD-016).

| Route | Does |
|---|---|
| `POST /api/survey-replies` with `{ "surveyId", "answers", "repliedAt" }` | Stores the learner's answers to a survey of their group, one for each question in order: the number of the chosen option from 0, the rating from 1 to 5, the free text up to 500 characters, or `null` for a question left out. `answers: null` dismisses the survey. The API keeps the first reply of each account, so a reply that the app sends again is stored once. It answers 404 to a survey that is not for the account, and 400 to answers that do not fit the questions or answer none. |
| `POST /api/stop-reasons` with `{ "id", "occasion", "reasons", "text", "givenAt" }` | Stores the reasons for stopping once by the ID from the device. `occasion` is `break`, after 14 days or more without use (SWR-APP-121), or `deletion`. `reasons` holds some of `passed-the-test`, `took-a-break`, `did-not-help`, `other-app-or-book` and `something-else`, the proposal of the UX specification (S23) that the PO confirms, and `text` is up to 500 characters. An answer with neither is a skip, which the app does not send. |

The sync answers with `survey`: the oldest active survey of the account's group that it has neither answered nor dismissed, with its ID, last day and questions, or `null` (SWR-API-072). The API removes email addresses, phone numbers and identity numbers from the free texts before it stores them, like the coach does. When an account is deleted, its replies and reasons lose the analytics ID through the foreign keys, and triggers in the migration empty the free texts; the options and ratings stay as anonymous counts.

| Route | Does |
|---|---|
| `POST /api/admin/surveys` with `{ "name", "questions", "endsOn", "accountsOpenedFrom", "accountsOpenedTo" }` | Creates a survey of 1 to 5 questions, each `single-choice` with 2 to 8 `options`, `rating` from 1 to 5, or `free-text` (SWR-ADM-013). The group is the accounts opened from and to the days in Swedish time, each optional, or every account. `wouldPay` on a single choice names the options that mean that the learner would pay, and `appRating: true` marks the rating of the app; the pilot exit report counts them (D-040). The app shows the survey until `endsOn`. |
| `GET /api/admin/surveys` | The surveys, the newest first, with whether they are shown and the number of answers and dismissals. |
| `GET /api/admin/surveys/<id>` | The answers to each question: the count of each option, the count of each rating with the mean, and the free texts, the newest first (SWR-ADM-014). |
| `POST /api/admin/surveys/<id>/close` | Closes the survey, so that the sync no longer gives it. |
| `GET /api/admin/stop-reasons` | The number of answers, the count of each reason and the free texts, the newest first (SWR-ADM-015). |

## App sessions and crash reports

The app reports its own measures with the learner's session as a bearer token (WP-034). It queues them in the outbox of its local store, and the next sync sends them, so a crash that ends the app is reported at the next start. Without a session the routes answer 401.

| Route | Does |
|---|---|
| `POST /api/app-sessions` with `{ "id", "startedAt", "appVersion", "platform", "osVersion" }` | Stores the start of an app session (SWR-APP-131) under the account's analytics ID (SWR-API-070). The app starts a session when it starts, and again when it comes back to the foreground after 30 minutes or more in the background. |
| `POST /api/crash-reports` with `{ "id", "sessionId", "occurredAt", "fatal", "appVersion", "platform", "osVersion", "errorName", "message", "stack" }` | Stores a crash or an unhandled error in an app session (SWR-APP-132). `fatal` tells whether the error ended the app. The message is at most 500 characters and the stack at most 8000. |

The IDs are UUIDs from the device, and the times are milliseconds since 1970. Both routes answer 201 with the ID, also when the API already has it, and 400 to a time more than a day in the future. A session names the account only by its analytics ID (PD-013), and a crash report names only its session (PD-014). The app removes email addresses, sign-in codes, tokens and quoted text from a report before it queues it (SWR-APP-133).

| Route | Does |
|---|---|
| `GET /api/admin/crash-free?week=2027-02-08` | The app sessions that started in the week from Monday to Sunday in Swedish time that holds the date, by default this week; how many of them had a crash, an error that ended the app; and the share without a crash in percent, with one decimal, or `null` for a week without sessions (SWR-API-075). SYS-132 asks for at least 99.5%. |

A daily job deletes the crash reports that are more than 90 days old (PD-014):

```sh
DATABASE_URL=postgres://... pnpm --filter @teoriproffs/api crash:retention
```

## Product metrics

A daily job counts the product metrics of each day in Swedish time (SWR-API-069): the accounts opened, the daily, weekly and monthly active accounts, the active accounts without access, the purchases, the accounts with paid access, and the share of the free accounts that bought within 30 days (D-041). The hosting runs it once a day after midnight in Sweden. It counts the day before, and the days that it missed since the last day it counted, at most 31 days. With a date, it counts that day again:

```sh
DATABASE_URL=postgres://... pnpm --filter @teoriproffs/api metrics:daily
DATABASE_URL=postgres://... pnpm --filter @teoriproffs/api metrics:daily 2027-02-10
```

The job reads the accounts, the app sessions and the entitlements, and stores only the counts in `daily_metrics`, with no account or analytics ID (SWR-API-070). The active accounts are counted by the analytics ID of their app sessions. A purchase is an entitlement from a paid source (SWR-API-041): a web, store or guardian purchase, or a gift code; the entitlements that one purchase gives at the same time count once. The cohort of a day is the accounts opened 30 days before it that no invitation, school licence or free access code gave access to before the end of the day, and they converted when they bought within 720 hours of opening.

| Route | Does |
|---|---|
| `GET /api/admin/metrics?from=2027-02-01&to=2027-02-28` | The counted days of the period, by default the 30 days up to yesterday in Sweden, as `{ "from", "to", "days" }`. Each day has `day`, `newAccounts`, `dailyActive`, `weeklyActive`, `monthlyActive`, `activeFree`, `purchases`, `paying`, `cohort`, `converted` and `conversion`, the converted share in percent with one decimal or `null` without a cohort (SWR-ADM-010). A period has at most 366 days. |

## Updates of the app

The API is the app's update server (ADR-010, WP-012). It serves updates over the air with version 1 of the Expo Updates protocol from the EU, so no tester data goes to Expo. The routes need no session, because the app asks for updates before anyone signs in.

| Route | Does |
|---|---|
| `GET /api/updates/manifest` | Answers with the latest update for the platform and the runtime version in the headers `expo-platform` and `expo-runtime-version` (SWR-API-099). The answer is `multipart/mixed` with one part, `manifest`, which holds the manifest byte for byte as it was signed, with the signature in the header `expo-signature`. It answers 204 when there is no update, 400 without a platform or a runtime version, and 406 to another protocol version or to a client that does not accept `multipart/mixed`. |
| `GET /api/updates/assets/<key>` | A file of an update by its SHA-256 in hexadecimal. A file never changes, so clients may keep it for a year. |

The latest update is the one with the newest creation time. The server also serves it to an app that already runs it, and expo-updates sees from the ID that it has it. The server never signs anything: the publish command signs each manifest with the business owner's key, and the API stores the signature with the manifest (SWR-API-100). So the server needs no private key, and it sends no directives such as `rollBackToEmbedded`, which would need one. A rollback publishes an earlier update again instead. For each update, the API counts the requests that got it, without the IP address or any ID of the device (PD-023).

| Route | Does |
|---|---|
| `POST /api/admin/updates` with `{ "platform", "storeSchema", "manifest", "signature", "rollbackOf", "files" }` | Stores an update with the files that the API does not have yet, in base64. It answers 201, 400 to a manifest that does not parse or a file whose hash differs from the manifest's, and 409 with `refused` and the reason to an update that exists, that lacks a file, that is not newer than the latest update for its runtime version and platform, or whose local store has a lower schema version than the latest update's (SWR-API-101). |
| `GET /api/admin/updates` | Every update, the newest first, with the schema version of its local store and the number of requests that got it |
| `GET /api/admin/updates/<id>` | An update with its manifest, which a rollback publishes again |

The table `app_updates` holds each manifest as text with its signature, and `app_update_assets` holds each file once, by its hash. An update that changes only the code therefore adds only its bundle.

## Prices, orders and payments

The API sells each package for 1, 3 or 12 months (D-203), with Mollie's hosted checkout for Swish and cards (ADR-007, WP-028). A country with more than one package also has a bundle of them all. In the pilot the catalogue holds the car B package of Sweden, and every payment is a test payment: `createApp` refuses to start in the pilot with Mollie's live key (SWR-API-039, D-039). The options `payments` and `catalogue` of `createApp` give Mollie, the addresses of the checkout and the packages. Without `payments`, the checkout tokens, the orders and the webhook answer 503.

| Route | Does |
|---|---|
| `GET /api/prices` | The prices that the web checkout shows (SWR-WEB-001): for each priced package and bundle, the packages that it gives, the period, the price with VAT and the VAT, in öre. It needs no session. |
| `POST /api/checkout-tokens` | A checkout token for the signed-in learner, which tells the web checkout whose purchase it is (SWR-WEB-002). The app no longer asks for one, because a store app may not lead to the web checkout (D-204). It holds for 60 minutes, and the API keeps only its hash. It answers 201 with the token, its expiry and `url`, the address of the web checkout's first page from the option `checkoutUrl`, with the token in the fragment as `#token=<token>` (D-126). It answers 401 without a session. |
| `POST /api/orders` with `{ "checkoutToken", "product", "months" }` | Creates an order with the price from the price table, never from the request (SWR-API-034), and the payment at Mollie. It answers 201 with the order and Mollie's `checkoutUrl`, 401 to a token that does not hold, 404 to an unknown product, 409 to a product without a price for the period, and 502 when Mollie cannot create the payment. |
| `GET /api/orders/<id>` | The order and the status of its payment, for the web checkout's result page (SWR-WEB-006). The order's random ID is the key. |
| `POST /api/payments/webhook` | Mollie's call with the payment's ID only. The API fetches the payment from Mollie and trusts nothing else (SWR-API-035). It answers 200, also to an unknown ID as Mollie recommends, and 503 when it cannot fetch the payment, so that Mollie calls again. |

A paid order gives an entitlement to each of its packages with the source `web-purchase`, from the time of payment (SWR-API-037). However often Mollie calls, an order gives each package once (SWR-API-036). The access holds until the end of the Swedish day on which its period ends, so it never ends before the period has passed: a payment on 10 February gives 3 months until 10 May. A day that the end month lacks becomes the month's last day. The rule is `lastDayOfPeriod` in `@teoriproffs/core`, which the app shows the last day with before the purchase. Nothing renews it. The API gives no access for a payment of another amount than the order's, nor to an account deleted since the order.

Mollie receives the amount, the currency, a description such as "Teoriproffs, behörighet B, 3 månader", the order ID and the two addresses, and no personal data (PD-025). The buyer enters card details only on Mollie's page (SWR-API-040). The tests never call Mollie: `fakeMollie()` in `@teoriproffs/api/testing` answers with the shapes of Mollie's API reference.

| Route | Does |
|---|---|
| `GET /api/admin/prices` | Every package and bundle for each period, with its price or `null` (SWR-ADM-016) |
| `POST /api/admin/prices` with `{ "product", "months", "amount" }` | Sets the price with VAT in öre, from 1 to 10,000 kronor. Each price includes Swedish VAT of 25% (ADR-007, section 5). |

## The coach

The AI gateway is a module of the API (ADR-005). It runs the core of `@teoriproffs/coach`, which checks the question, builds the grounded request, reads the model's answer and applies the daily limit and the monthly cap. The API adds the route, the storage, the model and the admin functions.

A learner asks with `POST /api/coach` and the session as a bearer token:

```json
{ "packageId": "se-b", "release": 12, "questionId": "...", "language": "sv", "text": "Varför gäller inte högerregeln här?" }
```

- The route needs a session (401), a valid question (400) and access to the package (403). It answers 503 while the coach is off, which it is until it has passed the quality gate (ADR-005, section 3): `createApp` gets no `coach` option until then.
- The answer streams as `application/x-ndjson`: one event of the coach protocol per line, `text` and `source` events as they arrive, and `end` or `error` with the questions left today (SWR-AI-006, SWR-AI-010).
- An answered question is stored in the learner's conversation about the practice question, with contact details replaced (SWR-AI-023). The latest three turns go to the model with the next question about it.
- The API keeps the questions of each learner and day, and the cost of each month in US dollars before VAT, in single statements, so parallel questions cannot pass the limit (SWR-AI-009, SWR-AI-011).

### The model

`bedrockModel` calls Claude Haiku 5.5 through Bedrock's EU inference profile from Paris, `eu-west-3`, with Anthropic's SDK for Bedrock (SWR-AI-026). It signs with the keys of an IAM user that may only call that model, never with a Bedrock API key from the environment. The tests replay recorded answers in Bedrock's event stream format and call no live model.

### Limits, costs and the warning

The admin shows the month's cost, the cap and the share used, and sets the daily limit and the cap (SWR-ADM-001 to SWR-ADM-003):

| Route | Does |
|---|---|
| `GET /api/admin/coach` | The month, its cost, the monthly cap, the share used and the daily limit |
| `POST /api/admin/coach/limits` with `{ "dailyLimit", "monthlyCap" }` | Sets either or both. The daily limit is a whole number from 0 to 1000, and the cap is in US dollars before VAT, at most 36, which is about SEK 500 with VAT (D-042). |

The defaults are 20 questions a day and the cap of 36 dollars. When the month's cost first reaches 80% of the cap, the business owner gets one email for the month, also if the cap is raised later (SWR-AI-014). If the email fails, the next call tries again.

### Retention and logs

A daily job deletes the conversations whose last message is more than 90 days old (SWR-AI-024), and the counts of questions of earlier days:

```sh
DATABASE_URL=postgres://... pnpm --filter @teoriproffs/api coach:retention
```

The API logs JSON lines with token counts, costs, refusal reasons and error names, and never a sign-in code, a session token or the text of a question or an answer (SWR-API-091, SWR-AI-025). `services/api/test/logs.test.ts` searches the log of a test run for them.

## Database

`src/db/schema.ts` defines the tables. After a change to it, `pnpm --filter @teoriproffs/api db:generate` writes a new migration to `drizzle/`. A released migration never changes. The tests run every migration on a new database.

The deployment brings the service's database up to date before it starts a new version of the API, so that two containers never migrate at the same time:

```sh
DATABASE_URL=postgres://... pnpm --filter @teoriproffs/api db:migrate
```

The database records the migrations that it has, so a second run changes nothing.

## Email

The API sends email through the `Mailer` interface, and the tests keep the emails in memory. The service sends through Scaleway's Transactional Email in Paris (`src/scaleway.ts`, SWR-API-080). Each email has the text and the same text as HTML, with the sender name Teoriproffs and the address in `MAIL_FROM`. Scaleway takes the email and delivers it later, so the API sees only a refusal: an error named `EmailRefused` with the status and Scaleway's reason, never the text of the email.

Scaleway needs our own sending domain with SPF, DKIM and DMARC records (ADR-003). Until the domain exists and the pilot's server runs (D-116), SWR-API-009 stays approved: the code is made and handed to the mailer, but no email has left the API.

The sign-in email is in Swedish and then in English.

## Running the service

The container runs the API with `pnpm --filter @teoriproffs/api start` (ADR-003). It serves HTTP on its port, and Scaleway's platform in front of it takes the HTTPS connections. It reads its settings from the environment. The secrets come from Scaleway's secret environment variables, never from the repository.

| Variable | Holds | Secret |
|---|---|---|
| `PORT` | The port, 8080 by default. Scaleway's containers set it. | No |
| `DATABASE_URL` | The address of the PostgreSQL database, such as `postgres://user:password@host:5432/teoriproffs` | Yes |
| `AUTH_SECRET` | At least 32 random characters that Better Auth signs with | Yes |
| `PUBLIC_URL` | The public address of the API | No |
| `APP_URL` | The web page where testers download the app, which the invitations link to | No |
| `SCW_SECRET_KEY` | The secret key of a Scaleway API key that may only send email in the project | Yes |
| `SCW_DEFAULT_PROJECT_ID` | The ID of the Scaleway project with the checked sending domain | No |
| `MAIL_FROM` | The address that sends, on the checked domain | No |
| `CONTENT_RELEASES` | The folder with the archives of the content releases, which the API reads at its start. Optional: without it, the API holds no releases. | No |

- The addresses must use https, except on `localhost` for a local run (SWR-API-086).
- When a setting is missing or wrong, the script names the variable without its value and exits with code 2.
- On SIGTERM the server takes no new connections, and it stops when the open requests have ended.
- The coach stays off until it has passed the quality gate (ADR-005, section 3).

`GET /health` answers `{ "ok": true }` while the database answers, and 503 with `{ "ok": false }` when it does not (SWR-API-097). The container platform and the uptime monitor call it.

An unexpected error goes to the log with the error's name only, and the answer is 500. Better Auth's warnings and errors also go to the log as JSON lines, with the name of an error but not its message, which may quote a query with a session token (SWR-API-091). Nothing goes to the console in another form.
