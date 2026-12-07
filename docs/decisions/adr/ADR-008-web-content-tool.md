---
id: ADR-008
title: Web content tool
status: accepted
date: 2026-12-07
deciders: Claude (senior systems engineer); approved by the PO's merge (D-101)
sources: D-004, D-010, D-013, D-037, ADR-001, ADR-002, ADR-003
traces to: SYS-054, SYS-058, SYS-102 to SYS-115, SYS-138, SYS-139, SYS-149, SYS-162
---

# ADR-008 Web content tool

## Context

- **A web tool from the launch.** Content editors and approvers get their functions through a web browser (SYS-111, D-013). In the pilot, content is kept as files in the repository and reviewed through pull requests (ADR-001, section 3).
- **The content workflow.** AI agents write questions from public sources, a second AI agent verifies each question against its source, and a person approves (D-037). Every item has a complete content model (SYS-102), passes the states draft, verified, approved and published (SYS-103), and gets a verification record (SYS-104, SYS-058). A release reaches learners only after an approver has approved it (SYS-105) and reviewed a random sample (SYS-106). Every published version is kept (SYS-108), automated checks stop incomplete releases (SYS-109), and an editor can withdraw a question (SYS-110).
- **Content as signed releases.** The content system builds signed releases that reach devices without an app update (SYS-112), including the exam format (SYS-113). Packages are defined by data (SYS-114, SYS-115).
- **Four languages** for every item (SYS-054).
- **Staff access** needs an individual account with two-factor authentication, and every access is logged (SYS-149).
- **Our stack.** TypeScript, PostgreSQL and Drizzle on Scaleway (ADR-003). The content schema in `packages/content-schema` is the contract for files, bundles and the API (tools landscape, section 5).
- **Vendor facts, December 2026:**
  - Payload is an open-source content system under the MIT licence, written in TypeScript and built on Next.js. Its PostgreSQL adapter is built on Drizzle. Drafts, versions, localisation and field-level access control are part of the free core. Figma acquired Payload in June 2025. Its latest version, from November 2026, is still under the MIT licence.
  - Strapi's community edition is under the MIT licence.
  - Directus uses a source-available licence, which is not on our licence allow-list (process handbook, section 12).

## Decision

### 1. Payload as the web content tool

From the launch, content is managed in Payload CMS 3.

| Part | Choice |
|---|---|
| Application | `apps/cms/`, a Next.js application with Payload, in the same repository |
| Hosting | Scaleway Serverless Containers in Paris, next to the API (ADR-003) |
| Database | Its own database on the managed PostgreSQL instance, through Payload's PostgreSQL adapter |
| Media | Images in Object Storage, converted with sharp in the release build |
| Languages | Payload's field localisation with Swedish, English, Arabic and Somali |

### 2. The content model in Payload

- **Collections:** packages, test areas, knowledge points, questions, provisions, road signs, theory sections, media, exam formats, verification records and content releases.
- **The schema stays the contract.** The collections follow `packages/content-schema`. The release build validates every item against that schema, so the app never depends on how Payload stores data.
- **States.** Each item has a state field: draft, verified, approved, published or withdrawn (SYS-103, SYS-110). Access rules decide who may set each state. Editors cannot approve, and AI agents can only write drafts and verification records.
- **Verification records.** Each record names the item, the language version, the provision, the result, the verifying person or AI agent, and the time (SYS-104, SYS-058). Records are never edited, only added.
- **Versions.** Payload keeps every saved version. Each release also records the exact version of every item it contains, and the app stores the content version with each answer (SYS-108).

### 3. Releases

1. An approver creates a release candidate. The tool lists the new, changed and withdrawn items and draws the review sample: 10% of the new or changed items, at least 20, or all if fewer (SYS-106). The random seed is stored with the release.
2. The release build validates the candidate: an explanation for every option, a source reference and all four languages (SYS-109).
3. The approver reviews the sample and approves the release (SYS-105).
4. The build creates one bundle per package and language with a manifest and a version, signs it with Ed25519 and uploads it to Object Storage. The signing key is a secret of the build job and never enters the repository. The app fetches the release the next time it is online (SYS-112).

### 4. AI agents and people

- **AI agents** write drafts and verification records through Payload's REST API, each with its own API key and role. Their changes are versioned and logged like a person's.
- **People** sign in through the same staff sign-in as the admin, with two-factor authentication (SYS-149). Payload uses it through a custom authentication strategy, so there are no separate CMS passwords. Every sign-in and every change is logged.

### 5. From the pilot to the launch

- In the pilot, nothing changes. The files in `content/` are the source, and pull requests are the review and approval (ADR-001, section 3).
- Before the launch, a one-time import moves the files into Payload. From then on, Payload is the source of content, and the repository keeps the schema, the release build and the tests.
- **Exit check.** Payload stays in Trial until a release built from the imported content contains exactly the same items as the last release built from the files, and the PO has approved one release in the tool.

### 6. Costs

Payload is free. The tool scales to zero when it is not used, and it uses the database that already exists. Any extra cost at the launch follows ADR-003, section 5.

## Consequences

- **Easier:** Editors get a mature web interface with localisation, versions, drafts and access rules, without us building forms.
- **Easier:** The content schema, the release build and the app do not change when content moves from files to the tool.
- **Harder:** Next.js enters the repository, but only in `apps/cms/`.
- **Harder:** The workflow states, the review sample and the release screens are our own code inside Payload.
- **Risk: ownership.** Payload is owned by Figma. If it stops being developed or changes licence, the MIT-licensed version keeps working, and the schema as contract limits the work of a move.
- **Risk: two sources during the switch.** The import runs once, and no file edits are accepted after it.

## Alternatives considered

- **Our own content screens in the admin app.** Full control, but we would build editing forms for four languages, media handling and versions ourselves. Rejected as too much work for a small team (D-004).
- **Strapi.** Also MIT and mature, but it brings its own data layer next to Drizzle and offers us nothing that Payload lacks.
- **Directus.** Its source-available licence is outside the allow-list and would need a PO decision.
- **A Git-based editor, such as Keystatic, on top of the files.** It keeps the repository as the source, but editors would need GitHub accounts, and the states, records and samples fit poorly into files and branches.
- **A hosted content service, such as Sanity or Contentful.** Monthly fees, lock-in to the vendor, and staff data outside our EU host.

## Sources

- [Payload: documentation](https://payloadcms.com/docs)
- [Payload: PostgreSQL adapter](https://payloadcms.com/docs/database/postgres)
- [Figma: Welcoming Payload to the Figma team](https://www.figma.com/blog/payload-joins-figma/)
- [Payload on GitHub, MIT licence](https://github.com/payloadcms/payload)
- [Directus: licence](https://directus.io/bsl)
