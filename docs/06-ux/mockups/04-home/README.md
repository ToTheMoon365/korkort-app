# Home: the images

S01, the home screen, as WP-060 (#190) proposes it. These are drawings, made on the branch of WP-060 for the PO's review (D-143). Home is still a plain version for testing the functions in the app. When the screen is built with its design, screenshots of the app replace the drawings before the work package reaches `main`, as they did for the sign-in and S31.

| File | What it shows | Reviewed by the PO |
|---|---|---|
| `home-three-learners.png` | Home for three new learners who knew different amounts before they came: Noah at the first start, who has not booked the test, Elin a week in, and Amina, S31's learner, ten days before her test. Each Home shows the ring round the learner's card, which fills green towards the check, one next step with its reason on the soft colour of its test area, and the road to the test with the learner's car on it, car B of the packages seen from above. | Not yet |
| `home-car-drives.png` | The motion when a session finishes a stop: Elin's car drives from Grunden to Luckorna as Home shows again, and the ring fills in the same rhythm, in four frames from 0 to 1500 ms. | Not yet |
| `home-first-session-and-pass.png` | The way from Home's first step to the pass: the result of the first session, "Här står du", which is free for every learner, and the pass sheet over it, with the pass that lasts until the test day. No prices yet. | Not yet |

[The chart of the next step](../../../03-system/flowcharts/04-home/next-step.drawio.svg) shows how Home chooses the step, in the same proposal.

`src/home/home.js` draws the screens with the pieces of the sign-in and of S31, and `src/home/sheet.html` lays out the three sheets: `sheet.html?view=learners`, `sheet.html?view=drive` and `sheet.html?view=first`. The names Noah, Elin and Amina are made up.
