# Architecture Decision Records

An ADR records one architecture decision: the context, the decision, its consequences and the alternatives that were rejected. Claude makes technical decisions as senior engineer (D-026, D-027, D-028), and the PO approves each ADR by merging its pull request (D-101).

An accepted ADR is not edited. A changed decision gets a new ADR that supersedes the old one, and the old ADR's status is set to `superseded by ADR-nnn`.

Library and tool choices within the ADRs are listed in the [tools landscape](../tools-landscape.md), which is updated with every dependency change.

## Index

| ID | Title | Status |
|---|---|---|
| [ADR-001](ADR-001-system-architecture.md) | System architecture and subsystems | accepted; amended by D-203, without an eID or a purchase by a guardian |
| [ADR-002](ADR-002-learner-app-technology.md) | Technology for the learner app and shared code | accepted; decisions 5 and 6 amended by ADR-010; decision 6 withdrawn by D-110 |
| [ADR-003](ADR-003-backend-and-hosting.md) | Backend technology and hosting | accepted; amended by ADR-010, and by D-203 without an eID |
| [ADR-004](ADR-004-eid-broker.md) | eID broker for BankID, Freja eID and the Nordic eIDs | superseded by D-203: the account is enough |
| [ADR-005](ADR-005-ai-provider.md) | AI provider and model for the coach | accepted |
| [ADR-006](ADR-006-read-aloud-voices.md) | Read-aloud voices | accepted |
| [ADR-007](ADR-007-payment-provider.md) | Payment provider for the web checkout | accepted; amended by D-127, and by D-203 with access periods of 1, 3 and 12 months and a sign-in by email |
| [ADR-008](ADR-008-web-content-tool.md) | Web content tool | accepted |
| [ADR-009](ADR-009-in-app-purchases-and-notifications.md) | In-app purchases and notifications | accepted; amended by D-203 with access periods of 1, 3 and 12 months and a sign-in by email |
| [ADR-010](ADR-010-updates-from-the-eu.md) | Over-the-air updates and the pilot APK from the EU | accepted; the PO decided section 3 with D-110 |
| [ADR-011](ADR-011-images-in-the-pilot.md) | Images in the pilot app | accepted |
| [ADR-012](ADR-012-design-tokens-and-typeface.md) | Design tokens and typeface of the learner app | accepted |
| [ADR-013](ADR-013-scene-engine-of-the-simulator.md) | Scene engine of the simulator | proposed, until it has been measured on a phone |

A decision that changes the architecture gets a new ADR (process handbook, section 12).

## Template

```markdown
---
id: ADR-nnn
title: <decision as a short noun phrase>
status: proposed | accepted | superseded by ADR-nnn
date: YYYY-MM-DD
deciders: Claude (senior systems engineer); approved by the PO's merge (D-101)
sources: <D-nnn, ...>
traces to: <SYS-nnn, ...>
---

# ADR-nnn <title>

## Context
What forces the decision: requirements, constraints and facts.

## Decision
What we do, stated so that it can be checked.

## Consequences
What becomes easier, what becomes harder, and the risks.

## Alternatives considered
Each rejected option and why.

## Sources
Public sources for any external facts.
```
