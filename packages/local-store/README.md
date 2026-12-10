# @kortklar/local-store

The learner's local store on the device (WP-006). It holds the installed content release of each package, with its questions, road signs and theory sections, and the learner's answers as events. Study runs on this store alone, so it is fast and works without a connection (ADR-001, principle 1).

The code in `src` runs on Hermes in the learner app. Hermes lacks some built-ins of ES2023, such as `Array.prototype.toSorted`, so the code uses only the built-ins of ES2022, which its `tsconfig.json` enforces. It reaches SQLite only through the `Database` interface, which is the synchronous part of expo-sqlite's `SQLiteDatabase`, so the app passes its database as it is. The tests in `test` give the store the SQLite built into Node.js through the same methods, so the same SQL runs in the tests and on the device.

## Opening the store

Each time the app opens the database, it runs `migrate(db)` before any other call. The schema has one step per version, and SQLite's `user_version` records how many steps the device has run. Each step runs once, in a transaction. A released step never changes: a change to the schema is a new step at the end. The store refuses a database from a newer version of the app.

## In the app

The app opens the store once, in [StoreProvider](../../apps/learner/src/store/StoreProvider.tsx). It opens the SQLite database `kortklar.db`, runs `migrate(db)` and passes every release that the build carries to `installRelease`. Screens get the store with `useStore()`. The development build carries a release of the [test package](../test-package/README.md), and a production build carries none yet.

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
| `installedRelease(db, package)` | The release on the device: its number and format, the package definition with the exam format, and the wording of the cited provisions |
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

Triggers in the schema refuse any change to an event and any deletion. The upload of SWR-APP-078 will therefore record the API's confirmations in a table of their own. `answerEvents(db, package)` returns the events oldest first, in the shape that the core's estimates take.

The app passes `Date.now()` and random bytes, for example from expo-crypto. The tests pass fixed values.
