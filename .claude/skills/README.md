# Skills for AI agents

The skills in this folder guide Claude Code in this repository. Each folder with a `SKILL.md` is one skill.

## The project's own skills

| Skill | Applies |
|---|---|
| [requirements-process](requirements-process/SKILL.md) | The requirements process, sections 2 to 6 of the process handbook |
| [development-process](development-process/SKILL.md) | The development process, sections 7 to 10 and 12 |
| [git-process](git-process/SKILL.md) | The git process, section 8 |

## Design skills from other projects

The PO gave these design skills for the visual design of the apps (EP-021, D-128). They are copies of their sources at a fixed commit, read through and licence-checked before they were added. Only the repository's skills guide the agents (process handbook, section 12), so a skill from elsewhere comes in only as such a copy, never through a dependency.

| Skill | Source | Commit | Licence |
|---|---|---|---|
| [mobile-taste](mobile-taste/SKILL.md) | [draftbit/mobile-taste-skill](https://github.com/draftbit/mobile-taste-skill), `skills/mobile-taste` | `eb58d9896d446b574ba4b0fb83e3587e8708a9e1` (2026-07-02) | MIT, Draftbit, Inc. |
| [mobile-design-system](mobile-design-system/SKILL.md) | the same, `skills/mobile-design-system` | the same | MIT, Draftbit, Inc. |
| [mobile-nav-plan](mobile-nav-plan/SKILL.md) | the same, `skills/mobile-nav-plan` | the same | MIT, Draftbit, Inc. |
| [mobile-design-review](mobile-design-review/SKILL.md) | the same, `skills/mobile-design-review` | the same | MIT, Draftbit, Inc. |
| [mobile-redesign-screen](mobile-redesign-screen/SKILL.md) | the same, `skills/mobile-redesign-screen` | the same | MIT, Draftbit, Inc. |
| [mobile-redesign-app](mobile-redesign-app/SKILL.md) | the same, `skills/mobile-redesign-app` | the same | MIT, Draftbit, Inc. |
| `_shared/` | the same, `skills/_shared`: the references and blocks that the six skills above read | the same | MIT, Draftbit, Inc. |
| [expo-design-system](expo-design-system/SKILL.md) | [expo/skills](https://github.com/expo/skills), `plugins/expo/skills/expo-design-system` | `6ec5639dbb9c75b2e5ee89ff7f0b2c1c0bae9f1f` (2026-12-11) | MIT, 650 Industries, Inc. (Expo) |
| [expo-animation](expo-animation/SKILL.md) | the same, `plugins/expo/skills/expo-animation` | the same | MIT, Emil Kowalski |

Each folder holds the licence of its source. The files are unchanged, except that the `agents/openai.yaml` files of the Expo skills are left out, because they configure another agent.

These skills of expo/skills are left out, because they would lead the agents away from the project's decisions:

- `expo-native-ui` and `expo-ui` run the latest `@expo/agent-cli` from the npm registry and build in EAS, while the project builds and updates from the EU (ADR-010) and pins its tools (process handbook, section 12). `expo-ui` also defaults to `@expo/ui`, which the app does not use.
- The `eas-*` skills use Expo's cloud services, for the same reason.
- The other Expo skills cover project set-up, upgrades and modules, which the process handbook and the ADRs already decide.

The design skills look for a committed design document, which `mobile-taste` calls `MOBILE-DESIGN.md`. Here it is the [design language](../../docs/06-ux/design-language.md). Where a skill and the repository differ, the repository's documents apply: the process handbook, the decisions, the ADRs, the UX specification and the design language.

To update a skill, copy the new version from its source in a pull request, read the changes through, and change the commit in this table.
