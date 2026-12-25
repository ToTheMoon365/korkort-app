---
id: ADR-003
title: Backend technology and hosting
status: accepted; amended by ADR-010 and D-203
date: 2026-12-06
deciders: Claude (senior systems engineer); approved by the PO's merge (D-101)
sources: D-004, D-025, D-027, D-039, D-042, D-104, ADR-001
traces to: SYS-067, SYS-074, SYS-077, SYS-132 to SYS-139, SYS-148, SYS-149, SYS-151, SYS-153, SYS-157, SYS-162
---

# ADR-003 Backend technology and hosting

## Context

- **What the backend does.** ADR-001 gives the API subsystem accounts and sign-in, entitlements, purchases, sync of answer events, distribution of content releases, error reports, surveys and metrics. The AI gateway is a module deployed with it.
- **Personal data stays in the EU/EEA.** Every service that processes personal data needs a data processing agreement that keeps the processing there (SYS-138, SYS-139). Many learners are 15 to 17 years old.
- **The pilot already has real requirements.** Answers are never lost or duplicated (SYS-067). A new device is restored, and other devices show changes, within 60 seconds (SYS-074, SYS-077). Sessions are 99.5% crash-free (SYS-132). Testers sign in with email codes (SYS-157). Staff access needs two-factor authentication and logging (SYS-149), and personal data is encrypted (SYS-148).
- **The launch adds load.** Requests complete within 500 ms at p95 (SYS-133) for 50,000 monthly users with 500 requests per second at peak (SYS-134). Ten times that must be possible by adding resources (SYS-135), with 99.5% availability (SYS-136).
- **The team is small** (D-004), so managed services are better than servers we run ourselves.
- **Costs.** The pilot uses free plans (SYS-162). The PO has approved a managed database from the pilot onwards (D-104).
- **Vendor facts, December 2026:**
  - Scaleway is a French cloud provider with regions in Paris, Amsterdam and Warsaw. Its Serverless Containers include 200,000 vCPU-seconds and 400,000 GB-seconds per account and month for free, and traffic in and out is free. Its smallest managed PostgreSQL node costs €0.0156 per hour. Transactional Email includes 300 emails per month. Private container images cost €0.027 per GB and month.
  - Aiven's free PostgreSQL lets the user choose a geographic area such as Europe, but not the region. Free services are powered off when inactive.
  - Supabase pauses free projects after one week of inactivity.
  - The large US clouds and the US-based database services offer EU regions, but they are US companies.

## Decision

### 1. Backend technology

The backend is one TypeScript service. This confirms section 6 of the [tools landscape](../tools-landscape.md).

| Part | Choice |
|---|---|
| Runtime | Node.js 26, the current LTS line |
| HTTP framework | Hono. Requests are validated with Zod, and an OpenAPI 3.1 document is generated from the same schemas. |
| Data access | Drizzle ORM and its migrations, on PostgreSQL |
| Background jobs | pg-boss, in the same PostgreSQL database |
| Sign-in | Better Auth: email one-time codes in the pilot (SYS-157) and OpenID Connect to the eID broker at the launch (ADR-004). It stays on trial until it passes a security review against ASVS level 2 (SYS-151). |
| Logs | pino, as JSON. Identity numbers, payment data, sign-in codes and coach texts are redacted (SYS-153). |

The API and the AI gateway module ship as one container image. The service keeps no state between requests, so the platform can add instances under load (SYS-135).

### 2. Hosting on Scaleway, region Paris

All personal data is processed on Scaleway in the Paris region (`fr-par`).

| Need | Scaleway service | Pilot | Launch |
|---|---|---|---|
| API and web pages | Serverless Containers | Scales to zero, within the free allowance. The same container serves the static web pages. | At least two instances at all times, and autoscaling for SYS-134 |
| Database | Managed Database for PostgreSQL | The smallest node, with automatic backups (D-104) | A larger node with a standby node for high availability |
| Email | Transactional Email | Sign-in codes and invitations, within the 300 free emails a month | Paid volume |
| Container images | Container Registry, private | A few cents a month (D-104) | Same |
| Files | Object Storage | Not used. Content ships with the app through EAS Update (ADR-001, section 3). | Signed content releases (SYS-112) |
| Logs and metrics | Cockpit | Platform logs and metrics | Same, with alerts |
| Secrets | Secret environment variables of the container | Never in the repository | Same |

### 3. Access and security

- The PO owns the Scaleway organisation and its payment method.
- Every person has an own account with enforced two-factor authentication, and their actions are logged (SYS-149).
- Deployments from GitHub Actions use an API key that is limited to the project and stored as a GitHub Actions secret.
- All traffic uses TLS 1.2 or later. Encryption at rest is switched on when the database is created (SYS-148).
- Nobody reads the database directly in normal work. Support tasks use admin functions or scripts that log each access.

### 4. Crash and error reports in the pilot

The app reports JavaScript errors, and sessions that end without a clean close, to the API as pseudonymous events. Crash-free sessions (SYS-132) are computed from these events. Stack traces are made readable with the source maps of each build. No extra processor receives personal data (SYS-139).

Before the launch, a dedicated tool is reconsidered: Sentry in its EU data region if its agreement meets SYS-139, or GlitchTip running on Scaleway.

### 5. Costs and limits

- In the pilot, the database costs about €12 to €13 a month before VAT, plus a few cents for container images (D-104). Everything else stays within free allowances.
- A billing alert at €15 a month warns the PO and Claude.
- Any change that adds cost needs the PO's approval first (D-039). An example is keeping one API instance always running to avoid cold starts.
- Email needs a sending domain with SPF, DKIM and DMARC records. The PO provides the domain before the pilot starts.

### 6. Portability

The service is an ordinary container image, and the database is plain PostgreSQL without vendor extensions. Files use the S3 API, and email sits behind a small interface. Moving to another EU provider needs configuration and a data migration, not code changes.

## Consequences

- **Easier:** One EU provider and one data processing agreement cover all personal data.
- **Easier:** The pilot runs the same setup as the launch, so it also tests migrations, backups and deployments.
- **Easier:** Hosting can move without code changes.
- **Harder: cold starts in the pilot.** After an idle period, the first request waits while a container starts. Study works offline and sync runs in the background (SYS-137), so this mainly delays requesting a sign-in code. SYS-133 applies from the launch, when instances always run.
- **Harder: own crash reporting.** It is extra work, and native crash details are limited until a dedicated tool is added.
- **Risk: a smaller provider.** Scaleway has fewer services and regions than the largest clouds. The portability in decision 6 limits the risk.
- **PO actions:** create the Scaleway organisation with a payment method and the billing alert. Provide a domain for email; buying one needs approval (D-039).

## Alternatives considered

- **AWS, Google Cloud or Azure in an EU region.** Mature and present in the Nordics, but US companies, so SYS-139 would rely on transfer clauses. Parts of their free offers are time-limited.
- **Supabase in an EU region.** A free plan with database, sign-in and storage. Rejected: free projects pause after a week without use, it is a US company, and its sign-in and API would tie the system to the vendor.
- **Aiven's free PostgreSQL.** Free, from a Finnish provider. Rejected: the region cannot be chosen, and "Europe" can mean London, outside the EU/EEA. Free services are also powered off when inactive, which breaks SYS-074 and SYS-077. The PO chose a managed database from the start instead (D-104).
- **A virtual server at Hetzner with our own PostgreSQL.** EU-based and cheap. Rejected: backups, patching and failover would become our work (D-004).
- **NestJS instead of Hono.** A familiar structure. Rejected because it is heavier. Hono is smaller, built on web standards and runs on more platforms.
- **Sentry in the pilot.** The market leader for crash reports. Rejected for the pilot: it is a US company, so its fit with SYS-139 needs a closer review, and own reporting covers the pilot.

## Sources

- [Scaleway: Serverless Containers FAQ, free tier](https://www.scaleway.com/en/docs/serverless-containers/faq/)
- [Scaleway: Managed Databases pricing](https://www.scaleway.com/en/pricing/managed-databases-pricing/)
- [Scaleway: Storage pricing](https://www.scaleway.com/en/pricing/storage/)
- [Scaleway: Container Registry FAQ](https://www.scaleway.com/en/docs/container-registry/faq/)
- [Scaleway: pricing overview, including Transactional Email](https://www.scaleway.com/en/pricing/)
- [Aiven: free PostgreSQL](https://aiven.io/docs/products/postgresql/concepts/pg-free-tier)
- [Aiven: developer tier and free tier regions](https://aiven.io/blog/new-developer-tier-for-aiven-for-postgres)
- [Supabase: pricing](https://supabase.com/pricing)
