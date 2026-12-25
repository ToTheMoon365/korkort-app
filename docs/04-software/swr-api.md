---
id: SRS-001.API
title: Software Requirements - Backend (API)
type: specification
part of: SRS-001
status: approved
version: 1.26
date: 2026-12-25
owner: Claude (senior systems engineer)
approver: Product Owner
---

# Software Requirements: Backend (API)

The backend is one TypeScript service on Scaleway in the Paris region (ADR-003). It handles accounts and sign-in, entitlements, purchases, sync of answer events, distribution of content releases, error reports, surveys and metrics. The AI gateway is a module of the same service, with its own requirements in [swr-ai.md](swr-ai.md).

Definitions are in the [SyRS](../03-system/syrs.md), section 5, and the conventions in [srs.md](srs.md).

This file has 110 software requirements, of which the ten on eIDs and guardian purchases that D-203 replaced are deprecated. Of the 100 in force, 53 are for the pilot, 41 for the launch and 6 for later.

## 1. Reports from learners

### SWR-API-001 Error report storage

The API shall store each error report with the question ID, the content version, the content language, the category, the comment, the account's pseudonymous ID and the time of the report.

```req
id: SWR-API-001
title: Error report storage
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-048
verification: test
rationale: The report must point to the exact text that the learner saw (SYS-108).
```

### SWR-API-002 Error report states

The API shall give each error report one of the states new, accepted, rejected or fixed, starting with new, and shall record the time of every change of state.

```req
id: SWR-API-002
title: Error report states
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-049
verification: test
rationale: The pilot exit criteria require every reported error to be resolved within 7 days (D-040).
```

### SWR-API-003 Resolution in the next sync

When an error report changes to fixed or rejected, the API shall include the outcome in the reporting learner's next sync.

```req
id: SWR-API-003
title: Resolution in the next sync
type: functional
status: approved
priority: could
phase: launch
parents: SYS-050
sources: ADR-009
verification: test
rationale: The app shows the outcome without a push service (ADR-009).
```

### SWR-API-004 Official result storage

The API shall store each official result report with its date, licence category, attempt number and result, the learner's readiness estimate on the test date and the time of the report.

```req
id: SWR-API-004
title: Official result storage
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-051
sources: D-015
verification: test
rationale: The data measures BG-003, supports guarantee claims and calibrates the readiness estimate.
```

### SWR-API-005 Readiness calibration

Once a month, the API shall compute the difference between the mean readiness estimate on the test date and the observed pass rate of the learners who reported an official result, and shall make it available to the admin when at least 200 results exist.

```req
id: SWR-API-005
title: Readiness calibration
type: quality
status: approved
priority: should
phase: launch
parents: SYS-027
verification: analysis
rationale: A readiness estimate is only useful if it is honest.
```

## 2. Sync and offline use

### SWR-API-006 Idempotent event intake

The API shall store each answer event once, identified by the event ID created on the device, and shall confirm a repeated upload of the same event without storing it again.

```req
id: SWR-API-006
title: Idempotent event intake
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-067
sources: ADR-001
verification: test
rationale: Repeated uploads after a dropped connection must not double any answer.
```

### SWR-API-007 Entitlements in every sync

The API shall return the learner's valid entitlements with their packages and end dates in every sync response.

```req
id: SWR-API-007
title: Entitlements in every sync
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-068, SYS-174
sources: ADR-001, D-114
verification: test
rationale: The app needs a recent check to keep a package usable offline. In the pilot, the sync also brings an ended access to the device (SYS-174).
```

### SWR-API-008 Somali audio in the pilot

In the pilot, the API shall serve the Somali audio files of the current content release to signed-in testers.

```req
id: SWR-API-008
title: Somali audio in the pilot
type: functional
status: approved
priority: must
phase: pilot
parents: SYS-059
sources: ADR-006
verification: test
rationale: In the pilot, Somali audio is downloaded when it is first played (ADR-006).
```

## 3. Sign-in and sessions

### SWR-API-009 One-time codes

The API shall send a sign-in code of 6 digits to the email address, valid for 10 minutes and for one use.

```req
id: SWR-API-009
title: One-time codes
type: functional
status: approved
priority: must
phase: pilot
parents: SYS-157, SYS-078, SYS-073
sources: ADR-001
verification: test
rationale: Short-lived codes for one use are safe without passwords (ADR-001, principle 5).
```

### SWR-API-010 Wrong code attempts

The API shall invalidate a sign-in code after 5 wrong attempts.

```req
id: SWR-API-010
title: Wrong code attempts
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-157
verification: test
rationale: Guessing a code must not be practical.
```

### SWR-API-011 Code sending limit

The API shall send at most 5 sign-in codes per email address per hour.

```req
id: SWR-API-011
title: Code sending limit
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-157, SYS-162
verification: test
rationale: The limit stops abuse and keeps email sending within the free plan.
```

### SWR-API-012 Invitation required in the pilot

In the pilot, the API shall create an account only for an email address that has an unused invitation sent less than 30 days earlier.

```req
id: SWR-API-012
title: Invitation required in the pilot
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-156
sources: D-038
verification: test
rationale: The pilot is closed to invited testers (D-038).
```

### SWR-API-013 Invitation entitlement

When an invited tester's account is created, the API shall give it an entitlement to the car B package with the source invitation, valid until the end date in the invitation.

```req
id: SWR-API-013
title: Invitation entitlement
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-159, SYS-123
sources: D-039
verification: test
rationale: Testers get access without payment (D-039).
```

### SWR-API-014 Device session expiry

The API shall end a device session after 90 days without a request from the device.

```req
id: SWR-API-014
title: Device session expiry
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-150
verification: test
rationale: Old sessions on lost or sold devices must stop working.
```

### SWR-API-015 Verified email change

The API shall replace an account's email address only after the code sent to the new address has been entered, and shall then send a notice to the old address.

```req
id: SWR-API-015
title: Verified email change
type: functional
status: implemented
priority: must
phase: pilot
parents: SYS-078
verification: test
rationale: The notice warns the learner if someone else changed the address.
```

### SWR-API-016 Pilot account move

When the business owner moves a tester's account to a new email address, the API shall keep the account's entitlements and answer events and end all its device sessions.

```req
id: SWR-API-016
title: Pilot account move
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-158
sources: D-102
verification: test
rationale: A tester who loses access to their email keeps their progress (D-102).
```

### SWR-API-017 eID verification

The API shall verify identities through Idura Verify with OpenID Connect and the authorization code flow with PKCE.

```req
id: SWR-API-017
title: eID verification
type: functional
status: deprecated
priority: must
phase: launch
parents: SYS-070
sources: ADR-004, D-203
verification: test
rationale: Idura gives BankID and the other eIDs through one standard interface (ADR-004). Deprecated by D-203: the launch has no eID broker.
```

### SWR-API-018 eID by age

The API shall accept BankID for every learner and Freja eID only for a person aged 18 or older.

```req
id: SWR-API-018
title: eID by age
type: functional
status: deprecated
priority: must
phase: launch
parents: SYS-163, SYS-070
sources: ADR-004, D-043, D-203
verification: test
rationale: Freja eID is accepted for adults only (D-043). Deprecated by D-203: no eID is needed.
```

### SWR-API-019 Purchases need a verified identity

The API shall grant an entitlement from a purchase only to an account verified with an eID or to a learner account that a guardian's purchase is linked to.

```req
id: SWR-API-019
title: Purchases need a verified identity
type: functional
status: deprecated
priority: must
phase: launch
parents: SYS-070, SYS-164
sources: D-043, D-203
verification: test
rationale: Paid access follows a verified identity (SYS-070, SYS-164). Deprecated by D-203: an entitlement from a purchase goes to the account that bought it (STK-021).
```

### SWR-API-020 No identity numbers

The API shall have no field for a personal identity number, in its database or in its requests.

```req
id: SWR-API-020
title: No identity numbers
type: constraint
status: approved
priority: must
phase: pilot
parents: SYS-140
sources: D-203
verification: inspection
rationale: A number that nothing asks for cannot leak. Before D-203, the API was to store it as a keyed hash.
```

### SWR-API-021 One account per person

When an eID verification gives the identity hash of an existing account, the API shall sign in to that account instead of creating a new one.

```req
id: SWR-API-021
title: One account per person
type: functional
status: deprecated
priority: must
phase: launch
parents: SYS-072
sources: D-203
verification: test
rationale: Each person has one account (SYS-072). Deprecated by D-203: nothing verifies the person any more.
```

### SWR-API-022 Minimum age

The API shall create a learner account only when the request says that the person has accepted the terms of use, which set the minimum age of 15 years.

```req
id: SWR-API-022
title: Minimum age
type: functional
status: approved
priority: must
phase: launch
parents: SYS-079
sources: D-021, D-203
verification: test
rationale: Learners must be at least 15 (D-021). The learner confirms it with the terms, because no eID gives the date of birth (D-203). The app asks for the terms before the code (SWR-APP-082).
```

### SWR-API-023 Learner sign-in with eID

In production mode, the API shall sign in to an eID-verified learner account only through eID verification of the same person.

```req
id: SWR-API-023
title: Learner sign-in with eID
type: functional
status: deprecated
priority: must
phase: launch
parents: SYS-073
sources: D-203
verification: test
rationale: Learners have no passwords, and the eID protects the account (SYS-073). Deprecated by D-203: every learner signs in with a code by email (SYS-073).
```

### SWR-API-024 No passwords

The API shall offer learner accounts no sign-in method that uses a password.

```req
id: SWR-API-024
title: No passwords
type: constraint
status: approved
priority: must
phase: launch
parents: SYS-073
verification: inspection
rationale: Without passwords there is nothing to forget, leak or reset.
```

### SWR-API-025 Device list

The API shall keep the device name, platform and time of last use of each device session, and shall end a session when the learner signs it out from another device.

```req
id: SWR-API-025
title: Device list
type: functional
status: approved
priority: should
phase: launch
parents: SYS-075
verification: test
rationale: The learner controls where the account is signed in.
```

### SWR-API-026 Device limit

When a fourth device signs in to a learner account, the API shall end the session of the least recently used device.

```req
id: SWR-API-026
title: Device limit
type: functional
status: approved
priority: should
phase: launch
parents: SYS-076
sources: D-020, D-203
verification: test
rationale: Three devices cover a phone, a tablet and a spare, and the limit stops account sharing.
```

### SWR-API-027 One device for guardian-bought access

When a device signs in to an account whose access a guardian bought, the API shall end the sessions of all other devices of the account.

```req
id: SWR-API-027
title: One device for guardian-bought access
type: functional
status: deprecated
priority: must
phase: launch
parents: SYS-166
sources: D-043, D-203
verification: test
rationale: Without the learner's own eID, one device at a time stops sharing (D-043). Deprecated by D-203: the same limit of 3 devices holds for every account (SWR-API-026).
```

### SWR-API-028 Moving to the learner's own eID

When a learner whose access a guardian bought verifies with their own eID, the API shall add the eID to the account, keep its entitlements and answer events, and apply the device limit of eID-verified accounts.

```req
id: SWR-API-028
title: Moving to the learner's own eID
type: functional
status: deprecated
priority: should
phase: launch
parents: SYS-167
sources: D-043, D-203
verification: test
rationale: The learner keeps everything when they get their own eID. Deprecated by D-203: no eID is needed.
```

### SWR-API-029 Nordic eIDs

The API shall accept the national eIDs that Idura offers for Norway, Denmark and Finland for packages of those countries.

```req
id: SWR-API-029
title: Nordic eIDs
type: functional
status: deprecated
priority: must
phase: later
parents: SYS-071
sources: D-006, D-019, D-203
verification: test
rationale: Learners in each country use their own eID (D-006). Deprecated by D-203: no eID is needed.
```

### SWR-API-107 New account in the answer to a code

In its answer to a right sign-in code, the API shall say whether that code created the account.

```req
id: SWR-API-107
title: New account in the answer to a code
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-177
sources: D-140
verification: test
rationale: Only a new account gets to know the learner (SWR-APP-154). An account that exists, also one that has never answered the questions, goes on as before.
```

### SWR-API-108 Chosen name in the answer to a code

In its answer to a right sign-in code, the API shall give the name that the learner chose for the account, if there is one.

```req
id: SWR-API-108
title: Chosen name in the answer to a code
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-178
sources: D-140
verification: test
rationale: The sign-in greets an existing learner by name at once, also on a new phone before the restore (SWR-APP-156).
```

## 4. Guardians and supervisors

### SWR-API-030 Guardian invitation

The API shall send a guardian invitation link, valid for 7 days, to the email address that the learner entered.

```req
id: SWR-API-030
title: Guardian invitation
type: functional
status: approved
priority: should
phase: launch
parents: SYS-081, SYS-082
sources: D-021
verification: test
rationale: The link reaches only the intended person.
```

### SWR-API-031 Guardian sign-in

The API shall let a guardian or supervisor sign in with a one-time code sent to the email address that received the invitation.

```req
id: SWR-API-031
title: Guardian sign-in
type: functional
status: approved
priority: should
phase: launch
parents: SYS-082
sources: D-203
verification: test
rationale: There is no password and no eID (D-203).
```

### SWR-API-032 Guardian view data

For a guardian or supervisor, the API shall return only the learner's progress per test area, readiness estimate, exam simulation results and study plan, computed with the core, and only while the learner's link is active.

```req
id: SWR-API-032
title: Guardian view data
type: functional
status: approved
priority: should
phase: launch
parents: SYS-083, SYS-081
verification: test
rationale: The guardian sees what helps them support the learner and nothing more.
```

## 5. Packages, prices and purchases

### SWR-API-033 Price table

The API shall keep a price table with the price of each package, and of the bundle of a country with more than one package, for access periods of 1, 3 and 12 months.

```req
id: SWR-API-033
title: Price table
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-084, SYS-114
sources: D-016, D-203
verification: test
rationale: Prices are business data that the business owner sets (D-016). A bundle is worth selling only when there is more than one package (D-203).
```

### SWR-API-034 Order amount from the price table

The API shall create each Mollie payment with the amount from its own price table, never from the request.

```req
id: SWR-API-034
title: Order amount from the price table
type: functional
status: verified
priority: must
phase: launch
parents: SYS-088
sources: ADR-007, D-145
verification: test
rationale: A buyer must not be able to set their own price. The pilot takes no payments, so this comes with the launch (D-145).
```

### SWR-API-035 Payment confirmed with Mollie

On a Mollie webhook, the API shall fetch the payment from Mollie by its ID and grant the entitlement only when the payment's status is paid.

```req
id: SWR-API-035
title: Payment confirmed with Mollie
type: functional
status: verified
priority: must
phase: launch
parents: SYS-088
sources: ADR-007, D-145
verification: test
rationale: The webhook carries only an ID, so a forged call cannot create a paid order (ADR-007). The pilot takes no payments, so this comes with the launch (D-145).
```

### SWR-API-036 One entitlement per payment

The API shall grant one entitlement per paid payment, also when the webhook for the payment arrives several times.

```req
id: SWR-API-036
title: One entitlement per payment
type: functional
status: verified
priority: must
phase: launch
parents: SYS-085
sources: ADR-007, D-145
verification: test
rationale: Mollie repeats webhooks, and a repeat must not double the access. The pilot takes no payments, so this comes with the launch (D-145).
```

### SWR-API-037 Access period

The API shall start a purchased entitlement at the time of payment and end it when the access period has passed, without renewal or further charge.

```req
id: SWR-API-037
title: Access period
type: functional
status: verified
priority: must
phase: launch
parents: SYS-085
sources: D-016, D-145
verification: test
rationale: Packages are time-limited without automatic renewal (D-016). The pilot takes no payments, so this comes with the launch (D-145).
```

### SWR-API-038 Country bundle

For a paid country bundle, the API shall grant an entitlement to every package of the country with the bundle's access period.

```req
id: SWR-API-038
title: Country bundle
type: functional
status: verified
priority: must
phase: launch
parents: SYS-084
sources: D-016, D-145
verification: test
rationale: The bundle is one purchase of all packages (D-016). The pilot takes no payments, so this comes with the launch (D-145).
```

### SWR-API-039 Test mode in the pilot

In the pilot, the API shall refuse to start when its Mollie API key is a live key.

```req
id: SWR-API-039
title: Test mode in the pilot
type: constraint
status: verified
priority: must
phase: pilot
parents: SYS-160
sources: D-039
verification: test
rationale: No real payments may happen in the pilot (D-039).
```

### SWR-API-040 No card data

The API shall never receive, store or log card numbers.

```req
id: SWR-API-040
title: No card data
type: constraint
status: verified
priority: must
phase: pilot
parents: SYS-152
sources: ADR-007
verification: inspection
rationale: Card details are entered only in Mollie's hosted checkout (ADR-007).
```

### SWR-API-041 One entitlement model

The API shall store every entitlement with its account, package, start, end and source, where the source is one of invitation, web purchase, store purchase, guardian purchase, school licence, gift code and free access code.

```req
id: SWR-API-041
title: One entitlement model
type: constraint
status: implemented
priority: should
phase: pilot
parents: SYS-123, SYS-090
sources: ADR-001, D-035, D-114
verification: inspection
rationale: School licences can then be added without changing the model (D-035).
```

### SWR-API-042 Extending access

When the account already has a valid entitlement to the package, the API shall start the new entitlement at the end of the current one.

```req
id: SWR-API-042
title: Extending access
type: functional
status: approved
priority: should
phase: launch
parents: SYS-087
verification: test
rationale: Buying early must not waste days.
```

### SWR-API-043 Consent stored

The API shall store with each order the buyer's agreement to immediate access and confirmation that the right of withdrawal is lost, with the time.

```req
id: SWR-API-043
title: Consent stored
type: functional
status: approved
priority: must
phase: launch
parents: SYS-092
verification: test
rationale: The record proves the consent if the buyer later wants to withdraw.
```

### SWR-API-044 Receipt

After a paid web purchase, the API shall email the buyer a receipt with the seller's name, organisation number and address, the package, the access period, the price and the VAT amount.

```req
id: SWR-API-044
title: Receipt
type: functional
status: approved
priority: must
phase: launch
parents: SYS-093
sources: ADR-007
verification: test
rationale: Consumer and bookkeeping rules require a receipt.
```

### SWR-API-045 Store purchase verification

The API shall verify each App Store purchase with the App Store Server API and each Google Play purchase with the Google Play Developer API before it grants the entitlement.

```req
id: SWR-API-045
title: Store purchase verification
type: functional
status: approved
priority: must
phase: launch
parents: SYS-089
sources: ADR-009
verification: test
rationale: Purchase data from a device is never trusted (ADR-009).
```

### SWR-API-046 Store purchase linked to the account

The API shall grant the entitlement of a store purchase to the account whose purchase ID matches the purchase's appAccountToken or obfuscatedAccountId.

```req
id: SWR-API-046
title: Store purchase linked to the account
type: functional
status: approved
priority: must
phase: launch
parents: SYS-090
sources: ADR-009
verification: test
rationale: The purchase then reaches the right account on all devices.
```

### SWR-API-047 Google Play consumption

The API shall consume a Google Play purchase only after it has stored the entitlement.

```req
id: SWR-API-047
title: Google Play consumption
type: functional
status: approved
priority: must
phase: launch
parents: SYS-089
sources: ADR-009
verification: test
rationale: Consuming first could lose a paid purchase if the API stopped in between.
```

### SWR-API-048 Store refunds end access

The API shall end an entitlement when App Store Server Notifications report a refund of its purchase or the Google Play Voided Purchases API lists the purchase.

```req
id: SWR-API-048
title: Store refunds end access
type: functional
status: approved
priority: must
phase: launch
parents: SYS-094
sources: ADR-009
verification: test
rationale: A refunded purchase gives no access (SYS-094).
```

### SWR-API-049 Web refund

When the business owner refunds a web purchase, the API shall refund the full amount through Mollie and end the entitlement that the purchase gave.

```req
id: SWR-API-049
title: Web refund
type: functional
status: approved
priority: must
phase: launch
parents: SYS-094
sources: ADR-007
verification: test
rationale: A refunded purchase gives no access (SYS-094).
```

### SWR-API-050 Guardian purchase

After a paid guardian purchase, the API shall link the entitlement to the learner account of the email address that the guardian entered, and shall create that account if it does not exist.

```req
id: SWR-API-050
title: Guardian purchase
type: functional
status: deprecated
priority: must
phase: launch
parents: SYS-164
sources: D-043, D-203
verification: test
rationale: A guardian can buy for a learner without BankID (D-043). Deprecated by D-203: a guardian buys a gift code (SWR-API-052).
```

### SWR-API-051 Learner age in a guardian purchase

The API shall accept a guardian purchase only when the learner's date of birth stated by the guardian gives an age of 15 to 17 on the day of purchase.

```req
id: SWR-API-051
title: Learner age in a guardian purchase
type: functional
status: deprecated
priority: must
phase: launch
parents: SYS-164, SYS-079
sources: D-021, D-043, D-203
verification: test
rationale: The guardian route is for minors from 15 (D-021, D-043). Deprecated by D-203: a gift code is redeemed by an account, whose owner has confirmed the age (SWR-API-022).
```

### SWR-API-052 Gift codes

The API shall create a gift code for one use for each paid gift purchase, and grant its package and access period to the account that redeems it, starting at redemption.

```req
id: SWR-API-052
title: Gift codes
type: functional
status: approved
priority: should
phase: launch
parents: SYS-097
sources: D-020, D-203
verification: test
rationale: A parent buys the code and gives it to the learner (D-203). Gifts are a sales channel too (D-020).
```

### SWR-API-102 Free access codes

The API shall create free access codes for one use each, and grant a code's package and access period to the account that redeems it, starting at redemption.

```req
id: SWR-API-102
title: Free access codes
type: functional
status: approved
priority: must
phase: launch
parents: SYS-173
sources: D-114
verification: test
rationale: Free access codes work like gift codes without a payment (SWR-API-052), with the source free access code (SWR-API-041).
```

### SWR-API-103 Ending an entitlement

When the business owner ends an entitlement, the API shall set its end to the time of ending and keep the account and its answer events.

```req
id: SWR-API-103
title: Ending an entitlement
type: functional
status: implemented
priority: must
phase: pilot
parents: SYS-174
sources: D-114
verification: test
rationale: The next sync then leaves the entitlement out (SWR-API-007), and the learner's history stays if the access is given again.
```

### SWR-API-053 Package catalogue

The API shall provide a catalogue of the packages offered in each country, read from the content releases and the price table.

```req
id: SWR-API-053
title: Package catalogue
type: functional
status: approved
priority: must
phase: later
parents: SYS-115
sources: D-010
verification: test
rationale: A new package then needs no app update (D-010).
```

### SWR-API-054 Prices in the country's currency

The API's price table shall hold each price in the currency of the package's country.

```req
id: SWR-API-054
title: Prices in the country's currency
type: functional
status: approved
priority: must
phase: later
parents: SYS-116
sources: D-006
verification: test
rationale: Learners in each country pay in their own currency (D-006).
```

### SWR-API-104 Klarna payment data

The API shall create a payment by Klarna with the order lines and the buyer's billing address that Mollie requires for Klarna.

```req
id: SWR-API-104
title: Klarna payment data
type: functional
status: approved
priority: must
phase: launch
parents: SYS-175
sources: D-127, ADR-007
verification: test
rationale: Mollie requires order lines and the buyer's given and family name, street address, postal code, city, country and email address for Klarna. Payments by Swish and card still carry no personal data (ADR-007).
```

### SWR-API-110 Purchases in the sync

With every sync, the API shall give the signed-in account its own orders that are paid or wait for their payment, each with its number, package, access period, last day of access, price, VAT, currency, time of payment and whether money moved.

```req
id: SWR-API-110
title: Purchases in the sync
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-233, SYS-077
sources: D-206, D-207
verification: test
rationale: The receipts reach every phone of the account with the entitlements, without a request of their own. The refunds join them when the API makes refunds (SWR-API-049).
```

## 6. Pass guarantee

### SWR-API-055 Engagement log

The API shall keep for each account and package a log of every answered question, every exam simulation with its result and the study time per day, computed from the answer and session events.

```req
id: SWR-API-055
title: Engagement log
type: functional
status: approved
priority: must
phase: launch
parents: SYS-098
sources: D-015
verification: test
rationale: Guarantee eligibility is decided from logged engagement (D-015).
```

### SWR-API-056 Conditions kept with the purchase

The API shall store with each purchase the version of the guarantee conditions that applied at the time of purchase.

```req
id: SWR-API-056
title: Conditions kept with the purchase
type: functional
status: approved
priority: must
phase: launch
parents: SYS-099
sources: D-015
verification: test
rationale: A later change of the conditions must not affect earlier buyers.
```

### SWR-API-057 Eligibility decision

For each guarantee claim, the API shall decide eligibility by applying the purchase's guarantee conditions to the engagement log, and shall store the result of each condition.

```req
id: SWR-API-057
title: Eligibility decision
type: functional
status: approved
priority: must
phase: launch
parents: SYS-099
sources: D-015
verification: test
rationale: The decision must be consistent and explainable.
```

### SWR-API-058 Claim period

The API shall accept a guarantee claim only within the claim period stated in the purchase's guarantee conditions.

```req
id: SWR-API-058
title: Claim period
type: functional
status: approved
priority: must
phase: launch
parents: SYS-100
verification: test
rationale: The conditions limit when a claim can be made.
```

### SWR-API-059 Claim decision

The API shall store the business owner's decision on each claim with the time and the staff account.

```req
id: SWR-API-059
title: Claim decision
type: functional
status: approved
priority: must
phase: launch
parents: SYS-101
sources: D-015
verification: test
rationale: Every decision can be traced afterwards.
```

## 7. Content delivery

### SWR-API-060 Latest release

The API shall return the latest approved content release of each package and language, with its version and the address of its manifest.

```req
id: SWR-API-060
title: Latest release
type: functional
status: approved
priority: must
phase: launch
parents: SYS-112
sources: ADR-001
verification: test
rationale: The app checks for corrections each time it opens with a connection.
```

### SWR-API-061 Access to release files

The API shall give a device links to the files of a package's content release only when the device's account has a valid entitlement to the package, except for the free-tier files, and each link shall expire after one hour.

```req
id: SWR-API-061
title: Access to release files
type: functional
status: approved
priority: must
phase: launch
parents: SYS-112
sources: ADR-003
verification: test
rationale: Paid content is only for paying learners.
```

### SWR-API-062 Free tier without sign-in

The API shall serve the free-tier content of each package without sign-in.

```req
id: SWR-API-062
title: Free tier without sign-in
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-080
sources: D-017, D-134
verification: test
rationale: The free tier works without an account (SYS-080).
```

### SWR-API-063 Free answers added at sign-in

The API shall add the answer events made on a device before sign-in to the account that the device signs in to.

```req
id: SWR-API-063
title: Free answers added at sign-in
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-096
sources: D-134
verification: test
rationale: Progress from the free tier is kept (SYS-096).
```

### SWR-API-105 Only free answers before sign-in

Of the answer events made on a device before sign-in, the API shall add to the account only the answers to free-tier questions.

```req
id: SWR-API-105
title: Only free answers before sign-in
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-096
sources: D-134
verification: test
rationale: Before sign-in, a device can only have answered free-tier questions. Other answers would be made up, and must not change the progress of an account.
```

### SWR-API-064 Content version of answers

The API shall store the content version with each answer event.

```req
id: SWR-API-064
title: Content version of answers
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-108
verification: test
rationale: Every answer points to the exact version that the learner saw (SYS-108).
```

### SWR-API-099 Update server

The API shall serve the app's updates with version 1 of the Expo Updates protocol, and answer each request with the latest update for its runtime version and platform.

```req
id: SWR-API-099
title: Update server
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-171
sources: ADR-010, D-113
verification: test
rationale: ADR-010 serves the updates from the EU instead of EAS Update. The same server serves the store apps after the launch (D-113).
```

### SWR-API-100 Signed updates

The publish command shall sign each update of the app with the business owner's code signing key before it stores the update.

```req
id: SWR-API-100
title: Signed updates
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-172
sources: ADR-010
verification: test
rationale: The app applies only signed updates (SWR-APP-143). Only CI and the business owner hold the key (ADR-010).
```

### SWR-API-101 No lower store schema

The publish command shall refuse an update or a rollback that would lower the schema version of the app's local store.

```req
id: SWR-API-101
title: No lower store schema
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-171
sources: ADR-010
verification: test
rationale: An app whose local store has a newer schema than its code cannot open the store, so the learner would lose the history on the device (ADR-010).
```

## 8. Sync between devices

### SWR-API-065 Changes from other devices

In each sync response, the API shall return the answer events, settings and entitlements that changed since the device's previous sync.

```req
id: SWR-API-065
title: Changes from other devices
type: functional
status: implemented
priority: must
phase: pilot
parents: SYS-077
sources: ADR-001
verification: test
rationale: Every device shows the same data within 60 seconds (SYS-077).
```

### SWR-API-066 Restore data

The API shall let a signed-in device download all settings, entitlements and answer events of the account.

```req
id: SWR-API-066
title: Restore data
type: functional
status: implemented
priority: must
phase: pilot
parents: SYS-074
verification: test
rationale: A new device restores everything from the account (SYS-074).
```

### SWR-API-067 Restore time

The API shall return the restore data of an account with 20,000 answer events within 10 seconds at p95.

```req
id: SWR-API-067
title: Restore time
type: quality
status: implemented
priority: must
phase: pilot
parents: SYS-074
verification: test
rationale: The app has 60 seconds for the whole restore (SYS-074).
```

### SWR-API-068 Settings stored

The API shall store the learner's interface language, content language, read-aloud settings, reminder times and appearance.

```req
id: SWR-API-068
title: Settings stored
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-074, SYS-077
verification: test
rationale: Settings follow the learner to a new device.
```

### SWR-API-106 Answers stored with the account

The API shall store the learner's chosen name, picture, licence package, level and planned test date with the account.

```req
id: SWR-API-106
title: Answers stored with the account
type: functional
status: verified
priority: should
phase: pilot
parents: SYS-178
sources: D-140
verification: test
rationale: A device where the learner signs in gets the answers of the first questions (SYS-178, SWR-APP-154). The picture is the name of a drawn picture, never an image. The answers are personal data, listed in the data inventory and deleted with the account.
```

### SWR-API-109 Check answers in the sync

The API shall accept an answer event marked as a check answer when its question is a check question of the content release, store it once with the account, and return it in the sync as it returns the other answer events (SWR-API-065).

```req
id: SWR-API-109
title: Check answers in the sync
type: functional
status: approved
priority: must
phase: pilot
parents: SYS-209, SYS-067
sources: ADR-001, D-152
verification: test
rationale: The state of each moment comes from the learner's latest check (SWR-APP-163), so a new phone shows the same states (SYS-074). Check questions are no part of the question bank (D-152), so the intake checks them against the checks of the release.
```

## 9. Metrics, surveys and reports

### SWR-API-069 Product metrics

Every day, the API shall compute for the previous day the new accounts, the daily, weekly and monthly active users, the active free-tier users, the purchases, the paying users and the share of free-tier users who bought within 30 days.

```req
id: SWR-API-069
title: Product metrics
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-118
sources: D-002, D-041
verification: test
rationale: The metrics measure the business goals (D-002, D-041).
```

### SWR-API-070 Pseudonymous analytics

The API shall store analytics events with a pseudonymous ID that differs from the account ID, and with no name, identity number, email address or text written by the learner.

```req
id: SWR-API-070
title: Pseudonymous analytics
type: constraint
status: verified
priority: must
phase: pilot
parents: SYS-122
verification: test
rationale: Product analytics must not identify a learner (SYS-122).
```

### SWR-API-071 Pilot exit measures

Every week, the API shall compute the pilot exit measures of D-040: active testers per week, the share of testers active in every week up to week four, the survey results on willingness to pay and on rating, and the resolution time of each error report.

```req
id: SWR-API-071
title: Pilot exit measures
type: functional
status: approved
priority: must
phase: pilot
parents: SYS-119
sources: D-040
verification: test
rationale: The PO decides on the launch from these measures (D-040).
```

### SWR-API-072 Survey delivery

The API shall include an active survey in the sync response of each account in the survey's target group that has not answered or dismissed it.

```req
id: SWR-API-072
title: Survey delivery
type: functional
status: implemented
priority: must
phase: pilot
parents: SYS-120
verification: test
rationale: The survey reaches the selected learners without a push service.
```

### SWR-API-073 Survey answers

The API shall store survey answers with the pseudonymous analytics ID, separate from the account data.

```req
id: SWR-API-073
title: Survey answers
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-120, SYS-122
verification: test
rationale: Survey results are analysed without names.
```

### SWR-API-074 Reasons for stopping

The API shall store each reason for stopping with the chosen options, the free text and the pseudonymous analytics ID.

```req
id: SWR-API-074
title: Reasons for stopping
type: functional
status: implemented
priority: must
phase: pilot
parents: SYS-121
sources: D-002
verification: test
rationale: The reasons are analysed together with the metrics.
```

### SWR-API-075 Crash-free sessions

The API shall store crash reports and compute each week the share of app sessions that ended without a crash.

```req
id: SWR-API-075
title: Crash-free sessions
type: functional
status: verified
priority: must
phase: pilot
parents: SYS-132
sources: ADR-003
verification: test
rationale: SYS-132 is measured from our own data (ADR-003).
```

## 10. Schools

### SWR-API-076 School organisations

The API shall let a driving school have an organisation account with administrator and instructor users.

```req
id: SWR-API-076
title: School organisations
type: functional
status: approved
priority: should
phase: later
parents: SYS-124
sources: D-035
verification: test
rationale: Schools are the long-term sales channel (D-035).
```

### SWR-API-077 School licences

The API shall store each school licence order with its package, access period, number of licences and invoice reference.

```req
id: SWR-API-077
title: School licences
type: functional
status: approved
priority: should
phase: later
parents: SYS-125
sources: D-018, D-035
verification: test
rationale: Schools pay by invoice outside the stores (D-018).
```

### SWR-API-078 Activation codes

The API shall create activation codes for one use from a school's licences, each giving one learner an entitlement with the source school licence.

```req
id: SWR-API-078
title: Activation codes
type: functional
status: approved
priority: should
phase: later
parents: SYS-126
sources: D-035
verification: test
rationale: The school hands out access to its students (D-035).
```

### SWR-API-079 Sharing with a school

The API shall return a learner's data to a school only while the learner holds a licence from the school or has accepted the school's link.

```req
id: SWR-API-079
title: Sharing with a school
type: functional
status: approved
priority: should
phase: later
parents: SYS-128, SYS-127
verification: test
rationale: The learner controls who sees their progress (SYS-128).
```

## 11. Privacy and security

### SWR-API-080 Data in the EU/EEA

The API's containers, database, backups, email sending and object storage shall run in Scaleway's Paris region.

```req
id: SWR-API-080
title: Data in the EU/EEA
type: constraint
status: approved
priority: must
phase: pilot
parents: SYS-138
sources: D-027, ADR-003
verification: inspection
rationale: Personal data stays in the EU/EEA (D-027).
```

### SWR-API-081 Data inventory

The repository shall contain a data inventory that lists every personal data item that the system stores, with its purpose, legal basis, storage location and retention.

```req
id: SWR-API-081
title: Data inventory
type: constraint
status: approved
priority: must
phase: pilot
parents: SYS-141
sources: A-001
verification: inspection
rationale: The system may collect only what the inventory lists (SYS-141).
```

### SWR-API-082 External services in the data inventory

The data inventory shall list every external service that receives personal data, with its role as processor or independent controller, its data processing agreement, its processing locations and its transfer basis.

```req
id: SWR-API-082
title: External services in the data inventory
type: constraint
status: approved
priority: must
phase: pilot
parents: SYS-139, SYS-141
sources: D-027
verification: inspection
rationale: Compliance with SYS-139 is checked service by service.
```

### SWR-API-083 Retention

Every day, the API shall delete or anonymise the personal data of accounts whose last entitlement ended more than 24 months earlier, keeping only the purchase records that the Bookkeeping Act requires.

```req
id: SWR-API-083
title: Retention
type: functional
status: approved
priority: must
phase: launch
parents: SYS-142
verification: test
rationale: Data that is no longer needed must not be kept (SYS-142).
```

### SWR-API-084 Data export

The API shall produce an export of the account's personal data as JSON that contains every item listed in the data inventory for accounts.

```req
id: SWR-API-084
title: Data export
type: functional
status: approved
priority: must
phase: launch
parents: SYS-145
verification: test
rationale: The export must be complete to meet the right of access.
```

### SWR-API-085 Account deletion

Within 30 days of a deletion request, the API shall erase or anonymise the account's personal data, keeping only the purchase records that the Bookkeeping Act requires, and shall end all device sessions of the account at once.

```req
id: SWR-API-085
title: Account deletion
type: functional
status: approved
priority: must
phase: launch
parents: SYS-147
verification: test
rationale: The right to erasure has a deadline (SYS-147).
```

### SWR-API-086 Encryption in transit

The API shall accept connections only over HTTPS with TLS 1.2 or later.

```req
id: SWR-API-086
title: Encryption in transit
type: constraint
status: approved
priority: must
phase: pilot
parents: SYS-148
verification: test
rationale: Personal data must be encrypted in transit.
```

### SWR-API-087 Encryption at rest

The managed database and its backups shall be encrypted at rest.

```req
id: SWR-API-087
title: Encryption at rest
type: constraint
status: approved
priority: must
phase: pilot
parents: SYS-148
sources: ADR-003
verification: inspection
rationale: A stolen disk or backup reveals nothing.
```

### SWR-API-088 Staff two-factor authentication

The API shall require an individual staff account with two-factor authentication for every admin function and every content tool function.

```req
id: SWR-API-088
title: Staff two-factor authentication
type: constraint
status: approved
priority: must
phase: pilot
parents: SYS-149
verification: test
rationale: Staff access must be personal and hard to steal (SYS-149).
```

### SWR-API-089 Staff access log

The API shall log every staff access to personal data with the staff account, the time, the action and the affected account, and shall keep the log for 12 months.

```req
id: SWR-API-089
title: Staff access log
type: functional
status: approved
priority: must
phase: pilot
parents: SYS-149
verification: test
rationale: Every access can be reviewed afterwards.
```

### SWR-API-090 Two-factor authentication at service providers

Every staff account at an external service that holds personal data or keys of the system shall use two-factor authentication.

```req
id: SWR-API-090
title: Two-factor authentication at service providers
type: constraint
status: approved
priority: must
phase: pilot
parents: SYS-149
verification: inspection
rationale: A console account at a provider gives access to all data.
```

### SWR-API-091 Logs without sensitive data

The API's logs shall contain no identity numbers, payment data, sign-in codes, session tokens or text of coach conversations.

```req
id: SWR-API-091
title: Logs without sensitive data
type: constraint
status: implemented
priority: must
phase: pilot
parents: SYS-153
verification: test
rationale: Logs are read by many people and kept for a long time.
```

### SWR-API-092 Free plans in the pilot

In the pilot, the repository shall list every external service with its plan, and every service except Amazon Bedrock and the managed database shall be on a free plan or in test mode.

```req
id: SWR-API-092
title: Free plans in the pilot
type: constraint
status: approved
priority: must
phase: pilot
parents: SYS-162
sources: D-039, D-104
verification: inspection
rationale: The pilot runs at zero cost except the approved items (D-039, D-042, D-104).
```

### SWR-API-093 Backend security review

Before the public launch and before each major release, the API shall pass a review against OWASP ASVS level 2, with the findings and their resolution recorded in the repository.

```req
id: SWR-API-093
title: Backend security review
type: constraint
status: approved
priority: must
phase: launch
parents: SYS-151
verification: inspection
rationale: The backend holds identities and purchases.
```

## 12. Performance and capacity

### SWR-API-094 Response time

The API shall complete requests other than coach requests within 500 ms at p95 under the load of SYS-134, measured with a load test in an environment equal to production.

```req
id: SWR-API-094
title: Response time
type: quality
status: approved
priority: must
phase: launch
parents: SYS-133
verification: test
rationale: Sync and purchases must feel instant (SYS-133).
```

### SWR-API-095 Peak load

The API shall serve 500 requests per second with the request mix of 5,000 simultaneously active learners, with less than 0.1% failed requests, in a load test.

```req
id: SWR-API-095
title: Peak load
type: quality
status: approved
priority: must
phase: launch
parents: SYS-134
sources: D-025
verification: test
rationale: This is the expected peak at 50,000 monthly active users (D-025).
```

### SWR-API-096 Stateless containers

The API shall keep no state in a container's memory or disk between requests.

```req
id: SWR-API-096
title: Stateless containers
type: constraint
status: approved
priority: must
phase: launch
parents: SYS-135
sources: ADR-003
verification: inspection
rationale: More containers can then serve ten times the load without code changes (SYS-135).
```

### SWR-API-097 Health check

The API shall provide a health endpoint that reports whether the database can be reached.

```req
id: SWR-API-097
title: Health check
type: functional
status: verified
priority: must
phase: launch
parents: SYS-136
sources: ADR-003
verification: test
rationale: The container platform and the uptime monitor detect failures within minutes.
```

### SWR-API-098 Availability

The API's sign-in, purchase and sync functions shall be available 99.5% of each calendar month, excluding announced maintenance of at most 4 hours, measured every minute by an uptime monitor.

```req
id: SWR-API-098
title: Availability
type: quality
status: approved
priority: must
phase: launch
parents: SYS-136
verification: analysis
rationale: Learners must be able to sign in, buy and sync when they need to.
```

## Change log

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-12-07 | First version, approved by the PO's merge. |
| 1.1 | 2026-12-07 | Added SWR-API-009 to SWR-API-098 for SYS-070 to SYS-168, approved by the PO's merge. |
| 1.2 | 2026-12-10 | SWR-API-010 to SWR-API-014 are verified: WP-010 added sign-in with email codes, invitations, entitlements and device sessions to the API, and TC-API-008 to TC-API-010 pass. SWR-API-009 stays approved until the API sends its emails through Scaleway's Transactional Email. |
| 1.3 | 2026-12-10 | Change request for D-113 and D-114: SWR-API-099 to SWR-API-101 for the update server and the publish command, SWR-API-102 for free access codes and SWR-API-103 for ending an entitlement. SWR-API-007 is needed from the pilot, and SWR-API-041 adds the source free access code. |
| 1.4 | 2026-12-11 | SWR-API-103 is implemented: the admin routes of WP-010 end an entitlement at the time of ending and keep the account. TC-API-058 follows with the sync (WP-025). |
| 1.5 | 2026-12-12 | WP-023 stores error reports with their states and official results. SWR-API-001, SWR-API-002 and SWR-API-004 are verified, because TC-API-001 and TC-API-003 pass. |
| 1.6 | 2026-12-12 | WP-025 adds the sync. SWR-API-064, SWR-API-068 and SWR-API-007 are verified, because TC-API-035, TC-API-037, TC-API-006 and TC-API-058 pass. SWR-API-006, SWR-API-065, SWR-API-066 and SWR-API-067 are implemented until the app's sync (TC-APP-060, TC-APP-066, TC-APP-067) and the deployed API (TC-API-036) test them |
| 1.7 | 2026-12-13 | WP-020 adds the coach route and the API's log, which holds counts, costs and error codes as JSON lines. SWR-API-091 is implemented: `services/api/test/logs.test.ts` finds no sign-in code, session token or coach text in the log. TC-API-048 passes when the test also covers identity numbers (EP-015) and payment data (WP-028). |
| 1.8 | 2026-12-13 | SWR-API-006 is verified, because TC-APP-060 passes with the app's sync (WP-026). |
| 1.9 | 2026-12-13 | WP-027 adds the change of email address and the move of an account. SWR-API-016 is verified, because TC-API-011 passes. SWR-API-015 is implemented until its system test case TC-APP-068 runs against the pilot's server with real email (WP-038, D-116). |
| 1.10 | 2026-12-13 | WP-034 adds the routes of the app sessions and the crash reports, the weekly crash-free share for the admin and the job that deletes crash reports after 90 days. SWR-API-075 is verified, because TC-APP-100 passes. |
| 1.11 | 2026-12-13 | WP-034 adds the daily job of the product metrics, which counts each day in Swedish time and stores only the counts, and the admin route that reads them. The share of app sessions without a crash now counts weeks in Swedish time. SWR-API-069 is verified, because TC-API-038 passes. SWR-API-070 is implemented: `services/api/test/metrics.test.ts` finds no account ID, name or email address in the analytics tables, and TC-API-039 passes when the survey tables of WP-035 join it. |
| 1.12 | 2026-12-13 | WP-035 adds the surveys, their delivery in the sync and the reasons for stopping. SWR-API-070 and SWR-API-073 are verified, because TC-API-039 passes. SWR-API-072 and SWR-API-074 are implemented until their system test cases TC-APP-091 and TC-APP-092 run with the app's screens (WP-035, part 3) on the emulator (WP-038). |
| 1.13 | 2026-12-13 | WP-012 adds the update server and the publish command. SWR-API-099, SWR-API-100 and SWR-API-101 are verified, because TC-API-055 and TC-API-056 pass. |
| 1.14 | 2026-12-13 | WP-028 adds the price table, the checkout token, the orders, Mollie's payments and the webhook. SWR-API-033 to SWR-API-040 are verified, because TC-API-021 to TC-API-025 pass with a stand-in for Mollie's API. SWR-API-041 is implemented: entitlements carry a start and one of the seven sources, and TC-API-026 still names six. |
| 1.15 | 2026-12-13 | WP-010 adds the start script of the API's service, its settings from the environment, email through Scaleway and the migrate script. SWR-API-097 is verified, because TC-API-053 passes: the health check asks the database. |
| 1.16 | 2026-12-14 | Change request for D-127: SWR-API-104 sends the order lines and the billing address with a payment by Klarna, from the launch. |
| 1.17 | 2026-12-16 | Change request for D-134: the free tier comes into the pilot. SWR-API-062 and SWR-API-063 move from the launch to the pilot, and SWR-API-062 becomes a must. SWR-API-105 is new: of the answers made before sign-in, only those to free-tier questions join the account. |
| 1.18 | 2026-12-16 | SWR-API-062, SWR-API-063 and SWR-API-105 are verified: WP-086 lets the API hold the content releases and serve the free tier of each package without sign-in, and the sync adds an answer made without an account only when its question is in the free tier of its release. TC-API-060 and TC-API-061 pass. |
| 1.19 | 2026-12-18 | Change request for D-140: SWR-API-106 stores the answers to a new learner's first questions with the account, and the answer to a right sign-in code says whether the code created the account (SWR-API-107) and gives the learner's chosen name (SWR-API-108). |
| 1.20 | 2026-12-20 | Change request for D-145: the pilot takes no payments, so SWR-API-034 to SWR-API-038 move from the pilot to the launch. They stay verified, and their code stays. The introduction counts every requirement. |
| 1.21 | 2026-12-20 | Change request for the plan (D-152, D-155): SWR-API-109 takes the answers of the checks of the moments into the sync, so that the states of the moments follow the learner to every device. |
| 1.22 | 2026-12-21 | SWR-API-106, SWR-API-107 and SWR-API-108 are verified: WP-095 keeps a new learner's answers with the account in the sync, and the answer to a right code says whether it created the account and gives the chosen name. |
| 1.23 | 2026-12-25 | WP-080, change request for D-203: the price table of SWR-API-033 holds the access periods of 1, 3 and 12 months in place of 3, 6 and 12, and a bundle only for a country with more than one package. It stays verified, because TC-API-021 passes with the new periods. |
| 1.24 | 2026-12-25 | Change request for D-203: no eID is needed, so SWR-API-017 to SWR-API-019, SWR-API-021, SWR-API-023, SWR-API-027 to SWR-API-029, SWR-API-050 and SWR-API-051 are deprecated. SWR-API-020 has no field for an identity number, SWR-API-022 takes the minimum age from the accepted terms, SWR-API-026 limits the devices of every account, SWR-API-031 signs a guardian in by email, and the gift codes of SWR-API-052 move to the launch. SWR-API-009 refines SYS-073 in place of SYS-165 (WP-080). |
| 1.25 | 2026-12-25 | Change request for the receipts (D-206, D-207): SWR-API-110 gives the account its own purchases with every sync. The PO approved the flow and the design in chat, and the merge baselines it (WP-167). |
| 1.26 | 2026-12-25 | SWR-API-110 is verified, because the automated test of TC-API-065 passes (WP-167). |
