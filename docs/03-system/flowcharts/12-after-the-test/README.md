# After the real test

What happens once the learner has taken the official theory test: the app asks how it went, the phone reads the result from a picture, the guarantee gives 60 more days, and Din plan goes on from the real result. The PO approved the flow on 2026-12-25 (D-205), and none of it is built yet. WP-081 (#211) waits until there is a real result from Trafikverket to look at.

| | |
|---|---|
| Screens | S21 The official result, and the pages "Hur gick provet?", "Grattis", "Så gick det", "60 dagar till, gratis" and "Nu vet vi vad som saknas", which get their IDs with the design |
| Design | The PO approved a first design on 2026-12-24 (D-204): [the way after the test](../../../06-ux/mockups/10-access-and-purchase/hela-vagen-after-test.png). It changes with this flow, because the learner no longer fills in or corrects anything by hand. The new design starts from a real result |
| Requirements | STK-015, STK-029, STK-030, SYS-051, SYS-052, SYS-099 to SYS-101, SYS-140, SWR-APP-056, SWR-APP-057, SWR-APP-111, SWR-ADM-018 |
| Decisions | D-142, D-153, D-155, D-199, D-203 to D-205 |

## The flowchart

[![The flowchart after the real test](flowchart.drawio.svg)](flowchart.drawio.svg)

## What it rests on

- The learner sees on the screen at once whether they passed. The result is then in Trafikverket's booking service, which never shows which questions were wrong ([Trafikverket about B](https://www.trafikverket.se/korkort/ta-korkort/personbil-och-latt-lastbil/), read on 2026-12-25).
- The result shows how many answers were right in each area. Trafikverket says so on [its page about the tractor licence](https://www.trafikverket.se/korkort/ta-korkort/traktor/), whose test has the same five areas and 65 points. For B its page says only that the learner is told in which areas the answers were wrong, so a real result of B has to confirm it before the design and the reading go on. Nobody in the project has seen how the page looks.
- A pass holds for one year for a test from 19 August 2026 on, and for four months before that ([Transportstyrelsen](https://www.transportstyrelsen.se/sv/om-oss/pressrum/nyhetsarkiv/2026/korkortsprovet-giltigt-i-ett-ar/), read on 2026-12-25).
- Reading a picture on the phone takes native code that Expo Go does not have (ADR-002). It comes with the app's own build, and until then a development build lets the tester choose what the picture shows.

## Where it leads

- [04 Home](../04-home/README.md), to Home or to Din plan from the real result.
- [06 Exam](../06-exam/README.md) and [08 Progress](../08-progress/README.md), whose row "Ditt riktiga prov" leads here.
- [10 Locks, the free version and Hela vägen](../10-access-and-purchase/README.md), for the purchase that the guarantee belongs to.
