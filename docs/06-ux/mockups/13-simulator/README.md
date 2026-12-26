# The simulator: the images

S34 Simulator is the page of the traffic simulator, and it opens S36, a situation in which the learner acts. The PO approved the flow (D-209) and the two ways to a scene of one's own (D-210) on 2026-12-25, and the design of S34 on 2026-12-26 (D-211). WP-102 (#253) makes this design, WP-127 (#280) builds the page, and WP-171 (#356) builds the questions. The design of S36 comes next, one state at a time.

The images are pictures of the playable page, which runs on a phone. So the world in them is drawn in 3D as the learner meets it, and nothing in them is painted. The learners and their numbers are made up.

| File | What it shows | The PO's review |
|---|---|---|
| `s34-simulator.jpg` | S34 in seven states. Noah before his first situation, Elin after the situation of the day, Elin after a mistake, whose rule comes back in snow, and Elin scrolled to the end with the three kinds, Dina scener and AI-coachen. Then the free version the first time and when its three situations are played, and Amina, who has solved them all. The list numbers the changes 1 to 6 and says what is as in the other parts. | Approved on 2026-12-26 (D-211) |
| `s34-window.jpg` | How the card opens to its scene and closes again. The top row goes from Börja to the question in 1.2 seconds, and the bottom row from Klar through the green check to the next situation. Beside them stands what happens when the world is not built yet, with less motion, and with the phone's own way back. | Approved on 2026-12-26 (D-211) |
| `s34-ask.jpg` | Fråga simulatorn. The top row goes from the field through the writing, the wait, the building and the scene to Dina scener. The bottom row has the honest no, the sheet without internet, when the five of the day are used, in the free version, and the page before Kör din väg is built. The list numbers the changes 7 to 9. | Approved on 2026-12-26 (D-211) |

[The flowcharts of the simulator](../../../03-system/flowcharts/13-simulator/README.md) show where each step leads.

## What was new in S34

The PO approved S34 first on 2026-12-20 (D-153), as [a drawing seen from above](../04-home/home-parts.png). The title, the two rows under it, the card with its question, the three kinds and the button are the same. The PO approved these nine changes on 2026-12-26 (D-211):

| | Before | Now |
|---|---|---|
| 1 | The card has a drawing of the crossing | The card is a window into the world in 3D, and Börja opens it to the whole screen |
| 2 | "Högerregeln · 1 min" | "Tre möts i en korsning utan skyltar.", because the rule is the answer |
| 3 | Turordning, Beslut and Stoppsträcka, and the row Mina resultat | The kinds are called by their questions, with a bar and a figure that show the results |
| 4 | No way to a scene of one's own, which came with D-210 | Two pictures: Fråga simulatorn and Kör din väg. The first one to be built has the whole row until the other comes |
| 5 | The card names the rule to practise next | The card turns to the next situation after an answer, and a missed rule comes back in a new picture |
| 6 | One situation of each kind is free (SYS-203) | They can be played again and again, and one question a day is free. Hela vägen has all the situations and five new scenes a day |
| 7 | A checked situation that answers a question plays at once (D-210) | It is offered while the learner writes, and the arrow makes a new scene |
| 8 | The flow has the wait, but not where the learner is meanwhile | The wait is in the sheet, and the scene opens only when it holds |
| 9 | Nothing said how many questions are left | One line in the sheet says it, always in the same place |

## How to see it move

`src/simulator` is the page, and [the sources](../README.md#sources) say how to build and open it. `?me=noah`, `elin`, `free` and `amina` choose the learner, `?ways=ask` shows the page before Kör din väg is built, and `?net=off` shows it without internet. `node tools/states.mjs <address> <folder>` in `src/simulator` takes the pictures again and lays out the three sheets with `src/home/sheet.html`.
