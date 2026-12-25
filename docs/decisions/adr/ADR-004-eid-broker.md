---
id: ADR-004
title: eID broker for BankID, Freja eID and the Nordic eIDs
status: superseded by D-203
date: 2026-12-07
deciders: Claude (senior systems engineer); approved by the PO's merge (D-101)
sources: D-004, D-006, D-019, D-021, D-038, D-039, D-041, D-043, D-102, ADR-001, ADR-003
traces to: SYS-070 to SYS-073, SYS-079, SYS-082, SYS-138 to SYS-140, SYS-149 to SYS-151, SYS-153, SYS-163 to SYS-165, SYS-167
---

# ADR-004 eID broker for BankID, Freja eID and the Nordic eIDs

## Context

- **What the eID does.** From the launch, a learner verifies their identity with Swedish BankID before using a paid package (SYS-070). Adults may use Freja eID instead (SYS-163). The verified identity enforces one account per person (SYS-072) and the minimum age of 15 (SYS-079), and the learner signs in with it instead of a password (SYS-073). A guardian with BankID can buy for a learner aged 15 to 17 (SYS-164), and a learner who later gets their own eID moves to it without losing anything (SYS-167). Norway, Denmark and Finland follow later (SYS-071, D-006).
- **Through a broker.** D-019 binds paid access to BankID through an eID broker that also covers the other Nordic eIDs.
- **Identity numbers are protected.** The personal identity number is stored only as a keyed hash (SYS-140) and never written to logs (SYS-153).
- **No eID in the pilot.** Testers sign in with email codes (D-102, SYS-157). The eID comes with the launch, which also needs a company (D-038).
- **Sign-in lives in the backend.** Better Auth handles sign-in and connects to the broker with OpenID Connect at the launch (ADR-003).
- **Vendor facts, December 2026:**
  - Idura, formerly named Criipto, is a Danish eID broker (Idura ApS, Copenhagen). It offers Swedish BankID, Freja eID, Norwegian BankID, Danish MitID, the Finnish Trust Network and other eIDs through OpenID Connect.
  - Idura's plans cost €67 a month for 1,000 logins, €220 for 5,000 and €400 for 10,000, before VAT. Swedish BankID adds €0.013 per authentication, and the personal identity number is included. Freja eID is priced case by case. Testing is free for as long as needed.
  - With Swedish BankID, Idura's ID token contains the personal identity number, the name and a persistent pseudonym. Idura supports the same-device flow and the QR code flow for another device, and a test environment with BankID test users.
  - Going live with Swedish BankID needs a certificate that Idura orders as a reseller for Swedbank. The buyer needs an EU VAT number, and it takes 8 to 15 working days.
  - Idura's hosting providers are Microsoft Azure in Ireland and the Netherlands and AWS in Germany. Idura deletes authentication data within minutes after the authentication. Its privacy notice names Idura as the controller of that data.
  - Signicat and Scrive also offer the Nordic eIDs through OpenID Connect, but do not publish their prices.

## Decision

### 1. Broker and protocol

The system uses Idura Verify as its eID broker from the launch.

| Part | Choice |
|---|---|
| Broker | Idura Verify, with separate applications for test and production |
| Protocol | OpenID Connect with the authorization code flow and PKCE |
| Client | The API, through Better Auth's generic OAuth plugin with OIDC discovery. The app never receives Idura's tokens. |
| eIDs at the launch | Swedish BankID for everyone, and Freja eID for adults (SYS-163) |
| eIDs later | Norwegian BankID, Danish MitID and the Finnish Trust Network, offered for packages of those countries (SYS-071) |
| Flows | The same-device flow opens the BankID app on the phone. The QR code flow serves another device, for example a guardian who buys on a computer. |

### 2. Sign-in from the app

1. The app opens the API's sign-in address in an in-app browser session (`expo-web-browser`), with the chosen eID.
2. The API sends the browser to Idura, which runs the BankID or Freja eID flow.
3. Idura returns to the API. The API validates the ID token: signature, issuer, audience, nonce and expiry.
4. The API finds or creates the account and returns to the app through an app link with a one-time code. The app exchanges the code for its session token and keeps it in secure storage (SYS-150).

### 3. What the system keeps from the eID

| Claim | Use | Kept as |
|---|---|---|
| Personal identity number | One account per person (SYS-072), and the date of birth for the age rules (SYS-079, SYS-163, SYS-164) | An HMAC-SHA-256 hash with a secret key that is kept outside the database, and the date of birth. Never in readable form (SYS-140) or in logs (SYS-153). |
| Name | Not needed | Not stored |
| Idura's pseudonym | Not used, because it differs between eIDs | Not stored |

The hash is computed from the normalised identity number. The same person therefore keeps one account whichever Swedish eID they use, and also after a change of broker. The date of birth is read from the identity number, including coordination numbers, where 60 is added to the day.

### 4. Rules per eID

- **BankID.** Learners aged 15 or older can create an account. Younger persons are refused (SYS-079).
- **Freja eID.** Only for persons aged 18 or older (SYS-163). Younger learners are offered BankID or a guardian purchase.
- **Guardian purchase.** The guardian signs in with BankID, states the learner's date of birth and confirms the guardianship. The learner then signs in with an email code (SYS-164, SYS-165).
- **Moving to the learner's own eID.** When such a learner verifies with their own eID, the eID's hash is linked to the existing account, and the account follows the rules for eID-verified accounts (SYS-167).
- **Guardians and supervisors who only follow progress** sign in with BankID or an email code (SYS-082).

### 5. Environments and go-live

- Development and tests use Idura's free test environment, with test users from BankID's test portal and Freja eID's test environment. Automated tests in CI replace Idura with a local OIDC test server and never call Idura.
- Production needs, in this order: the company with an EU VAT number (D-038), the PO's approval of the plan cost (D-039), the BankID certificate ordered through Idura, and the agreement and price for Freja eID.

### 6. Cost estimate for the launch

- **Logins.** A learner signs in once on each new device, because sessions last until 90 days without use (SYS-150). With the target of 3,000 paying learners in the first year (D-041), plus guardians and new phones, the system is expected to stay below 1,000 logins a month in the first year.
- **Cost.** The Small plan at €67 a month, plus €0.013 per BankID authentication, gives at most about €80 a month before VAT. At SEK 11 per euro, that is about SEK 880 a month. Freja eID adds a price that is set before the launch.
- **Larger plans.** When the logins pass 1,000 a month for two months in a row, Claude proposes the next plan, and the PO approves it.

### 7. Security

- The client secret of each environment is a secret environment variable of the container (ADR-003).
- The PO's Idura account and every staff account in Idura's dashboard use two-factor authentication (SYS-149).
- The whole sign-in flow is part of the security review against ASVS level 2 before the launch (SYS-151).

### 8. Portability

Idura is reached through standard OpenID Connect. Another broker, such as Signicat or Scrive, needs a new client configuration and a mapping of its claims, not changes to the app. Because the hash is computed from the identity number itself, existing accounts survive the change.

## Consequences

- **Easier:** One integration covers BankID, Freja eID and the Nordic eIDs, and the app only deals with our own session.
- **Easier:** Prices are published, testing is free, and no identity numbers are stored in readable form.
- **Harder:** BankID in production depends on the company and on a certificate with a lead time of up to three weeks. This is planned before the launch date.
- **Risk: an independent controller.** Idura states that it is the controller of the authentication data, so it offers no data processing agreement for logins. SYS-139 asks for such an agreement from every service that processes personal data for the system. A separate pull request clarifies SYS-139 for services that act as independent controllers. Idura is established in the EU, hosts in the EU and keeps authentication data only for minutes.
- **Risk: Freja eID's price is not published.** It is requested before the launch. If it is unreasonable, Claude brings the options to the PO, because SYS-163 requires Freja eID.
- **PO actions before the launch:** create the Idura account, approve the plan cost, and provide the company details for the BankID certificate.

## Alternatives considered

- **Direct integration with BankID and Freja eID.** Lower fees per login, but it needs an agreement with a bank, our own implementation of BankID's relying party API with client certificates and QR codes, a separate Freja eID integration and, later, each Nordic eID on its own. Rejected for a small team (D-004) and because D-019 chose a broker.
- **Signicat.** A large Nordic broker with all the eIDs we need. Not chosen because it publishes no prices for these eIDs. It is the first alternative if Idura's terms change.
- **Scrive eID Hub.** A Swedish broker, certified for OpenID Connect, with the same eIDs. Not chosen for the same reason as Signicat.
- **A broker that covers only Sweden.** Cheaper to start, but Norway, Denmark and Finland would need another integration (SYS-071).

## Sources

- [Idura: pricing for Verify](https://idura.eu/pricing/verify)
- [Idura: Swedish BankID](https://idura.eu/electronic-identities/swedish-bankid)
- [Idura documentation: Swedish BankID](https://docs.idura.app/verify/e-ids/swedish-bankid/)
- [Idura: Trust Center, including hosting providers](https://trustcenter.idura.eu/)
- [Idura: privacy notice](https://idura.eu/legal/privacy)
- [Signicat: eID Hub](https://www.signicat.com/products/identity-proofing/eid-hub)
- [Scrive: eID Hub](https://scrive.com/products/eid-hub)
