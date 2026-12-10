---
id: RISK-REG
title: Risk Register
type: register
status: living document
version: 0.2
date: 2026-12-10
owner: Claude (senior systems engineer)
approver: Product Owner
---

# Risk Register

This register lists the risks to the pilot and the launch, how they are handled, and who owns them. Risk IDs `RISK-nnn` are never reused or renumbered (process handbook, section 2). Claude keeps the register current, and the PO approves changes by merging them. The test plan lists the risks of testing itself in its section 9.

Likelihood and impact are **High**, **Medium** or **Low**. Status values: **Open** while the handling is in progress, **Watched** when the handling is in place and the risk remains, **Accepted** when the PO or Claude accepts the risk with a reason, and **Closed** when the risk can no longer occur.

## 1. Risks

| ID | Risk | Likelihood | Impact | Handling | Owner | Status |
|---|---|---|---|---|---|---|
| RISK-001 | The pilot has no car B question bank. No requirement sets how many questions it needs, and no work package writes and verifies them through the content flow (D-037). The pilot cannot start without content, so this is the largest risk to its date. | High | High | The PO decides the size of the bank. Claude then proposes the work packages that write and verify the content, with the review sample of SWR-CMS-031. | PO | Open |
| RISK-002 | The car B package has no definition yet. SWR-CMS-006 to SWR-CMS-008 set the exam format, but no work package covers them. Trafikverket's page on the knowledge test for B (updated 25 November 2026) confirms 70 questions, of which 65 count, a pass mark of 52 and 50 minutes, and names five areas: Fordonskännedom och manövrering, Miljö, Trafiksäkerhet, Trafikregler and Personliga förutsättningar. It does not say how many questions come from each area, so the exam simulation can only come close to the real test there (A-004). | High | Medium | Claude proposes a split of the 70 questions over the five areas, and the PO decides. The package records the check against the authority's page with its date and address (SWR-CMS-007). | PO | Open |
| RISK-003 | No system tests can run yet. The test plan runs them on the Android emulator with Maestro (section 3). The Mac has no emulator, system image or Java, and no work package sets up the system tests. Requirements whose test cases are system tests can only become `implemented`, not `verified`. This affects WP-006 to WP-009 now. | High | Medium | A work package sets up Maestro on the emulator, locally and as a nightly CI job within the free GitHub Actions minutes. Installing the emulator on the Mac takes about 8 GB of disk and needs the PO's go. | Claude | Open |
| RISK-004 | Arabic and Somali texts may contain errors. The team has no native speaker of either (D-004), and learners who rely on their own language would learn wrong rules or misread a question. | Medium | High | Content goes through the verification of D-037. Interface texts are short and few, and a native speaker reads them before the pilot. Pilot testers can report an error in any question (EP-008). | PO | Open |
| RISK-005 | Expo Go limits the iPhone testers (D-103). Expo Go supports only recent SDKs, loads projects only for members of the Expo organisation, and resets some native settings, such as the right-to-left setting. | Medium | Low | iPhone is best effort in the pilot. The app sets the reading direction itself (WP-009). The Expo SDK is upgraded as soon as Expo Go supports a new one (process handbook, section 12). | Claude | Watched |
| RISK-006 | The AI coach costs more than the cap or fails the quality gate. The live model is capped at SEK 500 per month (D-042, D-105). | Low | Medium | The gateway stops at the cap, with a warning at 80 % and a budget alert in AWS. No live call happens before the quality gate passes (ADR-005). If Haiku fails the gate, Claude proposes Sonnet with a new estimate, and the PO decides. | Claude | Watched |
| RISK-007 | Accounts that only the PO can open hold up work: the Scaleway organisation and a domain for sign-in emails (D-104), the AWS account for Bedrock (D-105), an Azure Speech resource, a Mollie test account, the Expo account and organisation for EAS, and the reference Android device. | Medium | Medium | Each work package names the accounts it needs in its dependencies, and Claude asks for them before the work package starts. | PO | Open |
| RISK-008 | Copied questions would break copyright. A competitor's questions are protected, also as a compilation (49 § URL). | Low | High | Hard rule in `CLAUDE.md`: no competitor content, and raw research material only in the ignored `.research/` folder. Questions are written from statutes, regulations and official syllabi, and each cites its provisions (SWR-CMS-004). | Claude | Watched |
| RISK-009 | Packages that do not run in the app have security advisories, nine of moderate severity in December 2026. Jest and the Expo CLI depend on versions of glob and minimatch with five advisories about patterns that use too much time and ignore patterns that are bypassed. drizzle-kit, which writes the API's migrations, brings esbuild 0.18 with one advisory about esbuild's development server. react-native-svg depends on css-what, which has three advisories about crafted CSS selectors. | Low | Low | Accepted: none of this code runs in the app or on input from outside. Jest, the Expo CLI and drizzle-kit run only in development and CI on the repository's own files, and drizzle-kit does not start esbuild's development server. Only the CSS support of react-native-svg (`react-native-svg/css`) uses css-what, and the app does not import it, so css-what is not in the app bundle. `pnpm check:audit` fails CI on any high or critical advisory, and Dependabot proposes the fixed versions when the packages take them up. | Claude | Accepted |
| RISK-010 | Knowledge is lost between sessions and computers. The team is the PO and Claude (D-004), and Claude's local memory may be missing or out of date on another computer. | Medium | Medium | The repository, the issues and the board are the source of truth. Work is pushed after every commit, and draft pull requests keep a Progress section (D-106). | Claude | Watched |

## 2. Closed risks

None yet.

## Change log

| Version | Date | Change |
|---|---|---|
| 0.1 | 2026-12-09 | First version with RISK-001 to RISK-010. |
| 0.2 | 2026-12-10 | RISK-009 also covers the esbuild advisory that drizzle-kit brings with WP-010, and the three css-what advisories that appeared in react-native-svg's dependencies. |
