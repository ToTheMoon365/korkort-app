# Welcome tour: the images

The launch screen (S29) and the welcome tour (S30), as the app shows them. Both screens are built and designed (WP-053, WP-055, WP-158).

| File | What it shows | Reviewed by the PO |
|---|---|---|
| `s29-launch-screen.png` | The launch screen when its logo is finished: the check with its road over the name Teoriproffs, on one colour, with the line about the app (WP-158, D-198). | 2026-12-24 |
| `s30-tour-all-pages.png` | The welcome tour after the launch screen, with all four pages side by side (WP-055, D-133). Each page has a label that names what it shows (WP-057). | 2026-12-18 |
| `s30-tour-1-crossroads.png` | Page 1: a crossroads where every kind of vehicle meets, under the label Körkortsteori. | 2026-12-18 |
| `s30-tour-2-question.png` | Page 2: a question, its right answer and the law behind it (se-b-q-0007, Trafikförordningen 3 kap. 14 §), with the label Scenariofrågor. | 2026-12-18 |
| `s30-tour-3-coach.png` | Page 3: the learner asks the coach about the question, shown as one thread, with the label Skräddarsydd coach. The answer carries the AI label (SYS-035). | 2026-12-18 |
| `s30-tour-4-packages.png` | Page 4: the six packages of D-129, each with its licence, with the label Allt i en app. Car B is available and the others are coming (D-036). Get started leads to the sign-in. | 2026-12-18 |
| `s30-tour-packages-large.png` | The six package drawings at a large size. | 2026-12-15 |

[The screen flow](../../../03-system/flowcharts/01-welcome-tour/screen-flow.drawio.svg) shows these screens in the order that the learner meets them, with the buttons that lead on, and [the flowchart](../../../03-system/flowcharts/01-welcome-tour/flowchart.drawio.svg) shows the rules.

The images are screenshots of the app in Swedish, apart from the large package drawings. They show the screen of an iPhone 15, 393 × 852 dp, at twice its size, and were taken in an Android emulator with the status bar in demo mode. The PO approved the tour on a phone on 2026-12-16, and its labels, texts and titles on 2026-12-18 (WP-057, D-136). The screenshots of 2026-12-16 replaced the drawings of the tour that the PO had approved on 2026-12-15 (D-133), and those of 2026-12-18 replace the screenshots of 2026-12-16. Git keeps the older images in its history, for example `git show f5d91f0:docs/06-ux/mockups/tour-all-pages.png` for the drawings and `git show 32b28e0:docs/06-ux/mockups/tour-all-pages.png` for the first screenshots. On 2026-12-19 the images still matched the app. The picture of the launch screen is of 2026-12-24: the app's own drawing of S29 at the same size, laid out in headless Chrome without the phone's status bar. The one before it is in `git show b88de2e:docs/06-ux/mockups/01-welcome-tour/s29-launch-screen.png`.
