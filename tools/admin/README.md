# Admin scripts

The business owner's admin functions in the pilot (ADR-001): invitations, the ending of given access, error reports, the prices, the coach's limits and costs, and the share of app sessions without a crash. The scripts call the API's admin routes with the session of a staff account (SYS-149), and the API does the work. From the launch, the admin web app replaces them.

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

## Prices

```sh
pnpm admin prices
pnpm admin price se-b 6 349
pnpm admin price se-bundle 12 699,50
```

`prices` shows the price of each package and of the country bundle for 3, 6 and 12 months, with the VAT in it, or `no price` (SWR-ADM-016). `price` sets one: the product, the months and the price in kronor with VAT. The bundle `se-bundle` gives every package of Sweden. The web checkout offers only the periods that have a price, and every order takes its amount from this table (SWR-API-034). In the pilot all payments are test payments, so no money moves.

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

## Tests

`admin.test.ts` runs the commands against the API in the test process (`@kortklar/api/testing`), with PGlite and a mailbox in memory. It runs the procedure of TC-ADM-002, whose system test runs against the deployed API with real email. `prices.test.ts` runs TC-API-021: it sets the prices and buys the 6-month bundle with a stand-in for Mollie.
