---
id: TCS-001.API
title: Test Cases - Backend (API)
type: specification
part of: TCS-001
status: approved
version: 1.22
date: 2026-12-25
owner: Claude (senior systems engineer)
approver: Product Owner
---

# Test Cases: Backend (API)

Test cases for the backend. Integration tests run with Vitest against PostgreSQL in CI, Mollie's test mode and the stores' test environments. Load tests run in an environment equal to production. The [test plan](test-plan.md) describes the levels, the test data and the environments. Some API requirements are verified together with the app in [tc-app.md](tc-app.md).

This file has 65 test cases: 54 integration, 9 review, 2 analysis.

## 1. Reports from learners

### TC-API-001 Error report storage and states

Send an error report, then change its state to accepted and to fixed through the admin endpoint. Expected: the report is stored with the question ID, content version, content language, category, comment, pseudonymous ID and time, it starts as new, and each change of state is stored with its time.

```test
id: TC-API-001
title: Error report storage and states
verifies: SWR-API-001, SYS-048, SWR-API-002, SYS-049
level: integration
status: passed
```

### TC-API-002 Resolution in the next sync

Mark a report as fixed and sync a device of the reporter and a device of another learner. Expected: only the reporter's sync response contains the outcome.

```test
id: TC-API-002
title: Resolution in the next sync
verifies: SWR-API-003
level: integration
status: approved
```

### TC-API-003 Official result storage

Report an official result. Expected: the date, licence category, attempt number, result, readiness estimate on the test date and time of the report are stored.

```test
id: TC-API-003
title: Official result storage
verifies: SWR-API-004, SYS-051
level: integration
status: passed
```

### TC-API-004 Readiness calibration

Run the monthly calibration job on a fixture with 250 official results and on one with 150. Expected: with 250, the admin gets the difference between the mean readiness estimate and the observed pass rate; with 150, no figure is shown.

```test
id: TC-API-004
title: Readiness calibration
verifies: SWR-API-005, SYS-027
level: analysis
status: approved
```

## 2. Sync and offline use

### TC-API-005 Idempotent event intake

Upload the same batch of 100 answer events three times, two of them at the same time. Expected: 100 events are stored, and every upload is confirmed.

```test
id: TC-API-005
title: Idempotent event intake
verifies: SWR-API-006
level: integration
status: passed
```

### TC-API-006 Entitlements in every sync

Sync a device of a learner with a valid and an expired entitlement. Expected: every sync response lists the valid entitlement with its package and end date, and not the expired one.

```test
id: TC-API-006
title: Entitlements in every sync
verifies: SWR-API-007, SYS-068
level: integration
status: passed
```

### TC-API-007 Somali audio in the pilot

Request a Somali audio file of the current release with a tester's session and without a session. Expected: the file is served with the session and refused without it.

```test
id: TC-API-007
title: Somali audio in the pilot
verifies: SWR-API-008, SYS-059
level: integration
status: approved
```

## 3. Sign-in and sessions

### TC-API-008 Sign-in code rules

Use a code after 10 minutes; enter 5 wrong codes before the right one; request 6 codes for one address within an hour. Expected: the late code is refused, the code no longer works after the 5 wrong attempts, and the sixth request sends no email.

```test
id: TC-API-008
title: Sign-in code rules
verifies: SWR-API-009, SYS-157, SYS-078, SYS-073, SWR-API-010, SWR-API-011
level: integration
status: passed
```

### TC-API-009 Invitations in the pilot

Try to create accounts without an invitation, with a used invitation, with one sent 31 days ago and with a valid one whose access ends on 31 March. Expected: only the valid invitation creates an account, and the account gets a car B entitlement with the source invitation that ends on 31 March.

```test
id: TC-API-009
title: Invitations in the pilot
verifies: SWR-API-012, SYS-156, SWR-API-013, SYS-159, SYS-123
level: integration
status: passed
```

### TC-API-010 Device session expiry

Use a session, then move the clock 89 days and 91 days ahead. Expected: the session works after 89 days and is refused after 91.

```test
id: TC-API-010
title: Device session expiry
verifies: SWR-API-014, SYS-150
level: integration
status: passed
```

### TC-API-011 Pilot account move

Move a tester with 3 devices and 500 answers to a new address through the admin. Expected: entitlements and answers stay with the account, and all 3 sessions end.

```test
id: TC-API-011
title: Pilot account move
verifies: SWR-API-016, SYS-158, SWR-ADM-009
level: integration
status: passed
```

### TC-API-012 Sign-in without a password

Sign in to a learner account with the code sent by email, then try a password and every other method of the sign-in library. Expected: only the code signs in, and no password method exists.

```test
id: TC-API-012
title: Sign-in without a password
verifies: SYS-073, SWR-API-024
level: integration
status: approved
```

### TC-API-013 Minimum age

Ask the API to create an account with and without the acceptance of the terms of use, which set the minimum age of 15 years. Expected: the account is created only with the acceptance.

```test
id: TC-API-013
title: Minimum age
verifies: SWR-API-022, SYS-079
level: integration
status: approved
```

### TC-API-014 Purchases need a verified identity

Not run: SWR-API-019, SYS-070 and SYS-164 are deprecated, because the account is enough (D-203). The test case stays for traceability. In production mode, pay a test order for an email-only account, an eID-verified account and a learner linked to a guardian purchase. Expected: only the last two get an entitlement.

```test
id: TC-API-014
title: Purchases need a verified identity
verifies: SWR-API-019, SYS-070, SYS-164
level: integration
status: approved
```

### TC-API-015 No identity numbers

Search the database schema, the fields of every request and a dump after a run with the fixtures for a field or a value with a personal identity number. Expected: there is none.

```test
id: TC-API-015
title: No identity numbers
verifies: SWR-API-020, SYS-140
level: integration
status: approved
```

### TC-API-016 One account per person

Not run: SWR-API-021 and SYS-072 are deprecated, because nothing verifies the person any more (D-203). The test case stays for traceability. Verify the same test identity on two devices. Expected: the second verification signs in to the account that the first created.

```test
id: TC-API-016
title: One account per person
verifies: SWR-API-021, SYS-072
level: integration
status: approved
```

### TC-API-017 Device list and limit

Sign in a learner account on 4 devices in turn, and sign out device 2 from device 1. Expected: the list shows name, platform and last use, the fourth sign-in ends the least recently used session, and device 2's session ends at once.

```test
id: TC-API-017
title: Device list and limit
verifies: SWR-API-025, SYS-075, SWR-API-026, SYS-076
level: integration
status: approved
```

### TC-API-018 Guardian-bought access

Not run: SWR-API-027, SWR-API-028, SYS-166 and SYS-167 are deprecated, because every account follows the same rules (D-203). The test case stays for traceability. Sign in a guardian-bought learner on a phone and then on a tablet, then let the learner verify with their own BankID and sign in on 3 devices. Expected: the tablet ends the phone's session; after the own eID, entitlements and answers stay and 3 devices are allowed.

```test
id: TC-API-018
title: Guardian-bought access
verifies: SWR-API-027, SYS-166, SWR-API-028, SYS-167
level: integration
status: approved
```

### TC-API-019 Nordic eIDs

Not run: SWR-API-029 and SYS-071 are deprecated, because no eID is needed (D-203). The test case stays for traceability. Verify test identities with Norwegian BankID, MitID and the Finnish Trust Network for a test package of each country. Expected: each eID is accepted for the package of its country.

```test
id: TC-API-019
title: Nordic eIDs
verifies: SWR-API-029, SYS-071
level: integration
status: approved
```

### TC-API-063 The answer to a right code

Sign in with a right code for an invited address that has no account. Sign in to the same account again with a new code, once before and once after a name has been stored for it. Expected: the first answer says that the code created the account and gives no name. The later answers say that the code did not create it, and the last one gives the stored name.

```test
id: TC-API-063
title: The answer to a right code
verifies: SWR-API-107, SWR-API-108
level: integration
status: passed
```

## 4. Guardians and supervisors

### TC-API-020 Guardian invitation and sign-in

Invite a guardian, let them sign in with an email code to the invited address, and use another link after 8 days. Expected: the sign-in works within 7 days, and the old link is refused.

```test
id: TC-API-020
title: Guardian invitation and sign-in
verifies: SWR-API-030, SWR-API-031, SYS-082
level: integration
status: approved
```

## 5. Packages, prices and purchases

### TC-API-021 Price table and bundle

Set prices for the test packages and the bundle for 1, 3 and 12 months in the admin, and buy the 3-month bundle in test mode. Expected: the prices are stored, a country with one package has no bundle, and the bundle gives every package of the country a 3-month entitlement.

```test
id: TC-API-021
title: Price table and bundle
verifies: SWR-API-033, SYS-084, SYS-114, SWR-API-038, SWR-ADM-016
level: integration
status: passed
```

### TC-API-022 Order amount from the price table

Send a checkout request with a changed amount of 1 krona. Expected: the Mollie payment is created with the price from the price table.

```test
id: TC-API-022
title: Order amount from the price table
verifies: SWR-API-034
level: integration
status: passed
```

### TC-API-023 Payment confirmation

Send a webhook for an open payment, a webhook with an unknown ID, and the webhook of a paid payment three times. Expected: only the paid payment gives an entitlement, exactly once, starting at the payment time and ending when the access period has passed, with no renewal.

```test
id: TC-API-023
title: Payment confirmation
verifies: SWR-API-035, SYS-088, SWR-API-036, SYS-085, SWR-API-037
level: integration
status: passed
```

### TC-API-024 Test mode in the pilot

Start the API in pilot mode with a Mollie key that starts with live_ and with one that starts with test_. Expected: it refuses to start with the live key.

```test
id: TC-API-024
title: Test mode in the pilot
verifies: SWR-API-039, SYS-160
level: integration
status: passed
```

### TC-API-025 No card data

Inspect the API's routes, database schema and log fields. Expected: nothing receives, stores or logs card numbers.

```test
id: TC-API-025
title: No card data
verifies: SWR-API-040, SYS-152
level: review
status: passed
```

### TC-API-026 One entitlement model

Inspect the entitlement table and its source values. Expected: every entitlement has an account, a package, a start, an end and one of the seven sources in SWR-API-041.

```test
id: TC-API-026
title: One entitlement model
verifies: SWR-API-041, SYS-123, SYS-090
level: review
status: approved
```

### TC-API-027 Extending access

Buy 3 months of a package that has 20 days left. Expected: the new entitlement starts at the end of the current one.

```test
id: TC-API-027
title: Extending access
verifies: SWR-API-042, SYS-087
level: integration
status: approved
```

### TC-API-028 Consent and receipt

Complete a web purchase with the consent given. Expected: the order stores the consent with its time, and the receipt in the test mailbox has the seller's name, organisation number and address, the package, the access period, the price and the VAT amount.

```test
id: TC-API-028
title: Consent and receipt
verifies: SWR-API-043, SYS-092, SWR-API-044, SYS-093
level: integration
status: approved
```

### TC-API-029 Store purchases and refunds

Verify a Google Play test purchase and stop the API before the entitlement is stored; then refund it through the admin. Send an App Store refund notification for another purchase, and refund a web purchase in Mollie's test mode. Expected: the unstored purchase is not consumed, and each refund ends its entitlement.

```test
id: TC-API-029
title: Store purchases and refunds
verifies: SWR-API-047, SWR-API-048, SYS-094, SWR-API-049, SWR-ADM-017
level: integration
status: approved
```

### TC-API-030 Guardian purchase

Not run: SWR-API-050, SWR-API-051, SWR-WEB-010 and SYS-164 are deprecated, because a guardian buys a gift code, which TC-API-031 tests (D-203). The test case stays for traceability. As a BankID-verified guardian, buy for learners aged 14, 15, 17 and 18, each with an email address and a date of birth. Expected: only the purchases for 15 and 17 are accepted, and each entitlement is linked to the learner account of the email address, which is created when missing.

```test
id: TC-API-030
title: Guardian purchase
verifies: SWR-API-050, SYS-164, SWR-API-051, SWR-WEB-010
level: integration
status: approved
```

### TC-API-031 Gift codes

Buy a gift code for 3 months and redeem it with two accounts. Expected: the first account gets the entitlement from the time of redemption, and the second redemption is refused.

```test
id: TC-API-031
title: Gift codes
verifies: SWR-API-052, SYS-097, SWR-WEB-011
level: integration
status: approved
```

### TC-API-032 Prices in the country's currency

Add a Norwegian test package priced in NOK and open its checkout. Expected: the price is stored and shown in NOK.

```test
id: TC-API-032
title: Prices in the country's currency
verifies: SWR-API-054, SYS-116, SWR-WEB-012
level: integration
status: approved
```

### TC-API-057 Free access codes

Create two free access codes for car B with 90 days of access. Redeem the first with account A and then with account B. Redeem the second with account C, whose access to car B ends in 10 days. Expected: account A gets an entitlement with the source free access code for 90 days from the redemption, the redemption by account B is refused, and the new entitlement of account C starts when its current one ends.

```test
id: TC-API-057
title: Free access codes
verifies: SWR-API-102, SWR-API-041, SWR-API-042
level: integration
status: approved
```

### TC-API-058 Ending an entitlement

End the entitlement that a tester's invitation gave, through the admin function, and sync from the tester's device. Expected: the entitlement ends at the time of ending, the sync response no longer lists it, and the account and its answer events remain.

```test
id: TC-API-058
title: Ending an entitlement
verifies: SWR-API-103, SWR-API-007
level: integration
status: passed
```

### TC-API-059 Klarna payment data

With a stand-in for Mollie, create an order paid by Klarna and one paid by Swish. Expected: the payment by Klarna carries order lines whose totals add up to the amount, and the buyer's billing address with every field that Mollie requires for Klarna. The payment by Swish carries neither.

```test
id: TC-API-059
title: Klarna payment data
verifies: SWR-API-104, SYS-175
level: integration
status: approved
```

### TC-API-065 Purchases in the sync

With an account that has an order that is paid, one that waits, one that failed and one that was never finished, and another account with a paid order, sync the first account. Pay the one that waits and sync again. Expected: the sync gives the paid order and the one that waits, each with its number, package, access period, last day, price, VAT, currency, time of payment and whether money moved, the latest first, and nothing of the other account. After the payment both are paid.

```test
id: TC-API-065
title: Purchases in the sync
verifies: SWR-API-110, SYS-233, SYS-077
level: integration
status: passed
```

## 6. Pass guarantee

### TC-API-033 Engagement log

Sync 300 answer events, 4 exam results and session events from 5 days. Expected: for the package, the log has each answered question, each exam with its result and the study time of each day, matching the fixture.

```test
id: TC-API-033
title: Engagement log
verifies: SWR-API-055
level: integration
status: approved
```

### TC-API-034 Guarantee eligibility and decision

Buy under guarantee conditions version 1, change the conditions to version 2, and claim with an engagement log that meets version 1 but not version 2. Approve the claim in the admin. Expected: eligibility is decided by version 1, the result of each condition is stored and shown in the admin with the log summary, and the decision is stored with the staff account and time.

```test
id: TC-API-034
title: Guarantee eligibility and decision
verifies: SWR-API-056, SYS-099, SWR-API-057, SWR-API-059, SYS-101, SWR-ADM-018
level: integration
status: approved
```

## 7. Content delivery

### TC-API-035 Content version of answers

Upload answers given in content versions 3 and 4 of the same question. Expected: each stored answer keeps its own version.

```test
id: TC-API-035
title: Content version of answers
verifies: SWR-API-064, SYS-108
level: integration
status: passed
```

### TC-API-055 Update server

Publish two updates for runtime version 1 on Android and one for runtime version 2. Request the newest update for runtime versions 1, 2 and 3. Expected: each answer has the latest update for its runtime version and platform, with its signature, and runtime version 3 gets no update.

```test
id: TC-API-055
title: Update server
verifies: SWR-API-099
level: integration
status: passed
```

### TC-API-056 Publishing an update

Publish an update with the publish command. Then publish an update whose local store has a lower schema version, and roll back to an update with a lower schema version. Expected: the first update is stored with a signature that verifies against the code signing certificate, and the second update and the rollback are refused with the reason.

```test
id: TC-API-056
title: Publishing an update
verifies: SWR-API-100, SWR-API-101
level: integration
status: passed
```

### TC-API-060 Free tier without sign-in

Without a session, ask for the free tier of the test package, and ask the coach about one of its free questions. Expected: the free tier of the newest release comes with its practice questions, its free exam, the free exam's format and the wording of the provisions that they cite, and with no other question of the package, and the coach is refused. In the pilot the app carries its releases (SWR-APP-112), so the API serves no other content of a package.

```test
id: TC-API-060
title: Free tier without sign-in
verifies: SWR-API-062, SYS-080
level: integration
status: passed
```

### TC-API-061 Free answers at sign-in

Sign in a device that sends the answers it made before sign-in, to free-tier questions and to other questions, and send them again. Expected: only the answers to free-tier questions join the account, once, and a second device of the account gets them.

```test
id: TC-API-061
title: Free answers at sign-in
verifies: SWR-API-063, SWR-API-105, SYS-096
level: integration
status: passed
```

## 8. Sync between devices

### TC-API-036 Restore time

Request the restore data of a synthetic test account with 20,000 answer events 100 times from the deployed API. Expected: the response time is under 10 seconds at p95.

```test
id: TC-API-036
title: Restore time
verifies: SWR-API-067, SYS-074
level: integration
status: approved
```

### TC-API-037 Settings stored

Change every setting on one device and sync another. Expected: the interface language, content language, read-aloud settings, reminder times and appearance arrive on the other device.

```test
id: TC-API-037
title: Settings stored
verifies: SWR-API-068, SYS-074, SYS-077
level: integration
status: passed
```

### TC-API-062 Answers kept with the account

From one device, store a name, a picture, a licence package, a level and a planned test date for an account, then change one of them from a second device. Send a picture, a licence package and a level outside the allowed values, and a name longer than allowed. Then delete the account. Expected: the second device gets the answers at its restore, and both devices end with the newest change. The values outside the allowed ones are refused. After the deletion, none of the answers remains in the database.

```test
id: TC-API-062
title: Answers kept with the account
verifies: SWR-API-106, SYS-178
level: integration
status: passed
```

### TC-API-064 Check answers in the sync

Upload an answer event marked as a check answer for a check question of the release, then the same event again, then an event marked as a check answer for an ID that is no check question of the release. Then sync a second device of the account. Expected: the first event is stored once and confirmed both times, the third is rejected, and the second device gets the first event in its sync.

```test
id: TC-API-064
title: Check answers in the sync
verifies: SWR-API-109, SYS-209
level: integration
status: approved
```

## 9. Metrics, surveys and reports

### TC-API-038 Product metrics

Load a fixture of 30 days of events for 50 test learners and run the daily job. Expected: new accounts, daily, weekly and monthly active users, active free-tier users, purchases, paying users and the 30-day conversion match hand-calculated values, and the admin shows them and exports them as CSV.

```test
id: TC-API-038
title: Product metrics
verifies: SWR-API-069, SYS-118, SWR-ADM-010
level: integration
status: passed
```

### TC-API-039 Pseudonymous analytics

After a fixture run, search the analytics and survey tables for account IDs, names, identity numbers, email addresses and text written by learners. Expected: none is found, and survey answers are linked only to pseudonymous IDs.

```test
id: TC-API-039
title: Pseudonymous analytics
verifies: SWR-API-070, SYS-122, SWR-API-073, SYS-120
level: integration
status: passed
```

### TC-API-040 Pilot exit measures

Load a fixture of 25 testers over 5 weeks with survey answers and error reports, and open the pilot exit report. Expected: each measure of D-040 matches hand-calculated values, and the report shows whether each criterion is met.

```test
id: TC-API-040
title: Pilot exit measures
verifies: SWR-API-071, SYS-119, SWR-ADM-012
level: integration
status: approved
```

## 10. Schools

### TC-API-041 School accounts, licences and codes

Register a school with an administrator, register an order of 10 licences, create 10 activation codes, redeem one code twice, and invite and remove an instructor. Expected: one learner gets an entitlement with the source school licence, the second redemption is refused, and the removed instructor loses access.

```test
id: TC-API-041
title: School accounts, licences and codes
verifies: SWR-API-076, SYS-124, SWR-API-077, SYS-125, SWR-API-078, SYS-126, SWR-ADM-019, SWR-ADM-020, SWR-ADM-021
level: integration
status: approved
```

## 11. Privacy and security

### TC-API-042 Data in the EU/EEA

Inspect the infrastructure configuration and the region settings at each provider. Expected: containers, database, backups, email, object storage and the content tool are in Scaleway's Paris region, the gateway uses Bedrock's EU inference profile, and the web pages are hosted in the EU/EEA.

```test
id: TC-API-042
title: Data in the EU/EEA
verifies: SWR-API-080, SYS-138, SWR-AI-026, SWR-CMS-046, SWR-WEB-018
level: review
status: approved
```

### TC-API-043 Data inventory

Compare the data inventory with the database schema, the analytics events and the list of external services. Expected: every personal data item has a purpose, legal basis, location and retention, and every external service is listed as processor or independent controller with its agreement, locations and transfer basis.

```test
id: TC-API-043
title: Data inventory
verifies: SWR-API-081, SYS-141, SWR-API-082, SYS-139
level: review
status: approved
```

### TC-API-044 Retention

Run the daily job on accounts whose last entitlement ended 23 and 25 months ago. Expected: only the second account is anonymised, and its purchase records are kept.

```test
id: TC-API-044
title: Retention
verifies: SWR-API-083, SYS-142
level: integration
status: approved
```

### TC-API-045 Encryption

Scan the API, the content tool, the admin and the web pages with a TLS scanner, try TLS 1.1 and plain HTTP, and inspect the database and backup settings. Expected: only TLS 1.2 or later is accepted, the web pages send HSTS, and the database and its backups are encrypted at rest.

```test
id: TC-API-045
title: Encryption
verifies: SWR-API-086, SYS-148, SWR-API-087, SWR-CMS-047, SWR-ADM-024, SWR-WEB-017
level: review
status: approved
```

### TC-API-046 Staff access

Call an admin endpoint with a staff account without two-factor authentication and with it, and read a learner's data. Expected: the call without two-factor authentication is refused, and the read is logged with the staff account, time, action and learner, with log entries kept for 12 months.

```test
id: TC-API-046
title: Staff access
verifies: SWR-API-088, SYS-149, SWR-API-089
level: integration
status: approved
```

### TC-API-047 Two-factor authentication at providers

Go through the staff accounts at every provider in the data inventory. Expected: each account has two-factor authentication turned on.

```test
id: TC-API-047
title: Two-factor authentication at providers
verifies: SWR-API-090
level: review
status: approved
```

### TC-API-048 Logs without sensitive data

Run the integration suite with test identity numbers, sign-in codes, session tokens, Mollie payment data and coach texts, and search all log output for them. Expected: none of them is found.

```test
id: TC-API-048
title: Logs without sensitive data
verifies: SWR-API-091, SYS-153, SWR-AI-025
level: integration
status: approved
```

### TC-API-049 Free plans in the pilot

Compare the list of external services with each provider's billing page. Expected: every service except Amazon Bedrock and the managed database is on a free plan or in test mode.

```test
id: TC-API-049
title: Free plans in the pilot
verifies: SWR-API-092, SYS-162
level: review
status: approved
```

### TC-API-050 Security reviews of the web services

Before the launch and each major release, review the API, the admin, the web checkout and the content tool against OWASP ASVS level 2. Expected: no open high finding, and all findings with their resolution are recorded in the repository.

```test
id: TC-API-050
title: Security reviews of the web services
verifies: SWR-API-093, SYS-151, SWR-ADM-023, SWR-WEB-019, SWR-CMS-048
level: review
status: approved
```

## 12. Performance and capacity

### TC-API-051 Load test

Run the request mix of 5,000 active learners at 500 requests per second for 30 minutes in the staging environment. Expected: requests other than coach requests complete within 500 ms at p95, and less than 0.1% fail.

```test
id: TC-API-051
title: Load test
verifies: SWR-API-094, SYS-133, SWR-API-095, SYS-134
level: integration
status: approved
```

### TC-API-052 Stateless containers

Review the code for state kept in memory or on disk between requests, then run the load test with one and with three containers. Expected: no such state exists, and the throughput grows with the number of containers.

```test
id: TC-API-052
title: Stateless containers
verifies: SWR-API-096, SYS-135
level: review
status: approved
```

### TC-API-053 Health check

Stop the database and call the health endpoint, then start the database again. Expected: the endpoint reports the failure, and reports healthy again when the database is back.

```test
id: TC-API-053
title: Health check
verifies: SWR-API-097
level: integration
status: passed
```

### TC-API-054 Availability

Each month after the launch, compute the availability of sign-in, purchase and sync from the uptime monitor's data. Expected: at least 99.5%, excluding announced maintenance of at most 4 hours.

```test
id: TC-API-054
title: Availability
verifies: SWR-API-098, SYS-136
level: analysis
status: approved
```

## Change log

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-12-07 | First version, approved by the PO's merge. |
| 1.1 | 2026-12-10 | TC-API-008 to TC-API-010 passed: the automated tests in `services/api/test/` call the API's sign-in routes on PostgreSQL in PGlite with a moved clock. They refuse a code after 10 minutes and after 5 wrong attempts, send no sixth code within the hour, create accounts only with a valid invitation and its car B entitlement, and end a session that rests for 91 days (WP-010). |
| 1.2 | 2026-12-10 | Change request for D-113 and D-114: TC-API-055 to TC-API-058 for the update server, the publish command, free access codes and ending an entitlement. |
| 1.3 | 2026-12-12 | TC-API-001 and TC-API-003 passed: `services/api/test/reports.test.ts` sends an error report and an official result to the API on PGlite and checks what is stored (WP-023). |
| 1.4 | 2026-12-12 | TC-API-005, TC-API-035, TC-API-037, TC-API-006 and TC-API-058 passed: `services/api/test/sync.test.ts` syncs two devices of one learner with the API on PGlite (WP-025) |
| 1.5 | 2026-12-13 | `services/api/test/logs.test.ts` runs TC-API-048 for sign-in codes, session tokens and coach texts (WP-020). The test case stays approved until identity numbers (EP-015) and payment data (WP-028) join it. |
| 1.6 | 2026-12-13 | TC-API-011 passed: `services/api/test/accounts.test.ts` moves an account with 3 device sessions and 500 answers on the API on PGlite (WP-027). The same file runs the API's part of TC-APP-068: the code to the new address, a wrong code, the right code and the notice to the old address. |
| 1.7 | 2026-12-13 | TC-API-038 passed: `services/api/test/metrics.test.ts` runs the daily job over 30 days of events for 50 learners on PGlite and compares each count with a plain count of the fixture and with days counted by hand, and `tools/admin/admin.test.ts` shows the metrics and exports them as CSV (WP-034). The same API test runs the analytics part of TC-API-039, which stays approved until the survey tables of WP-035 join it. |
| 1.8 | 2026-12-13 | TC-API-039 passed: `services/api/test/surveys.test.ts` stores survey answers, reasons for stopping, app sessions, crash reports and error reports of three learners on PGlite, and finds no account ID, name, email address or comment of theirs in the analytics and survey tables, which name them only by the analytics ID (WP-035). |
| 1.9 | 2026-12-13 | TC-API-055 and TC-API-056 passed: `services/api/test/updates.test.ts` serves the updates of two runtime versions from the API on PGlite, and `tools/admin/updates.test.ts` publishes an update with the publish command, checks its signature and has a lower store schema refused (WP-012). |
| 1.10 | 2026-12-13 | WP-028: TC-API-021 to TC-API-025 passed with a stand-in for Mollie's API that answers with the shapes of Mollie's API reference (ADR-007, section 4). `tools/admin/prices.test.ts` runs TC-API-021, and `services/api/test/payments.test.ts` runs TC-API-022 to TC-API-024. TC-API-025 passed by review: no route has a field for card details, and an order route drops every field that it does not name; the tables `prices`, `orders`, `checkout_tokens` and `entitlements` hold no card data; the Mollie adapter reads only the status, the amount, the metadata, the mode, the time of payment and the checkout link of a payment, and drops the rest, such as a card's last four digits; and the log entries of the purchase hold the order ID, the payment ID and the outcome. The automated part of TC-API-025 sends an order with a card number and finds it in no table, log entry or request to Mollie. TC-API-026 stays approved until its text names the seven sources of SWR-API-041. |
| 1.11 | 2026-12-13 | TC-API-053 passed: `services/api/test/server.test.ts` stops the API's database, PGlite on files, calls the health check, and starts the database again on the same files (WP-010). The test of the start script also gets 503 from a PostgreSQL address that cannot be reached. |
| 1.12 | 2026-12-13 | Change request: TC-API-026 expects one of the seven sources in SWR-API-041. D-114 added the free access code as the seventh source, but the test case still said six. |
| 1.13 | 2026-12-14 | Change request for D-127: TC-API-059 checks the order lines and the billing address of a payment by Klarna. |
| 1.14 | 2026-12-16 | Change request for D-134: TC-API-060 checks that the API serves the free tier, and only it, without sign-in. TC-API-061 checks that only the answers to free-tier questions made before sign-in join the account. |
| 1.15 | 2026-12-16 | TC-API-060 and TC-API-061 passed: Vitest tests in services/api/test/free-tier.test.ts that carry their IDs (WP-086). TC-API-060 follows the pilot, in which the app carries its releases and the API serves no other content of a package: the free tier holds no other question, and the coach refuses a learner without an account. |
| 1.16 | 2026-12-18 | Change request for D-140: TC-API-062 checks that the answers to a new learner's first questions are kept with the account and deleted with it, and TC-API-063 that the answer to a right code says whether it created the account and gives the chosen name. |
| 1.17 | 2026-12-20 | Change request for the plan (D-152, D-155): TC-API-064 checks that the answers of the checks of the moments come into the sync. The introduction counts every test case. |
| 1.18 | 2026-12-21 | TC-API-062 and TC-API-063 passed (WP-095): Vitest tests in services/api/test/sync.test.ts and services/api/test/sign-in.test.ts that carry their IDs. |
| 1.19 | 2026-12-25 | WP-080, change request for D-203: TC-API-021 sets the prices for 1, 3 and 12 months, buys the 3-month bundle, and checks that a country with one package has no bundle. It passes. TC-API-031 buys a gift code for 3 months. |
| 1.20 | 2026-12-25 | Change request for D-203: TC-API-012, TC-API-013, TC-API-015, TC-API-017 and TC-API-020 test the sign-in, the age and the devices without an eID. TC-API-014, TC-API-016, TC-API-018, TC-API-019 and TC-API-030 are not run, because their requirements are deprecated (WP-080). |
| 1.21 | 2026-12-25 | TC-API-065 tests the purchases in the sync (SWR-API-110, WP-167). |
| 1.22 | 2026-12-25 | TC-API-065 is passed (WP-167). |
