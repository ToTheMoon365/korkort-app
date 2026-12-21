# Home

Where the learner starts to study: what Home shows with the whole package, the free tier or nothing to study, the exam that was in progress, the locks, the notices over Home and the questions at the start.

| | |
|---|---|
| Screens | S01 Home, S22 Survey, S23 Reason after a break, C25 Update notice, and S39 Teorikunskap (named Boken until D-163), S40 A lesson and S41 The check of a moment |
| Design | Home is a test version, a plain version for testing the functions, until its design is built. Boken, its lessons and checks are built with their design (D-157) |
| Requirements | SWR-APP-001, SWR-APP-017, SWR-APP-018, SWR-APP-095, SWR-APP-096, SWR-APP-100, SWR-APP-120, SWR-APP-121, SWR-APP-127, SWR-APP-144, SWR-APP-147 to SWR-APP-149, SWR-APP-152, and for Boken SWR-APP-047, SWR-APP-159, SWR-APP-161 to SWR-APP-164, SWR-APP-177 to SWR-APP-179, SWR-APP-183, SWR-APP-184 |
| Decisions | D-002, D-040, D-116, D-125, D-134, ADR-010, and for Boken D-152, D-154, D-156 to D-158 |

## The flowchart

[![The flowchart of Home](flowchart.drawio.svg)](flowchart.drawio.svg)

## Home as a hub, approved and not built yet

The PO decided that Home is a hub (D-148). Home has a door to each part of the app and scrolls to the last door (D-157), and each part has a page of its own with its sub-pages, S32 to S38. The PO approved the design on 2026-12-20, and it is saved here before its code, so the app does not have it yet (D-153). WP-060 (#190) builds Home, and WP-074 and WP-125 to WP-128 build the pages of the parts. On 2026-12-21 the PO approved a new design of Home, a seventh door to Övning (S43, WP-137) and the name Teorikunskap for the book, whose pages keep their design (D-162, D-163). The book got a door of its own on Home after the approval (D-154), and the PO approved it with its pages on 2026-12-21 in WP-132 (#285).

[![Home as a hub, with a door to each part](hub.drawio.svg)](hub.drawio.svg)

## The next step, approved and not built yet

How Home plans the learner's way to the test moment by moment, how it chooses the moment to practise now, and the texts round it. The PO approved the design on 2026-12-20, and its boxes marked "Approved" are not built yet (D-153). WP-060 (#190) builds it, with the moments of WP-124. The drawings of the screens are in [docs/06-ux/mockups/04-home](../../../06-ux/mockups/04-home/README.md).

[![How Home chooses the next step](next-step.drawio.svg)](next-step.drawio.svg)

## Boken

Boken, Kortklar's own digital book (D-152, D-154): the five test areas as chapters, a lesson for each moment, and the check that sets the moment's state. Without an account, the first three moments of the plan are open (D-156). The PO approved the flow and the design on 2026-12-21, and the first part of WP-132 (#285) built them. Home opens Boken with a button until Home gets its door. Read-aloud, the scenes, the way from an explanation, Din plan and the practice after a check are approved and not built yet, and their boxes say so (D-153). The meaning of a state, which a tap on its symbol opens (C34, D-159), and the easier reading of a lesson, whose check opens at its end (D-160), are built. WP-129 (#282) writes the lessons and the checks, and a moment without its lesson shows "Snart". The drawings of the screens are in [docs/06-ux/mockups/04-home](../../../06-ux/mockups/04-home/README.md).

[![Boken, its lessons and checks](book.drawio.svg)](book.drawio.svg)

## Where it leads

- [Boken](#boken), in this folder, and [05 Practice](../05-practice/README.md), [06 Exam](../06-exam/README.md), [07 Road signs](../07-road-signs/README.md), [08 Progress](../08-progress/README.md) and [11 Settings](../11-settings/README.md), from its entries.
- [06 Exam](../06-exam/README.md), when an exam was in progress as the app started.
- [02 Sign-in](../02-sign-in/README.md) and [10 Access and purchase](../10-access-and-purchase/README.md), from a locked entry or a locked moment of Boken.

What the part does not have yet is in the list [Not in the app yet](../README.md#not-in-the-app-yet).
