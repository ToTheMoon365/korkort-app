# @kortklar/api

The backend (ADR-003). WP-010 adds sign-in for the pilot's invited testers: one-time codes by email, the invitation that lets a tester create an account, the tester's entitlement to car B, and device sessions.

The API runs on Node.js 26 with Hono, Better Auth and Drizzle on PostgreSQL. The tests call the API's routes in the test process against PGlite, PostgreSQL built for WebAssembly, so they need no database server.

## Sign-in

The app signs in through Better Auth's routes under `/api/auth`:

| Route | Does |
|---|---|
| `POST /api/auth/email-otp/send-verification-otp` with `{ "email", "type": "sign-in" }` | Sends a sign-in code to the address |
| `POST /api/auth/sign-in/email-otp` with `{ "email", "otp" }` | Signs in, and returns the session token |
| `GET /api/auth/get-session` with `Authorization: Bearer <token>` | Returns the session and the user, or `null` |

The rules:

- A code has 6 digits, is valid for 10 minutes and works once (SWR-API-009). The database keeps it hashed.
- After 5 wrong attempts, the code no longer works, not even the right one (SWR-API-010).
- An address gets at most 5 codes an hour (SWR-API-011). The sixth request gets status 429 before Better Auth makes a new code, so the code sent last still works. A lock per address in PostgreSQL keeps requests that arrive together from passing the limit.
- A code goes only to an address that has an account or a valid invitation. The answer is the same for every address.
- A session ends 90 days after its last request (SWR-API-014), because every request moves its end. The API keeps no IP address or user agent of a session.

## Invitations and entitlements

In the pilot, only an address with an unused invitation sent less than 30 days ago can get an account (SWR-API-012). Better Auth creates the account at the first sign-in, and a hook refuses it without such an invitation.

At every sign-in, the API uses the valid invitations of the address. For each one it gives the account an entitlement to car B (`se-b`) with the source `invitation`, until the invitation's end date (SWR-API-013). Because this runs at every sign-in, a sign-in that failed between the new account and its entitlement completes at the next one, and a new invitation to an existing account extends the access.

The admin scripts that create and list invitations follow in the second part of WP-010.

## Database

`src/db/schema.ts` defines the tables. After a change to it, `pnpm --filter @kortklar/api db:generate` writes a new migration to `drizzle/`. A released migration never changes. The tests run every migration on a new database.

## Email

The API sends email through the `Mailer` interface, and the tests keep the emails in memory. The service will send through Scaleway's Transactional Email, which needs our own sending domain (D-104). Until then, SWR-API-009 stays approved: the code is made and handed to the mailer, but no email leaves the API.

The sign-in email is in Swedish and then in English.
