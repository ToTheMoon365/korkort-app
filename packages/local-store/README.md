# @teoriproffs/local-store

The learner's local store on the device (WP-006). It holds the installed content release of each package, with its questions, road signs and theory sections, the learner's answers as events, and the exam simulations (WP-008). Study runs on this store alone, so it is fast and works without a connection (ADR-001, principle 1).

The code in `src` runs on Hermes in the learner app. Hermes lacks some built-ins of ES2023, such as `Array.prototype.toSorted`, so the code uses only the built-ins of ES2022, which its `tsconfig.json` enforces. It reaches SQLite only through the `Database` interface, which is the synchronous part of expo-sqlite's `SQLiteDatabase`, so the app passes its database as it is. The tests in `test` give the store the SQLite built into Node.js through the same methods, so the same SQL runs in the tests and on the device.

## Opening the store

Each time the app opens the database, it runs `migrate(db)` before any other call. The schema has one step per version, and SQLite's `user_version` records how many steps the device has run. Each step runs once, in a transaction. A released step never changes: a change to the schema is a new step at the end. The store refuses a database from a newer version of the app.

| Version | Adds |
|---|---|
| 1 | The releases with their items, and the answer events (WP-006) |
| 2 | The exams and the answers of the exam in progress (WP-008) |
| 3 | The saved questions (WP-037) |
| 4 | The outbox of reports that wait for the API (WP-024) |
| 5 | The sync: the events that the API has, the cursor and the entitlements (WP-026) |
| 6 | The surveys and the last use of the app (WP-035) |
| 7 | The mark on answers and exams given without an account, whether an exam is the free exam, and the answers that the API refused (WP-087) |

## In the app

The app opens the store once, in [StoreProvider](../../apps/learner/src/store/StoreProvider.tsx). It opens the SQLite database `teoriproffs.db`, runs `migrate(db)` and passes every release that the build carries to `installRelease`. Screens get the store with `useStore()`. The development build carries the preview of the car B drafts (WP-045) and a release of the [test package](../test-package/README.md), and a production build carries none yet.

The store reads releases with the content schema, so the app's production bundle contains the content schema and Zod. For Android, the store, the content schema and Zod add 0.57 MB of Hermes bytecode, 0.21 MB compressed, to a bundle of 2.38 MB, 1.00 MB compressed, without them. About half of Zod's code is its 64 locales and its JSON Schema conversion, which Metro keeps because it does not remove unused exports. The cold-start test of SWR-APP-126 will show whether this needs a change, such as Metro's tree shaking.

## Content releases

`installRelease(db, data, installedAt)` installs a release that comes from outside the store, such as the release file in the app:

1. It reads the release with `parseRelease` from the content schema, so it refuses a release in another format or of another shape.
2. It installs the release when the device holds no release of the package, an older one, or one that an earlier version of the app stored in another format.
3. It replaces the release and all its items in one transaction, so the app never sees two releases mixed. The answer events stay.

A release that the device already holds, or an older one, is ignored after a look at its format, number and package ID, before it is parsed. The app can therefore offer its release at every start without reading the whole release each time.

The store keeps what the app shows. It leaves out the state and the records of origin and verification, which only the content flow needs. The readers return items in the order of their IDs:

| Function | Returns |
|---|---|
| `installedPackages(db)` | The IDs of the packages whose releases the device holds |
| `installedRelease(db, package)` | The release on the device: its number and format, the package definition with the exam format and the free tier, and the wording of the cited provisions |
| `publishedQuestions(db, package, testArea?)` | The questions, optionally of one test area (SWR-APP-002) |
| `storedQuestion(db, package, id)` | One question |
| `publishedRoadSigns(db, package)` | The road signs |
| `publishedTheorySections(db, package, testArea?)` | The theory sections, optionally of one test area |

## Answer events

`recordAnswer(db, answer, { now, random })` stores the learner's answer as an event and returns it (SWR-APP-077). The app shows the feedback from the returned event, so the event is stored before the feedback appears.

| Field | Holds |
|---|---|
| `id` | A UUID version 7 made on the device from the time and 10 random bytes, so that IDs sort by time (RFC 9562) |
| `questionId`, `questionVersion`, `release` | The question, its version and the release that held it |
| `answer`, `correct` | The chosen option, and whether it was correct, decided from the question on the device |
| `sessionId`, `answeredAt` | The session, and the time in milliseconds since 1970. Each answer is at least a millisecond later than the previous answer on the device, so the answers keep their order also when the clock goes back. |

Triggers in the schema refuse any change to an event and any deletion. The upload of SWR-APP-078 will therefore record the API's confirmations in a table of their own. `answerEvents(db, package)` returns the events oldest first, in the shape that the core's estimates take. `sessionAnswers(db, sessionId)` returns the events of one session, oldest first, such as those of a submitted exam.

The app passes `Date.now()` and random bytes, for example from expo-crypto. The tests pass fixed values.

When nobody is signed in, the app passes `withoutAccount: true`, and the store marks the answer (SWR-APP-097). The mark is not part of the event that the core reads. Only the sync sends it, so that the API adds the answer to the account at the sign-in only when its question is in the free tier (SWR-API-105).

## Exam simulations

An exam is a session whose ID is also the session ID of its answer events (WP-008). The core assembles its questions from the package's exam format, and the store keeps them in order with the time limit that the learner chose.

| Function | Does |
|---|---|
| `startExam(db, exam, { now, random })` | Stores a new exam and returns it. The device holds at most one exam in progress, which a partial unique index enforces, and the time limit must be the normal or an extended limit of the exam format (SWR-APP-022). The free exam (`free: true`) follows the exam format of the package's free tier and holds only its exam questions (SWR-APP-096). An exam started with `withoutAccount: true` marks its answers when it is submitted (SWR-APP-097). |
| `ongoingExam(db)`, `storedExam(db, id)` | The exam in progress, or any exam, with its answers. Neither tells which questions are scored (SWR-APP-013). |
| `answerExamQuestion(db, id, answer, now)` | Stores an answer at once, so that the exam survives a restart of the app (SWR-APP-018). A later answer to the same question replaces it (SWR-APP-019). Nothing tells whether it is correct (SWR-APP-015), and the store refuses an answer once the time has run out. |
| `submitExam(db, id, { now, randomBytes })` | Turns each answer into an answer event, in the order of the exam, and marks the exam submitted, in one transaction (SWR-APP-017). An exam whose time ran out counts as submitted at its end, also when the app was closed then. |
| `examOutcome(db, id)` | The result of a submitted exam: pass or fail from the scored questions alone, and the correct answers per test area among all its questions (SWR-APP-020). |
| `submittedExamIds(db, package)` | The IDs of the package's submitted exams, which are the sessions of their answer events. The readiness estimate counts them as exam simulations (SWR-APP-031). |

Until submission the answers stay in a table of their own, because the learner may still change them and answer events never change. A question left without an answer gets no event and counts as wrong, and so does a question that a new release removed from the device during the exam.

## Saved questions

| Function | Does |
|---|---|
| `toggleSaved(db, package, questionId, now)` | Saves the question, or takes it off the saved list when it is on it, with one action (SWR-APP-006). Returns whether it is saved afterwards. |
| `isSaved(db, package, questionId)` | Whether the learner has saved the question |
| `savedQuestionIds(db, package)` | The IDs of the package's saved questions, in the order in which they were saved, for a practice session of only these (SWR-APP-007) |

## Surveys and the reason after a break

A sync brings a survey of the learner's group (SWR-API-072), and the app shows it once at the next start (SWR-APP-120). When the learner opens the app after 14 days or more without use, the app asks why (SWR-APP-121). The replies wait in the outbox until the next sync sends them to `POST /api/survey-replies` and `POST /api/stop-reasons`, and a skipped question sends nothing.

| Function | Does |
|---|---|
| `surveyToShow(db, { today, startedAt })` | The first waiting survey that a sync brought before the start, unless its last day has passed |
| `markSurveyShown(db, surveyId)` | Notes that the app shows the survey, so that it never shows again |
| `replyToSurvey(db, surveyId, answers, clock)` | Queues the answers, or the dismissal when they are null. A survey gets one reply. |
| `dismissUnrepliedSurveys(db, clock)` | Dismisses each survey that was on the screen when the app ended. The app runs it at its start. |
| `lastUse(db)` and `noteUse(db, now)` | When the app was last in use, which only the device keeps (PD-026) |
| `giveStopReason(db, answer, clock)` | Queues the reasons and the text, cut to 500 characters, or returns undefined for a skip |

## Sync with the API

`syncWithApi(db, connection, settings, now)` runs one sync with the API's `POST /api/sync` (WP-025). The app starts it; the store only runs it (WP-026).

1. The answer events that the API has not confirmed go up, oldest first, at most 1000 per request. An event counts as confirmed only when the API has confirmed it (SWR-APP-078), so an answer whose confirmation got lost is sent again, and the API keeps it once. An answer given without an account goes up with `withoutAccount: true`. One that the API refused, because its question is not in the free tier of its release, stays on the device and is never sent again (SWR-APP-097). One from a release that the API does not hold is neither confirmed nor refused, so it goes again with a later sync.
2. Each response brings the answer events from the learner's other devices since the device's cursor, and the device stores them with their own IDs. The first sync of a device has no cursor and restores everything (SWR-APP-085).
3. Settings that another device changed later replace the local ones through the `SettingsPort`, because the settings live outside the store.
4. The entitlements of the response replace those of the previous sync. `endedPackages` names a package whose access ended since then, for the notice of SWR-APP-144.
5. A survey for the learner waits for the next app start (SWR-APP-120). A waiting survey that the API no longer gives, because it was closed, ended or answered on another device, is dropped.
6. Then the waiting reports go to the API (SWR-APP-054). A report that the API took or refused leaves the device; one that it could not take now stops the round and waits with the rest. An error report and an official result go with the ID that the device gave them, so that the API stores one that the device sends again after a lost response once.

When the API cannot be reached, the sync stops and the rest waits for the next one; nothing is lost. `httpConnection({ apiUrl, token, fetch })` is the connection over HTTP with the device's session.

| Function | Does |
|---|---|
| `syncWithApi(db, connection, settings, now)` | Runs one sync and returns what it uploaded, what the API refused, and what it received and sent |
| `unconfirmedEvents(db)` | The answers of this device that the API has neither confirmed nor refused, each with its mark for an answer given without an account |
| `syncCursor(db)` | The last change that the device has from the API, or null before the first sync |
| `deviceEntitlements(db)` | The entitlements of the last sync |
| `httpConnection({ apiUrl, token, fetch })` | The connection to the API over HTTP |

Answers from other devices are marked as such, and a new answer on this device is timed after this device's own latest answer only, so a device whose clock runs ahead cannot move the times here.

The tests in `test/sync.test.ts` sync two device stores with the API on PGlite through `@teoriproffs/api/testing`. Those in `test/free-tier.test.ts` do so with answers and a free exam given without an account, for TC-APP-074.
