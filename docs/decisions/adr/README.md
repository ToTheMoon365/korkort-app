# Architecture Decision Records

An ADR records one architecture decision: the context, the decision, its consequences and the alternatives that were rejected. Claude makes technical decisions as senior engineer (D-026, D-027, D-028), and the PO approves each ADR by merging its pull request (D-101).

An accepted ADR is not edited. A changed decision gets a new ADR that supersedes the old one, and the old ADR's status is set to `superseded by ADR-nnn`.

## Index

| ID | Title | Status |
|---|---|---|
| [ADR-001](ADR-001-system-architecture.md) | System architecture and subsystems | accepted |
| [ADR-002](ADR-002-learner-app-technology.md) | Technology for the learner app and shared code | accepted |

Planned, in this order:

| ID | Title | Why it needs its own ADR |
|---|---|---|
| ADR-003 | Backend technology and hosting | EU region and free tiers for the pilot (SYS-138, SYS-162) need current vendor facts. |
| ADR-004 | eID broker | BankID, Freja eID and the Nordic eIDs at the launch (SYS-070, SYS-071, SYS-163). |
| ADR-005 | AI provider for the coach | EU processing (SYS-138), quality (SYS-031) and the cost estimate the PO approves before live calls (D-042). |
| ADR-006 | Read-aloud voices | Somali voices are missing on many devices (SYS-059). |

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
