# Home

Where the learner starts to study: what Home shows with the whole package, the free tier or nothing to study, the locks, the popup of an exam that the learner left, the popup of the free version, the notices over Home and the questions at the start.

| | |
|---|---|
| Screens | S01 Home, S22 Survey, S23 Reason after a break, C25 Update notice, C51 Popup of an exam, C53 Popup of the free version, and S39 Teorikunskap (named Boken until D-163), S40 A lesson and S41 The check of a moment |
| Design | Home is built with its design (D-163, D-164), and so are Teorikunskap, its lessons and checks (D-157) |
| Requirements | SWR-APP-001, SWR-APP-017, SWR-APP-018, SWR-APP-095, SWR-APP-096, SWR-APP-100, SWR-APP-120, SWR-APP-121, SWR-APP-127, SWR-APP-144, SWR-APP-147 to SWR-APP-149, SWR-APP-152, SWR-APP-158, SWR-APP-170, SWR-APP-174, SWR-APP-175, SWR-APP-181, SWR-APP-182, SWR-APP-211, SWR-APP-258 to SWR-APP-260, SWR-APP-262, SWR-APP-265, SWR-APP-266, SWR-APP-268, SWR-APP-319, and for Teorikunskap SWR-APP-047, SWR-APP-159, SWR-APP-161 to SWR-APP-164, SWR-APP-177 to SWR-APP-179, SWR-APP-183, SWR-APP-184 |
| Decisions | D-002, D-040, D-116, D-125, D-134, D-148, D-161 to D-164, D-171, D-172, D-188, D-191 to D-193, ADR-010, for Teorikunskap D-152, D-154, D-156 to D-158, and for the plan follower and the design of S32, approved and not built yet, D-165 to D-167 |

## The flowchart

[![The flowchart of Home](flowchart.drawio.svg)](flowchart.drawio.svg)

## Home as a hub

The PO decided that Home is a hub (D-148). Home has a door to each part of the app and scrolls to the last door (D-157), and each part has a page of its own with its sub-pages, S32 to S38. The PO approved the design on 2026-12-20, and on 2026-12-21 a new design of Home, a seventh door to Övning (S43, WP-137) and the name Teorikunskap for the book, whose pages keep their design (D-162, D-163). WP-060 (#190) built Home with it, and with a head that shrinks to a slim bar as Home scrolls (D-164). WP-125 (#278) built Din plan (S32), and WP-126 (#279) Prov (S33) with its whole exam. The other pages of the parts are saved here before their code, so the app does not have them yet (D-153): WP-074, WP-127 and WP-128 build them. The book got a door of its own on Home after the approval (D-154), and the PO approved it with its pages on 2026-12-21 in WP-132 (#285).

[![Home as a hub, with a door to each part](hub.drawio.svg)](hub.drawio.svg)

## The next step

How Home plans the learner's way to the test moment by moment, how it chooses the moment to practise now, and the texts round it. The PO approved the design on 2026-12-20, and on 2026-12-22 the design of Home's next step, today's minutes on Din plan's door and Här står du (D-172). WP-136 (#302) built them on the rules that WP-140 (#308) built in the core: Home's Börja starts the step of now of today's session, the same step as Din plan's. The boxes still marked "Approved" are not built yet (D-153): the question after the test day (S21), the reason after a break (S23), and the situation of the day on the simulator's door. On 2026-12-21 D-167 put the weak spots first: the mistakes of the latest exam, wherever the learner took it, and the checks behind them; as the first step of a day, a moment not understood or 10 weak questions; and the exam training also once every moment has been checked. The plan never forecasts. The PO approved these changes with the merge of #315. Since 2026-12-25, a level that the learner changes to "Jag gör provet snart" in the settings asks for a whole exam (SWR-APP-319, WP-077). The drawings of the screens are in [docs/06-ux/mockups/04-home](../../../06-ux/mockups/04-home/README.md).

[![How Home chooses the next step](next-step.drawio.svg)](next-step.drawio.svg)

## Din plan: the plan and its follower, approved and not built yet

How the plan sets the daily goal, the phase and today's session every day from the learner's data, and how the plan follower says what holds now, with the suggestion to book the test once the learner is provklar, Din vecka and the offer of reminders. The PO asked for it on 2026-12-21 and accepted Claude's proposal the same day (D-165). The PO approved its requirements with the merge of #307 and the design of S32 on 2026-12-21, with the changes of D-166: today's session is done when no further step fits, the offer of reminders comes the first time that it is done, the status's lines leave out the forecast, and the test day has the warm-up alone. D-167 changed it the same day: the plan follows the learner's data and never forecasts, its title says what holds now, its only status is the pause, and the suggestion to move the test waits on the shelf (WP-144, #314). The PO approved these changes with the merge of #315, and the boxes marked "Approved" are not built yet (D-153). WP-140 (#308) built the engine of the plan in the core and the study time on the phone, which nothing shows yet, and WP-125 (#278) builds the page. The drawings of S32 are in [docs/06-ux/mockups/04-home](../../../06-ux/mockups/04-home/README.md). The notes follow Noah, Elin and Amina, the three learners of D-165.

[![Din plan: the plan and the plan follower](plan.drawio.svg)](plan.drawio.svg)

## Teorikunskap

Teorikunskap, named Boken until D-163, Teoriproffs' own digital book (D-152, D-154): the five test areas as chapters, a lesson for each moment, and the check that sets the moment's state. In the free version, the first three moments of the plan are open (D-156). The PO approved the flow and the design on 2026-12-21, and the first part of WP-132 (#285) built them. Home opens it with its door (D-163). Read-aloud, the scenes, the way from an explanation, Din plan and the practice after a check are approved and not built yet, and their boxes say so (D-153). The meaning of a state, which a tap on its symbol opens (C34, D-159), and the easier reading of a lesson, whose check opens at its end (D-160), are built. WP-129 (#282) writes the lessons and the checks, and a moment without its lesson shows "Snart". The drawings of the screens are in [docs/06-ux/mockups/04-home](../../../06-ux/mockups/04-home/README.md).

[![Teorikunskap, its lessons and checks](book.drawio.svg)](book.drawio.svg)

## Where it leads

- [Teorikunskap](#teorikunskap), in this folder, and [05 Practice](../05-practice/README.md), [06 Exam](../06-exam/README.md), [07 Road signs](../07-road-signs/README.md), [08 Progress](../08-progress/README.md) and [11 Settings](../11-settings/README.md), from its entries.
- [06 Exam](../06-exam/README.md), from the popup of an exam that the learner left (C51): the exam goes on, or its result shows.
- [10 Locks, the free version and Hela vägen](../10-access-and-purchase/README.md), from a lock on Home, on Din plan or on a moment of Teorikunskap, whose popup leads on to Hela vägen, or to the [sign-in](../02-sign-in/README.md) for what needs only an account.

What the part does not have yet is in the list [Not in the app yet](../README.md#not-in-the-app-yet).
