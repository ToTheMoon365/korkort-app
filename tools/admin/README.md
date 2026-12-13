# Admin scripts

The business owner's admin functions in the pilot (ADR-001): invitations, the ending of given access, error reports, the coach's limits and costs, the share of app sessions without a crash, and the app's updates. The scripts call the API's admin routes with the session of a staff account (SYS-149), and the API does the work. From the launch, the admin web app replaces them.

## Sign in

The operator first makes the business owner's address a staff account (`pnpm --filter @kortklar/api staff:add`, see the [API's README](../../services/api/README.md#staff-accounts)). Then:

```sh
pnpm admin sign-in owner@example.org --api https://api.example.org
```

The API sends a code by email, and the script asks for it. `KORTKLAR_API_URL` can name the API instead of `--api`. The script keeps the session in `~/.config/kortklar/admin-session.json`, or under `XDG_CONFIG_HOME` when it is set, in a file that only you can read. The session ends 90 days after its last use. `pnpm admin sign-out` ends it at once, also at the API.

## Invitations

```sh
pnpm admin invite --until 2027-03-31 anna@example.org bo@example.org
pnpm admin invite --until 2027-03-31 --file testers.txt
pnpm admin invitations
```

`invite` stores an invitation for each address and sends it by email (SWR-ADM-007). The email links to the page where testers download the app, and says that the invitation is valid for 30 days and that the access lasts up to and including the date after `--until`. A file lists one or more addresses on each line, separated by spaces, commas or semicolons, and `#` starts a comment. The script names every address that the email service refused, and you can invite those again.

`invitations` lists every invitation, the newest first, as `sent`, `used` or `expired` (SWR-ADM-008), with the time of sending in Swedish time and the last day of the access.

## Ending access

```sh
pnpm admin end-access anna@example.org
```

`end-access` ends the access that the tester got from invitations before its end date (SWR-ADM-026). The access ends at once, and the tester keeps the account and their answers and can still sign in. A new invitation gives access again.

## Moving an account

```sh
pnpm admin move-account anna@example.org anna.svensson@example.org
```

`move-account` gives a tester's account a new address, for a tester who can no longer use the old one (SWR-ADM-009). The account keeps its access and its answers, and every device session ends, so the tester signs in again with the new address (SWR-API-016). A tester who still reads the old address changes it in the app instead, with a code sent to the new address.

## Error reports

```sh
pnpm admin reports
pnpm admin report <id> fixed
```

`reports` lists the error reports from the learners, the newest first (SWR-ADM-004). Each shows:

- its state and the time of the report;
- the question, the content version and language, and the category;
- the comment and the report's ID;
- how long it took to resolve, or how long it has been open, with `OVER 7 DAYS` when it has been open for more than 7 days, because D-040 asks that every content error is resolved within 7 days (SWR-ADM-006).

`report` sets a report to `accepted`, `rejected` or `fixed` (SWR-ADM-005). A rejected or fixed report counts as resolved.

## The coach

```sh
pnpm admin coach
pnpm admin coach-limit 20
pnpm admin coach-cap 36
```

`coach` shows the AI cost of the month, the monthly cap and the share of it used, in US dollars before VAT, and the daily limit (SWR-ADM-003). `coach-limit` sets the number of coach questions per learner and day, from 0 to 1000 (SWR-ADM-001). `coach-cap` sets the monthly cap, at most 36 dollars, which is about SEK 500 with VAT (D-042, SWR-ADM-002). At 80% of the cap, you get one email for the month, and at the cap the coach stops answering until the next month or until you raise it.

## Crash-free sessions

```sh
pnpm admin crash-free
pnpm admin crash-free 2027-02-08
```

`crash-free` shows the app sessions of the week from Monday to Sunday, in UTC, that holds the date, by default this week, how many of them had a crash, and the share without a crash (SWR-API-075). SYS-132 asks for at least 99.5% each week, and the script says `BELOW` when the share is lower. TC-APP-101 reads it each week of the pilot.

## Updates of the app

```sh
pnpm admin update-publish --key ~/kortklar/code-signing-key.pem
pnpm admin updates
pnpm admin update-rollback <id> --key ~/kortklar/code-signing-key.pem
```

`update-publish` exports the learner app with `expo export`, builds the manifest, signs it with the code signing key and sends it with its files to the API's update server (ADR-010, SWR-API-100). It takes the runtime version from `expo.runtimeVersion` in `apps/learner/app.json`, or from `--runtime-version`, and publishes for Android unless `--platform ios` is given. `--from <folder>` publishes an earlier export instead of exporting again. The key is the private key in PEM whose certificate the app holds. Give it with `--key` or in `KORTKLAR_UPDATE_KEY`. It stays on your computer, outside the repository, and only the signature goes to the API.

Each update records the schema version of the local store (`packages/local-store`) that its code needs. The API refuses an update whose schema version is lower than the latest update's, because apps that already migrated their store could not open it (SWR-API-101).

`updates` lists the updates, the newest first, with the schema version and the number of requests that got each. `update-rollback` publishes an earlier update again under a new ID and the current time, signed anew, so that the apps load it instead of a bad update. The API refuses a rollback, like any update, that would lower the schema version. Then fix forward with a new update.

The app does not ask for updates yet. Part 2 of WP-012 sets the update server, the runtime version and the certificate in `app.json`, and builds the APK with expo-updates.

## Tests

`admin.test.ts` runs the commands against the API in the test process (`@kortklar/api/testing`), with PGlite and a mailbox in memory. It runs the procedure of TC-ADM-002, whose system test runs against the deployed API with real email. `updates.test.ts` runs TC-API-056: it publishes an export with a key that the test makes, and checks the signature with the key's public key.
