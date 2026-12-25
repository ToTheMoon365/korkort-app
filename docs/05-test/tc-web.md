---
id: TCS-001.WEB
title: Test Cases - Web Pages (WEB)
type: specification
part of: TCS-001
status: approved
version: 1.5
date: 2026-12-25
owner: Claude (senior systems engineer)
approver: Product Owner
---

# Test Cases: Web Pages (WEB)

Test cases for the public web pages. System tests run with Playwright against the test backend and Mollie's test mode. Some web requirements are verified together with the API in [tc-api.md](tc-api.md).

This file has 7 test cases: 6 system, 1 review.

## 1. Web checkout

### TC-WEB-001 Package choice

Open the web checkout with one package, and with two. Expected: the packages and the access periods of 1, 3 and 12 months appear with the prices from the API, and the country bundle only with two packages.

```test
id: TC-WEB-001
title: Package choice
verifies: SWR-WEB-001, SYS-084
level: system
status: approved
```

### TC-WEB-002 Hosted payment and result

Pay once with Swish and once with a card in Mollie's test mode, and cancel a third payment. Expected: the buyer is sent to Mollie's hosted checkout with Swish and card, and the result page shows success or failure from the order status in the API.

```test
id: TC-WEB-002
title: Hosted payment and result
verifies: SWR-WEB-004, SYS-088, SYS-152, SWR-WEB-006
level: system
status: approved
```

### TC-WEB-003 No card fields

Search the code of the web pages for input fields for card details. Expected: none is found.

```test
id: TC-WEB-003
title: No card fields
verifies: SWR-WEB-005, SYS-152
level: review
status: approved
```

### TC-WEB-004 Sign-in, information and consent before payment

In production mode, open the checkout without signing in, sign in with the code sent by email, and try to continue without the consent. Expected: the sign-in is required, the price with VAT, the access period, the guarantee conditions and the withdrawal information are shown, and payment cannot start without the consent.

```test
id: TC-WEB-004
title: Sign-in, information and consent before payment
verifies: SWR-WEB-007, SYS-088, SYS-073, SWR-WEB-008, SYS-091, SWR-WEB-009, SYS-092
level: system
status: approved
```

### TC-WEB-008 Redeeming a free access code

Sign in on the web pages and redeem a free access code for car B. Then open the app with the same account. Expected: the web pages confirm the package and the end date, and the app gives access to car B after its next sync.

```test
id: TC-WEB-008
title: Redeeming a free access code
verifies: SWR-WEB-021, SYS-173
level: system
status: approved
```

### TC-WEB-009 Klarna in the checkout

In Mollie's test mode, open the checkout and choose a package. Pay once with Klarna and once with Swish. Expected: the checkout offers Swish, card and Klarna. It asks for the billing address only after the buyer has chosen Klarna, and the payment by Klarna completes in test mode.

```test
id: TC-WEB-009
title: Klarna in the checkout
verifies: SWR-WEB-022, SWR-WEB-023, SYS-175
level: system
status: approved
```

## 2. Information pages

### TC-WEB-005 Privacy notice, terms and languages

Open the privacy notice and the terms of use in all four languages. Expected: each page shows its version and date, and the Arabic pages are laid out from right to left.

```test
id: TC-WEB-005
title: Privacy notice, terms and languages
verifies: SWR-WEB-014, SYS-144, SWR-WEB-015, SYS-053
level: system
status: approved
```

### TC-WEB-007 Open-source notices on the web pages

Build the web pages, follow the link to the open-source notices from every page, and compare the list with the third-party scripts and fonts in the build output. Expected: every page links to the list, every package and font appears with its name, version and licence text, and the list names nothing that the pages do not send.

```test
id: TC-WEB-007
title: Open-source notices on the web pages
verifies: SWR-WEB-020, SYS-169
level: system
status: approved
```

## 3. Privacy and security

### TC-WEB-006 No third-party resources

Load every page with Playwright and record all network requests. Expected: every request goes to our own host.

```test
id: TC-WEB-006
title: No third-party resources
verifies: SWR-WEB-016, SYS-138, SYS-141
level: system
status: approved
```

## Change log

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-12-07 | First version, approved by the PO's merge. |
| 1.1 | 2026-12-08 | Change request for D-107: TC-WEB-007 verifies the open-source notices. |
| 1.2 | 2026-12-10 | Change request for D-114: TC-WEB-008 redeems a free access code. |
| 1.3 | 2026-12-14 | Change request for D-127: TC-WEB-009 pays with Klarna and checks that only Klarna asks for the billing address. |
| 1.4 | 2026-12-25 | WP-080, change request for D-203: TC-WEB-001 checks the access periods of 1, 3 and 12 months, and that a bundle needs two packages. |
| 1.5 | 2026-12-25 | Change request for D-203: TC-WEB-004 signs the buyer in with a code by email (WP-080). |
