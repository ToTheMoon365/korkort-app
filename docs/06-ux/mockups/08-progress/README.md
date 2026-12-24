# Framsteg: the images

S16 Framsteg is the page of where the learner stands, with a test area in its sheet (S48) under it. The PO approved their flow on 2026-12-24 (D-199). These images are the design in that flow, which the PO approved the same day with the six proposals that the first one lists (D-200). WP-073 (#203) builds it. The learners are made up, and each score stands with the range and the chance that the app's own estimate gives it.

| File | What it shows | The PO's review |
|---|---|---|
| `s16-progress.png` | S16 in six states. Noah before his first 20 answers sees how long is left and what comes. After 54 answers he has a likely score, and a bar shows the way to his chance. Elin has 46 of 65 and passes one time of ten today, and scrolled to the end she sees her test areas under a slim bar. Amina is provklar, so the button offers a whole exam. In the free version the ring has a lock. The row under them has the curve on the first day, after more than 30 days and with a fall, the words of the chance, a test area without mistakes, and test areas with too few answers. The list beside them numbers what is new since the flow. | Approved 2026-12-24 (D-200) |
| `progress-flow.png` | The way through the part. The top row goes from the head of Home, which grows down into Framsteg, to Trafikregler in its sheet (S48), a session of practice, its end (S44) and back to Framsteg with a new score, with a ring where the learner taps. The bottom row has the lesson of a moment behind the mistakes, how the app counts, the lock in the free version, the popup without an account, and the row about the real test from the test day on. | Approved 2026-12-24 (D-200) |

Framsteg has the blue of Home's head, because the head opens it. The door of Övningskörning has a pale blue of its own today, and it gets another colour when its pages are built in WP-128 (#281), so that no two parts look alike.

[The flowchart of progress](../../../03-system/flowcharts/08-progress/README.md) shows where each screen leads. `src/home/progress.js` draws the screens with the pieces of Home, Övning and Prov. `src/home/sheet.html?view=progress` and `?view=progressflow` lay out the two sheets, and `sheet.html?view=progressone&kind=elin,area` shows one or more phones at a time.
