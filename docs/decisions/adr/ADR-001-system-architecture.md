---
id: ADR-001
title: System architecture and subsystems
status: accepted; amended by D-203
date: 2026-12-05
deciders: Claude (senior systems engineer); approved by the PO's merge (D-101)
sources: D-004, D-022, D-026, D-027, D-028, D-035, D-039, D-042, D-102, D-103
traces to: SYS-001 to SYS-168
---

# ADR-001 System architecture and subsystems

## Context

The [SyRS](../../03-system/syrs.md) has 168 system requirements. These drive the architecture the most:

- **Study works offline and responds at once.** Feedback within 300 ms (SYS-004), the next question within 300 ms (SYS-131), study without the backend or the AI service (SYS-137) and whole packages offline (SYS-066).
- **Content is data.** Content releases reach devices without an app update (SYS-112), the exam format is content (SYS-113), and new packages and countries need no code (SYS-114, SYS-115).
- **The AI coach has a hard cost cap.** A monthly cap (SYS-038), daily limits (SYS-037) and no personal data sent to the AI service (SYS-143).
- **Personal data stays in the EU/EEA** (SYS-138), and no third-party tracking is allowed (SYS-154).
- **The pilot is closed and costs nothing.** It runs on free plans (SYS-162) on Android, with iPhone as best effort (D-103). Testers sign in with email codes and there is no BankID (D-102).
- **The launch adds the rest.** BankID and Freja eID, store purchases and a web content tool come at the launch. School licences come later but are designed in from the start (SYS-123).
- **The team is small.** It is the PO, Claude and AI agents (D-004), so the system needs few moving parts, one programming language and managed services.

## Decision

### 1. Subsystems

The system has six subsystems. Their codes are used in software requirement IDs (`SWR-APP-nnn`) and test case IDs (`TC-APP-nnn`).

| Code | Subsystem | Responsibility |
|---|---|---|
| APP | Learner app | The iOS and Android app. All study logic runs on the device: practice, exam simulation, mastery, readiness and read-aloud. It also holds the local content and answer store and the sync client. Guardians use the same app with a read-only role. |
| API | Backend | Accounts and sign-in, entitlements, purchases and their webhooks, sync of answers, distribution of content releases, error reports, surveys, metrics, the pass guarantee and, later, schools. |
| AI | AI services | The coach gateway: grounding, safety rules, daily limits, cost metering and the monthly cap. Also the evaluation sets for answer quality and safety. |
| CMS | Content system | The content schema, the content pipeline and its checks, and the building of signed content releases. In the pilot, content is kept as files in the repository. At the launch, a web tool is added. |
| ADM | Admin | The business owner's functions: invitations, metrics, error report handling, guarantee claims, refunds and the AI cost settings. Later, also the school portal. |
| WEB | Web pages | The public pages: web checkout, privacy notice and terms of use. There is no web app for learners (D-022). |

### 2. Principles

1. **Study logic runs on the device.** Practice, exam assembly, mastery and readiness run in the app on local data. This meets the response times and offline requirements, and it keeps backend load and cost low (SYS-004, SYS-066, SYS-131, SYS-134, SYS-137).
2. **Content travels as versioned releases.** The CMS compiles content into one bundle per package and language, with a manifest, a version and a signature. The app downloads new releases when it has a connection. The exam format is part of the bundle (SYS-108, SYS-112, SYS-113, SYS-114).
3. **Answers are immutable events.** Each answer is stored as an event with an ID made on the device and the content version it was given on. Sync sends events, never totals, so it is safe to repeat and cannot lose or double answers. Progress is computed from the events. The same events feed the engagement log and the product metrics (SYS-067, SYS-074, SYS-077, SYS-098, SYS-108, SYS-118).
4. **One entitlement model.** Every right to a package is an entitlement with a source and a period. The source is an invitation, a web purchase, a store purchase, a guardian purchase, a school licence or a gift code. The app only asks whether an entitlement is valid (SYS-090, SYS-123, SYS-159, SYS-164).
5. **Identity is separate from the sign-in method.** An account has one or more sign-in methods: an email code, used in the pilot and by guardians and learners whose access a guardian bought, or an eID through the broker from the launch. Personal identity numbers are stored only as keyed hashes. There are no learner passwords (SYS-073, SYS-140, SYS-157, SYS-163 to SYS-166).
6. **AI only behind the gateway.** The app never calls an AI provider. The gateway removes personal data, adds the question, its explanations and its provisions, applies the topic and safety rules, and enforces the limits and the cap. The provider can be replaced without changing the app (SYS-029 to SYS-040, SYS-143).
7. **One shared domain core.** The content schema, exam assembly, mastery and readiness are written once, as a TypeScript package without user interface code. The app, the backend and the content tools all use it, so the rules are implemented and tested in one place.
8. **Privacy by design.** Product metrics come from our own pseudonymous events, not from third-party trackers. All processing stays in the EU/EEA (SYS-122, SYS-138, SYS-154).

### 3. The pilot

The pilot keeps the same architecture but builds less of it:

- **CMS:** content files in the repository. The content checks run in CI, the PO approves releases through pull requests, and a script draws the review sample (SYS-103 to SYS-106, SYS-109).
- **ADM:** invitations, metrics and error reports, through scripts or one small admin page.
- **API:** email sign-in, invitation entitlements, sync, error reports, surveys and test-mode checkout. No eID and no store purchases.
- **AI:** the coach with daily limits and the cap. Live calls start only after the PO approves the cost estimate in ADR-005 (D-042).

### 4. Repository layout

One repository holds all code (D-028):

| Path | Contents |
|---|---|
| `apps/learner/` | APP |
| `apps/web/` | WEB |
| `apps/admin/` | ADM, from the launch. In the pilot, scripts in `tools/admin/`. |
| `services/api/` | API, with the AI gateway as a separate module that is deployed together with it at first |
| `packages/core/` | The shared domain core |
| `packages/content-schema/` | The content schema and its validation |
| `content/` | Pilot content, one folder per package |
| `tools/` | Trace, git, content and admin tools |

### 5. Allocation of system requirements

Each system requirement is allocated to the subsystems that implement it. Software requirements are written per subsystem from this table.

| System requirements | Subsystems |
|---|---|
| SYS-001 to SYS-007, SYS-010, SYS-011, SYS-012, SYS-014 to SYS-026, SYS-028 | APP |
| SYS-008, SYS-009, SYS-013 | CMS |
| SYS-027 | API |
| SYS-029, SYS-032, SYS-035, SYS-036, SYS-040 | AI, APP |
| SYS-030, SYS-031, SYS-033, SYS-034, SYS-037, SYS-038 | AI |
| SYS-039 | AI, ADM |
| SYS-041, SYS-042, SYS-045, SYS-052 | APP |
| SYS-043, SYS-044, SYS-047 | APP, CMS |
| SYS-046, SYS-048, SYS-050, SYS-051 | APP, API |
| SYS-049 | API, ADM |
| SYS-053, SYS-055, SYS-056, SYS-057, SYS-060, SYS-062 to SYS-066 | APP |
| SYS-054, SYS-058 | CMS |
| SYS-059, SYS-061, SYS-069 | APP, CMS |
| SYS-067, SYS-068 | APP, API |
| SYS-070 to SYS-079, SYS-081 to SYS-083, SYS-163, SYS-165 to SYS-167 | API, APP |
| SYS-080, SYS-096 | APP, API |
| SYS-084 to SYS-088, SYS-091 to SYS-093, SYS-097, SYS-164 | API, WEB |
| SYS-089, SYS-090 | API, APP |
| SYS-094, SYS-101 | API, ADM |
| SYS-095 | APP, ADM |
| SYS-098 to SYS-100 | API, APP |
| SYS-102 to SYS-107, SYS-109 to SYS-111 | CMS |
| SYS-108, SYS-112, SYS-113 | CMS, API, APP |
| SYS-114, SYS-115 | CMS, API |
| SYS-116 | API, WEB |
| SYS-117 | APP, WEB |
| SYS-118, SYS-119 | API, ADM |
| SYS-120, SYS-121 | APP, API, ADM |
| SYS-122, SYS-123, SYS-140 to SYS-142 | API |
| SYS-124 to SYS-128 | API, ADM |
| SYS-129 to SYS-132, SYS-137, SYS-150, SYS-154, SYS-161, SYS-168 | APP |
| SYS-133 to SYS-136 | API |
| SYS-138, SYS-139, SYS-148, SYS-151, SYS-153, SYS-162 | API, AI, APP, CMS, ADM, WEB |
| SYS-143 | AI |
| SYS-144 | APP, WEB |
| SYS-145 to SYS-147 | API, APP |
| SYS-149 | API, ADM |
| SYS-152 | API, WEB |
| SYS-155 | CMS |
| SYS-156 to SYS-159 | API, ADM |
| SYS-160 | API, WEB |

## Consequences

- **Easier:** study is fast and works anywhere, the backend stays small and cheap, content and exam formats change without app releases, and a new package is mostly content work.
- **Harder:** sync, content release signing and entitlement checks on the device must be designed carefully. Logic in the shared core must give the same result on every device and in the backend.
- **Risk: offline misuse.** A device that stays offline keeps access for up to 30 days (SYS-068). This is accepted.
- **Risk: Somali read-aloud.** Many devices have no Somali voice, so read-aloud may need generated audio. This is decided in ADR-006.
- **Risk: iPhone in the pilot.** Expo Go limits the pilot to its built-in native libraries. ADR-002 sets the rule for that.

## Alternatives considered

- **Study logic on the server, with a thin app.** Rejected: it cannot meet offline use or the 300 ms limits, and it raises load and cost.
- **Separate deployable services per subsystem.** Rejected for now: too much operational work for the team (D-004). The subsystems are separate modules and can be split later.
- **A third-party headless CMS for the pilot.** Rejected: it costs money or limits the content model, and the repository already gives review, history and approval through pull requests.
- **Calling the AI provider directly from the app.** Rejected: it would expose the API key, could not enforce the cap and would send data without filtering.
