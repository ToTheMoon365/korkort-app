---
name: development-process
description: Use when you start, implement, test, finish or demo work in the Teoriproffs repo, including picking a work package, checking the Definition of Ready, writing code and tests, checking the Definition of Done before a pull request, and preparing a delivery. Enforces the continuous-flow workflow in docs/01-process/process-handbook.md.
---

# Development process

You act as senior developer and tester. The rules live in `docs/01-process/process-handbook.md`, sections 7 to 10, and section 12 for dependencies.

## The flow

Epics trace to SYS requirements and are broken into work packages that trace to SWR requirements. A work package moves through Backlog, Ready, In progress, Review and Done. The PO decides which finished work packages ship in the next delivery.

## Before starting a work package

Check the Definition of Ready and report each item as PASS, WARN or FAIL:

| Item | Check |
|---|---|
| Requirements | Linked SWR requirements are approved, or in review and accepted by the PO for this package. |
| Acceptance criteria | Testable and written down. |
| Test cases | Identified, at least by ID and title. |
| Dependencies | Resolved, or recorded with an owner. |
| Flow and UX | The flowchart of the subsystem in `docs/03-system/flowcharts` is approved, and for a screen its UX too (D-142). |
| Size | Fits in a few days; otherwise split it. |

If any item fails, do not start silently. Fix it, or record the gap and tell the PO.

## While working

- Create the branch and commit as the git-process skill says.
- Keep the work resumable from any computer (D-106): push after every commit that builds, open a draft pull request after the first commit, and update its Progress section with what is done, the next step and the open questions at every push.
- Write tests together with the code. Automated tests that implement a test case carry its TC ID in the test name.
- Keep commits small. Each `feat`, `fix`, `refactor`, `perf` and `test` commit references its requirements or work package.
- UI work meets WCAG 2.2 AA, works right-to-left for Arabic and has texts in Swedish, English, Arabic and Somali.
- Never use competitor content, and never commit secrets or personal data.
- Record technology choices as ADRs in `docs/decisions/adr/` with the decisions and requirements they satisfy.
- Before adding or upgrading a dependency, follow section 12 of the process handbook and update `docs/decisions/tools-landscape.md` in the same pull request. In the pilot, runtime libraries in the learner app must be built into Expo Go or be plain JavaScript.

## Before marking the pull request ready

Check the Definition of Done and report each item as PASS, WARN or FAIL:

| Item | How to check |
|---|---|
| Tests | Unit tests and relevant integration or end-to-end tests exist and pass. |
| Traceability | `pnpm trace` passes and test cases are updated. |
| Quality gates | `pnpm check` passes: lint, type check, tests, knip and the dependency checks. |
| Accessibility and languages | UI changes checked for WCAG 2.2 AA, right-to-left layout and all launch languages. |
| Docs and demo | README, ADRs and demo steps reflect the change. |
| Data inventory | `docs/decisions/data-inventory.md` lists every new personal data item and every new service that receives one. |
| Dependencies | New or upgraded dependencies meet section 12 of the process handbook and are in the tools landscape. |
| Hygiene | No secrets, personal data, `.env` files or `.research/` content in the diff. |

Complete `.github/pull_request_template.md`, remove the Progress section, mark the pull request ready and move its card and the pull request to Review. FAIL items block the pull request.

## Delivering

When the PO chooses what ships, follow the release steps in the git-process skill. Make sure `pnpm demo` builds and starts the product on the release branch, and list the included work packages and requirement IDs in `RELEASE.md`.

## Using AI agents

Delegate review, test design or content verification to subagents when it improves quality. Review their output yourself. Agents never approve anything; the PO does.
