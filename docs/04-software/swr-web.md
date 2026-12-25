---
id: SRS-001.WEB
title: Software Requirements - Web Pages (WEB)
type: specification
part of: SRS-001
status: approved
version: 1.6
date: 2026-12-25
owner: Claude (senior systems engineer)
approver: Product Owner
---

# Software Requirements: Web Pages (WEB)

The web pages are the public pages: the web checkout, the privacy notice and the terms of use (ADR-001). They are static pages built with Astro, with almost no JavaScript (tools landscape). The checkout calls the API, and the API creates the payment at Mollie (ADR-007). There is no web app for learners (D-022).

Definitions are in the [SyRS](../03-system/syrs.md), section 5, and the conventions in [srs.md](srs.md).

This file has 23 software requirements, of which SWR-WEB-003 is deprecated. Of the 22 in force, 7 are for the pilot, 12 for the launch and 3 for later.

## 1. Web checkout

### SWR-WEB-001 Package choice

The web checkout shall show the packages, the bundle of a country with more than one package, and the access periods of 1, 3 and 12 months with the prices from the API.

```req
id: SWR-WEB-001
title: Package choice
type: functional
status: approved
priority: must
phase: launch
parents: SYS-084
sources: D-016, D-145, D-203
verification: test
rationale: The buyer chooses what to buy (D-016). The pilot takes no payments, so this comes with the launch (D-145).
```

### SWR-WEB-002 Checkout token in the pilot

In the pilot, the web checkout shall accept a purchase only with a valid checkout token from the app.

```req
id: SWR-WEB-002
title: Checkout token in the pilot
type: functional
status: approved
priority: must
phase: launch
parents: SYS-088
sources: ADR-007, D-145
verification: test
rationale: The token links the purchase to the tester's account (ADR-007). The pilot takes no payments, so this comes with the launch (D-145).
```

### SWR-WEB-003 Test mode notice

In the pilot, the web checkout shall state on every page that payments are made in test mode and that no money is charged.

```req
id: SWR-WEB-003
title: Test mode notice
type: functional
status: deprecated
priority: must
phase: pilot
parents: SYS-160
sources: D-039, D-145
verification: test
rationale: Testers must not believe that they pay real money (D-039). Deprecated by D-145: the pilot takes no payments, so it has no web checkout to show the notice on.
```

### SWR-WEB-004 Hosted payment

The web checkout shall send the buyer to Mollie's hosted checkout with Swish and card as payment methods.

```req
id: SWR-WEB-004
title: Hosted payment
type: functional
status: approved
priority: must
phase: launch
parents: SYS-088, SYS-152
sources: ADR-007, D-145
verification: test
rationale: Card details are entered only at the payment provider (SYS-152). The pilot takes no payments, so this comes with the launch (D-145).
```

### SWR-WEB-005 No card fields

The web pages shall contain no input field for card details.

```req
id: SWR-WEB-005
title: No card fields
type: constraint
status: approved
priority: must
phase: pilot
parents: SYS-152
verification: inspection
rationale: Card data never passes through our pages.
```

### SWR-WEB-006 Payment result

After payment, the web checkout shall show whether the payment succeeded, from the order status in the API, and tell the buyer that the access is ready in the app.

```req
id: SWR-WEB-006
title: Payment result
type: functional
status: approved
priority: must
phase: launch
parents: SYS-088
sources: ADR-007, D-145
verification: test
rationale: The buyer knows the result at once. The pilot takes no payments, so this comes with the launch (D-145).
```

### SWR-WEB-007 Sign-in before payment

From the launch, the web checkout shall require the buyer to sign in with a one-time code sent to their email address before payment.

```req
id: SWR-WEB-007
title: Sign-in before payment
type: functional
status: approved
priority: must
phase: launch
parents: SYS-088, SYS-073
sources: D-203, ADR-007
verification: test
rationale: Each purchase then belongs to an account (STK-021), and the receipt goes to a verified address (SYS-078).
```

### SWR-WEB-008 Information before payment

Before the buyer goes to payment, the web checkout shall show the price including VAT, the access period, the conditions of the pass guarantee and the information on the right of withdrawal.

```req
id: SWR-WEB-008
title: Information before payment
type: functional
status: approved
priority: must
phase: launch
parents: SYS-091
verification: test
rationale: Consumer law requires the information before payment.
```

### SWR-WEB-009 Consent before payment

The web checkout shall let the buyer continue to payment only after the buyer has agreed to immediate access and confirmed that the right of withdrawal is thereby lost.

```req
id: SWR-WEB-009
title: Consent before payment
type: functional
status: approved
priority: must
phase: launch
parents: SYS-092
verification: test
rationale: The consent must be given before payment.
```

### SWR-WEB-010 Guardian purchase

The web checkout shall let a buyer who signed in with BankID buy a package for a learner aged 15 to 17 by entering the learner's email address and date of birth.

```req
id: SWR-WEB-010
title: Guardian purchase
type: functional
status: deprecated
priority: must
phase: launch
parents: SYS-164
sources: D-043, D-203
verification: test
rationale: Guardians can buy for learners without BankID (D-043). Deprecated by D-203: a guardian buys a gift code (SWR-WEB-011).
```

### SWR-WEB-011 Gift purchase

The web checkout shall let a buyer buy a gift code for a package and access period, and show the code after payment.

```req
id: SWR-WEB-011
title: Gift purchase
type: functional
status: approved
priority: should
phase: launch
parents: SYS-097
sources: D-020, D-203
verification: test
rationale: A parent buys the code and gives it to the learner (D-203). Gifts are a sales channel too (D-020).
```

### SWR-WEB-021 Redeem a free access code

The web pages shall let a signed-in learner redeem a free access code for the learner's own account.

```req
id: SWR-WEB-021
title: Redeem a free access code
type: functional
status: approved
priority: must
phase: launch
parents: SYS-173
sources: D-114
verification: test
rationale: Apple's App Review Guidelines (3.1.1) do not let an app unlock content with its own codes. The code is therefore redeemed on the web pages, and the access reaches the app as an entitlement (SWR-APP-100), as section 3.1.3(b) allows for packages that the app also sells.
```

### SWR-WEB-012 Prices in the country's currency

The web checkout shall show each price in the currency of the package's country.

```req
id: SWR-WEB-012
title: Prices in the country's currency
type: functional
status: approved
priority: must
phase: later
parents: SYS-116
sources: D-006
verification: test
rationale: Buyers in each country pay in their own currency (D-006).
```

### SWR-WEB-013 Local formats

The web pages shall format dates, numbers and prices by the conventions of the page language and the package's country.

```req
id: SWR-WEB-013
title: Local formats
type: functional
status: approved
priority: should
phase: later
parents: SYS-117
verification: test
rationale: Familiar formats avoid misunderstandings.
```

### SWR-WEB-022 Klarna in the checkout

The web checkout shall offer Klarna as a payment method besides Swish and card.

```req
id: SWR-WEB-022
title: Klarna in the checkout
type: functional
status: approved
priority: must
phase: launch
parents: SYS-175
sources: D-127, ADR-007
verification: test
rationale: The PO wants Klarna next to Swish and card (D-127).
```

### SWR-WEB-023 Billing address only for Klarna

The web checkout shall ask for the buyer's billing address only when the buyer chooses to pay with Klarna.

```req
id: SWR-WEB-023
title: Billing address only for Klarna
type: functional
status: approved
priority: must
phase: launch
parents: SYS-175
sources: D-127, ADR-007
verification: test
rationale: Only Klarna needs the address, so a buyer who pays with Swish or card gives none (data minimisation, GDPR Article 5(1)(c)).
```

## 2. Information pages

### SWR-WEB-014 Privacy notice and terms

The web pages shall publish the current privacy notice and terms of use, each with its version and date.

```req
id: SWR-WEB-014
title: Privacy notice and terms
type: functional
status: approved
priority: must
phase: pilot
parents: SYS-144
verification: test
rationale: The app links to them, and people can read them before they install.
```

### SWR-WEB-015 Page languages

The web pages shall be available in Swedish, English, Arabic and Somali, with a right-to-left layout in Arabic.

```req
id: SWR-WEB-015
title: Page languages
type: functional
status: approved
priority: must
phase: pilot
parents: SYS-144, SYS-053
sources: D-007
verification: test
rationale: Buyers and learners read the same languages as in the app (D-007).
```

### SWR-WEB-020 Open-source notices on the web pages

The web pages shall link from every page to a page that lists the open-source software that the pages send to the browser, with the name, version and full licence text of each package and font.

```req
id: SWR-WEB-020
title: Open-source notices on the web pages
type: functional
status: approved
priority: must
phase: pilot
parents: SYS-169
verification: test
rationale: The pages send little third-party code, but each script and font that they send is a copy that needs its notices. A list generated from the build stays complete when dependencies change.
```

## 3. Privacy and security

### SWR-WEB-016 No third-party resources

The web pages shall load no scripts, fonts, images or tracking pixels from third parties.

```req
id: SWR-WEB-016
title: No third-party resources
type: constraint
status: approved
priority: must
phase: pilot
parents: SYS-138, SYS-141
sources: A-003
verification: test
rationale: Third-party resources send visitors' data to others, and without them no cookie banner is needed.
```

### SWR-WEB-017 HTTPS only

The web pages shall be served only over HTTPS with TLS 1.2 or later and with HTTP Strict Transport Security.

```req
id: SWR-WEB-017
title: HTTPS only
type: constraint
status: approved
priority: must
phase: pilot
parents: SYS-148
verification: test
rationale: Personal data must be encrypted in transit.
```

### SWR-WEB-018 Hosting in the EU/EEA

The web pages shall be served from a host in the EU/EEA.

```req
id: SWR-WEB-018
title: Hosting in the EU/EEA
type: constraint
status: approved
priority: must
phase: pilot
parents: SYS-138
sources: D-027
verification: inspection
rationale: Visitors' data stays in the EU/EEA (D-027).
```

### SWR-WEB-019 Web security review

Before the public launch and before each major release, the web checkout shall pass a review against OWASP ASVS level 2, with the findings and their resolution recorded in the repository.

```req
id: SWR-WEB-019
title: Web security review
type: constraint
status: approved
priority: must
phase: launch
parents: SYS-151
verification: inspection
rationale: The checkout handles identities and payments.
```

## Change log

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-12-07 | First version, approved by the PO's merge. |
| 1.1 | 2026-12-08 | Change request for D-107: SWR-WEB-020 adds the open-source notices. |
| 1.2 | 2026-12-10 | Change request for D-114: SWR-WEB-021 lets a learner redeem a free access code. |
| 1.3 | 2026-12-14 | Change request for D-127: SWR-WEB-022 offers Klarna from the launch, and SWR-WEB-023 asks for the billing address only for Klarna. |
| 1.4 | 2026-12-20 | Change request for D-145: the pilot takes no payments, so the web checkout comes with the launch. SWR-WEB-001, SWR-WEB-002, SWR-WEB-004 and SWR-WEB-006 move from the pilot to the launch, and SWR-WEB-003, the notice of test mode, is deprecated. The introduction counts every requirement. |
| 1.5 | 2026-12-25 | WP-080, change request for D-203: the web checkout of SWR-WEB-001 shows 1, 3 and 12 months in place of 3, 6 and 12, and a bundle only for a country with more than one package. |
| 1.6 | 2026-12-25 | Change request for D-203: SWR-WEB-007 signs the buyer in with a code by email, SWR-WEB-010 is deprecated, and the gift code of SWR-WEB-011 moves to the launch, because a guardian buys one (WP-080). |
