# Home: the images

S01, the home screen, as WP-060 (#190) proposes it. These are drawings, made on the branch of WP-060 for the PO's review (D-143). Home is still a plain version for testing the functions in the app. When the screen is built with its design, screenshots of the app replace the drawings before the work package reaches `main`, as they did for the sign-in and S31.

| File | What it shows | Reviewed by the PO |
|---|---|---|
| `home-three-learners.png` | Home for three new learners who knew different amounts before they came: Noah at the first start, who has not booked the test, Elin a week in, and Amina, S31's learner, ten days before her test. Each Home opens on the learner's plan: the ring round the card, which fills green towards the check, the moment to practise now as a card on the soft colour of its test area, with its reason, and the road of moments to the test, with the learner's car on it, car B of the packages seen from above. Börja starts the moment. | Not yet |
| `home-all-moments.png` | The whole of Noah's Home, top to bottom: under the plan, the moments for a driving lesson and all 31 moments of the five test areas, each area on its own colour. What a tap opens: the sheet of a driving lesson, Motorväg, and the sheet of a moment, Väjningsplikt, each with Börja where Home's button stands. And Elin's moments, where the ready ones are green. | Not yet |
| `home-car-drives.png` | The motion when a session finishes a moment: Elin's card for Väjningsplikt folds into a green line while her car drives down to Rondeller, which unfolds into its card, and the ring fills in the same rhythm, in four frames from 0 to 1500 ms. | Not yet |
| `home-first-session-and-pass.png` | The way from Home's first moment to the pass: the result of the first session, "Här står du", which is free for every learner, and the pass sheet over it, with the pass that lasts until the test day. No prices yet. | Not yet |

[The chart of the next step](../../../03-system/flowcharts/04-home/next-step.drawio.svg) shows how Home chooses the moment, in the same proposal.

`src/home/home.js` draws the screens with the pieces of the sign-in and of S31, and `src/home/sheet.html` lays out the four sheets: `sheet.html?view=learners`, `sheet.html?view=moments`, `sheet.html?view=drive` and `sheet.html?view=first`. The names Noah, Elin and Amina are made up, and so are the names of the moments, the driving lessons and the rules, which wait for the PO's word (D-119).
