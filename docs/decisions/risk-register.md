---
id: RISK-REG
title: Risk Register
type: register
status: living document
version: 0.6
date: 2026-12-13
owner: Claude (senior systems engineer)
approver: Product Owner
---

# Risk Register

This register lists the risks to the pilot and the launch, how they are handled, and who owns them. Risk IDs `RISK-nnn` are never reused or renumbered (process handbook, section 2). Claude keeps the register current, and the PO approves changes by merging them. The test plan lists the risks of testing itself in its section 9.

Likelihood and impact are **High**, **Medium** or **Low**. Status values: **Open** while the handling is in progress, **Watched** when the handling is in place and the risk remains, **Accepted** when the PO or Claude accepts the risk with a reason, and **Closed** when the risk can no longer occur.

## 1. Risks

| ID | Risk | Likelihood | Impact | Handling | Owner | Status |
|---|---|---|---|---|---|---|
| RISK-001 | The pilot's question bank is not written yet. The pilot needs at least 300 car B questions, with at least 60 in each test area (D-109, SYS-170), and WP-019 wrote the first 20 drafts in Swedish. Every question goes through the content flow, with a check by a second agent and translations into English, Arabic and Somali (D-037). The pilot cannot start without the bank, so this is the largest risk to its date. | High | High | Claude splits the bank into work packages by test area. Each writes, checks and translates its questions through the content flow, with the review sample of SWR-CMS-031, and the board shows their progress. The PO decided that the questions are entered once the logic is done (D-119), and WP-049 starts the content work again. | Claude | Open |
| RISK-002 | The car B exam may differ from the real test. Trafikverket's page on the knowledge test for B (updated 25 November 2026) confirms 70 questions, of which 65 count, a pass mark of 52 and 50 minutes, and names five areas: Fordonskännedom och manövrering, Miljö, Trafiksäkerhet, Trafikregler and Personliga förutsättningar. It does not say how many questions come from each area, so the exam simulation can only come close to the real test there (A-004). | High | Medium | The PO decided 14 questions from each area (D-108), and WP-019 defined the package with that split. The first car B release records the check against the authority's page with its date and address (SWR-CMS-007, WP-003). The PO accepts that the real test may draw a different number from each area. | PO | Accepted |
| RISK-003 | No system tests can run yet. The test plan runs them on the Android emulator with Maestro (section 3), and the Mac has no emulator, system image or Java. Requirements whose test cases are system tests can only become `implemented`, not `verified`. This affects the practice and the exam simulation now (WP-007, WP-008). | High | Medium | The PO decided that the system tests run on the emulator in a nightly CI job, within the free GitHub Actions minutes, and not on the Mac (D-111). WP-038 (#102) sets up Maestro in that job, with the flows of the practice and of the exam simulation. Until then, automated tests run the same procedures through the app's router and local store, so a fault in the logic shows in every pull request. | Claude | Open |
| RISK-004 | Arabic and Somali texts may contain errors. The team has no native speaker of either (D-004), and learners who rely on their own language would learn wrong rules or misread a question. | Medium | High | Content goes through the verification of D-037. Interface texts are short and few, and a native speaker reads them before the pilot. Pilot testers can report an error in any question (EP-008). | PO | Open |
| RISK-006 | The AI coach costs more than the cap or fails the quality gate. The live model is capped at SEK 500 per month (D-042, D-105). | Low | Medium | The gateway stops at the cap, with a warning at 80 % and a budget alert in AWS. No live call happens before the quality gate passes (ADR-005). If Haiku fails the gate, Claude proposes Sonnet with a new estimate, and the PO decides. | Claude | Watched |
| RISK-007 | Accounts that only the PO can open hold up work: the Scaleway organisation and a domain for sign-in emails (D-104), the AWS account for Bedrock (D-105), an Azure Speech resource, a Mollie test account, the Expo account and organisation for EAS, and the reference Android device. | Medium | Medium | Each work package names the accounts it needs in its dependencies, and Claude asks for them before the work package starts. | PO | Open |
| RISK-008 | Copied questions would break copyright. A competitor's questions are protected, also as a compilation (49 § URL). | Low | High | Hard rule in `CLAUDE.md`: no competitor content, and raw research material only in the ignored `.research/` folder. Questions are written from statutes, regulations and official syllabi, and each cites its provisions (SWR-CMS-004). | Claude | Watched |
| RISK-009 | Packages that do not run in the app have security advisories, ten of moderate severity in December 2026. Jest and the Expo CLI depend on versions of glob and minimatch with five advisories about patterns that use too much time and ignore patterns that are bypassed. drizzle-kit, which writes the API's migrations, brings esbuild 0.18 with one advisory about esbuild's development server. react-native-svg depends on css-what, which has three advisories about crafted CSS selectors. `@anthropic-ai/sdk`, whose types the coach's gateway core uses, brings `@stablelib/ed25519` through `standardwebhooks`, with one advisory about signatures that a verifier accepts in more than one form. | Low | Low | Accepted: none of this code runs in the app or on input from outside. Jest, the Expo CLI and drizzle-kit run only in development and CI on the repository's own files, and drizzle-kit does not start esbuild's development server. Only the CSS support of react-native-svg (`react-native-svg/css`) uses css-what, and the app does not import it, so css-what is not in the app bundle. Since WP-020, `@anthropic-ai/bedrock-sdk` brings `@anthropic-ai/sdk` into the API's container, but the API calls Claude only through Bedrock and never verifies a webhook, so the code with the advisory never runs. `packages/coach` still uses the SDK only for its types. `pnpm check:audit` fails CI on any high or critical advisory, and Dependabot proposes the fixed versions when the packages take them up. | Claude | Accepted |
| RISK-010 | Knowledge is lost between sessions and computers. The team is the PO and Claude (D-004), and Claude's local memory may be missing or out of date on another computer. | Medium | Medium | The repository, the issues and the board are the source of truth. Work is pushed after every commit, and draft pull requests keep a Progress section (D-106). | Claude | Watched |

## 2. Closed risks

| ID | Risk | Likelihood | Impact | Handling | Owner | Status |
|---|---|---|---|---|---|---|
| RISK-005 | Expo Go limits the iPhone testers (D-103). Expo Go supports only recent SDKs, loads projects only for members of the Expo organisation, and resets some native settings, such as the right-to-left setting. | Medium | Low | Closed by D-110: the pilot runs only on Android, so no tester uses Expo Go. Development and the demo still run in Expo Go, so the Expo SDK is still upgraded as soon as Expo Go supports a new one (process handbook, section 12). | Claude | Closed |

## Change log

| Version | Date | Change |
|---|---|---|
| 0.1 | 2026-12-09 | First version with RISK-001 to RISK-010. |
| 0.2 | 2026-12-10 | RISK-009 also covers the esbuild advisory that drizzle-kit brings with WP-010, and the three css-what advisories that appeared in react-native-svg's dependencies. |
| 0.3 | 2026-12-10 | The PO's decisions of 10 December. RISK-001 now names the size of the bank (D-109), and Claude owns it. The PO accepts RISK-002 with the split of 14 questions per test area (D-108). RISK-003 follows the decision to run the system tests in a nightly CI job (D-111). RISK-005 is closed, because iPhone waits for the launch (D-110). |
| 0.4 | 2026-12-11 | RISK-003 names WP-038, which sets up the system tests, and the automated tests that run their procedures until then. RISK-009 also covers the advisory in `@stablelib/ed25519`, which `@anthropic-ai/sdk` brings into the coach's gateway core. |
| 0.5 | 2026-12-13 | RISK-001: the questions are entered once the logic is done (D-119), and WP-049 starts the content work again. |
| 0.6 | 2026-12-13 | RISK-009: the check that WP-020 promised. The Bedrock adapter brings `@anthropic-ai/sdk` and its `@stablelib/ed25519` into the API's container, and the API never verifies a webhook, so the risk stays accepted. |
