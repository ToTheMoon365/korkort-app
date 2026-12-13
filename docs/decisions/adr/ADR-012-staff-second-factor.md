---
id: ADR-012
title: The second factor and the access log of staff accounts
status: accepted
date: 2026-12-13
deciders: Claude (senior systems engineer); approved by the PO's merge (D-101)
sources: ADR-001, ADR-003, ADR-008
traces to: SYS-149, SWR-API-088, SWR-API-089
---

# ADR-012 The second factor and the access log of staff accounts

## Context

- **Staff need a second factor.** SYS-149 asks for an individual account with two-factor authentication for staff access to personal data, and a log of every access. SWR-API-088 asks for it for every admin function and every content tool function, and SWR-API-089 for a log with the staff account, the time, the action and the affected account, kept for 12 months.
- **Staff sign in like learners.** In the pilot, the business owner signs in to the admin scripts in `tools/admin` with a code by email, through Better Auth's email-OTP plugin (ADR-001, ADR-003). The table `staff` marks the staff accounts. There are no passwords.
- **Better Auth's two-factor plugin does not fit.** Better Auth 1.7 asks for its second factor only after a sign-in with a password, by email address, username or phone number. A sign-in with a code by email gets no second factor from it.
- **The content tool will use the same sign-in.** ADR-008 lets staff sign in to the content tool through the staff sign-in of the admin, so that it has no passwords of its own.
- **The pilot has one staff member.** The PO is the business owner and the operator, who can reach the database.

## Decision

1. **Codes from an authenticator app.** The second factor is a time-based one-time code (TOTP, RFC 6238) from an authenticator app on the staff member's phone: HMAC-SHA1, 6 digits and steps of 30 seconds, as the common authenticator apps make them. `services/api/src/totp.ts` makes and checks the codes with `node:crypto`, and its tests use the test vectors of RFC 6238.
2. **The operator sets up the app.** `pnpm --filter @kortklar/api staff:add <email>` makes the account a staff account and gives it a new secret of 160 bits. It prints the secret once in base32 and as an `otpauth://` address, which a QR code can show. With `--new-authenticator`, the account gets a new secret, for a lost phone or a locked account, and the confirmations of the old secret end.
3. **The secrets are sealed.** The database keeps each secret sealed with AES-256-GCM. The key comes from the service's secret, `AUTH_SECRET`, through HKDF-SHA256, so that a copy of the database alone does not give the codes. `staff:add` refuses to replace a secret that the given `AUTH_SECRET` cannot open, so a mistyped secret cannot break a working app. A new `AUTH_SECRET` needs a new secret for each staff account.
4. **A code confirms a session for 12 hours.** After the sign-in with the code by email, `POST /api/admin/two-factor` with the code from the app confirms the device session. Every other admin route answers 403 with `"twoFactor": "required"` until then, and again 12 hours after the confirmation. The admin scripts then ask for a new code and repeat the call.
5. **A code works once.** The API keeps the step of the last code used for each staff account and accepts no code of that step or an earlier one, as RFC 6238, section 5.2, and NIST SP 800-63B-4, section 3.1.4, ask. It accepts the codes of the step before and the step after the current one, for clocks that differ by up to 30 seconds.
6. **Wrong codes have limits.**
   - After 5 wrong codes in a row, the session ends. A new session needs a new code by email, and an address gets at most 5 of those an hour (SWR-API-011).
   - After 20 wrong codes in a row in any of its sessions, the account is locked: no code confirms a session until the operator gives the account a new secret. NIST SP 800-63B-4, section 3.2.2, allows at most 100.
   - A right code resets both counts. Sessions that a code confirmed before keep working.
7. **Every admin request is logged.** Each request of a staff account to an admin route is logged in the table `staff_access_log`: the staff account, the time, the method and path, the status of the answer and the account that the request concerns, if any. This includes the codes tried and the calls refused for want of a code. The log holds no IP address, no request body and no answer. Its IDs have no foreign keys, so an entry stays when an account is erased, and names no account after that.
8. **The log is kept for 12 months.** A daily job, `pnpm --filter @kortklar/api staff:retention`, deletes the entries that are more than 12 months old (PD-018).
9. **The content tool follows.** When the content tool is built, its staff sign-in uses the same confirmation (ADR-008). SWR-API-088 stays implemented, not verified, until then.

## Consequences

- No new dependency.
- An attacker needs both the staff member's mailbox and phone. NIST SP 800-63B-4, section 3.1.3.1, does not accept email as an authenticator, so by NIST's terms the sign-in has one authenticator, the app, and a check of the mailbox. That is enough for the pilot, whose only staff member is the PO. The admin web app at the launch should add passkeys, which resist phishing, and this ADR is reviewed then.
- A stolen token of a confirmed session works until the confirmation ends, after at most 12 hours, or until the session is signed out.
- The business owner types a code from the app at sign-in and at most every 12 hours.
- A lost phone or a locked account needs the operator, who in the pilot is the PO.
- The log grows by one row for each admin request, which is little at the pilot's use.

## Alternatives considered

- **Better Auth's two-factor plugin.** Rejected: it gives no second factor to a sign-in with a code by email.
- **A TOTP library, such as otplib.** Rejected: RFC 6238 needs about 60 lines with `node:crypto`, and the test vectors of the RFC check them.
- **A staff password and an authenticator app.** Rejected for the pilot: a password must be stored, reset and protected, for one staff member who already proves control of the mailbox. It is an option for the admin web app.
- **Passkeys (WebAuthn).** They resist phishing, but a terminal script cannot use them without a browser. They fit the admin web app at the launch.
- **Codes by SMS.** Rejected: a paid provider, and SIM swaps can steal them.
- **A second code by email.** Rejected: the same channel as the first.

## Sources

- [RFC 6238: TOTP, Time-Based One-Time Password Algorithm](https://www.rfc-editor.org/rfc/rfc6238), with the test vectors in appendix B
- [RFC 4226: HOTP, An HMAC-Based One-Time Password Algorithm](https://www.rfc-editor.org/rfc/rfc4226)
- [RFC 4648: The Base16, Base32, and Base64 Data Encodings](https://www.rfc-editor.org/rfc/rfc4648)
- [NIST SP 800-63B-4: Authenticators](https://pages.nist.gov/800-63-4/sp800-63b/authenticators/), sections 3.1.3.1, 3.1.4 and 3.2.2
- [Better Auth: Two-Factor Authentication](https://www.better-auth.com/docs/plugins/2fa)
