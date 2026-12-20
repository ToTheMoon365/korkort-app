# Home: the images

S01, the home screen, as WP-060 (#190) proposes it. These are drawings, made on the branch of WP-060 for the PO's review (D-143). Home is still a plain version for testing the functions in the app. When the screen is built with its design, screenshots of the app replace the drawings before the work package reaches `main`, as they did for the sign-in and S31.

This is the second proposal. The PO asked on 2026-12-20 for a Home that is more structured and has more colour, without the wave at the top, that shows the app's functions and is made for each learner. The first proposal, with the wave and the plan as a road down the page, stays in git's history at `bd59b22`.

| File | What it shows | Reviewed by the PO |
|---|---|---|
| `home-three-learners.png` | The first screen of Home for three new learners who knew different amounts before they came: Noah at the first start, who has not booked the test, Elin a week in, and Amina, S31's learner, ten days before her test. Home starts under the status bar, with one card for each job: where the learner stands, with the card in its ring on the wave's sky blue; the plan, with the moment to practise now on its area's colour, why it comes now, and the road to kortklar with the learner's car; and the situation of the day from the traffic simulator, chosen for the learner (D-146). | Not yet |
| `home-whole-page.png` | The whole of Elin's Home, top to bottom: under the first screen, whole exams and road signs side by side, the moments for a driving lesson, and all 31 moments of the five test areas, each area on its colour with its moments in a grid of two. Her nine ready moments are green. | Not yet |

[The chart of the next step](../../../03-system/flowcharts/04-home/next-step.drawio.svg) shows how Home chooses the moment, in the same proposal. The motion when a session finishes a moment, and the first result, "Här står du", are drawn again once the PO has approved this direction. The pilot takes no payments, so no pass sheet follows the first result (D-145).

`src/home/home.js` draws the screens with the pieces of the sign-in and of S31, and `src/home/sheet.html` lays out the two sheets: `sheet.html?view=learners` and `sheet.html?view=long`. The names Noah, Elin and Amina are made up, and so are the names of the moments, the driving lessons and the situations, which wait for the PO's word (D-119).
