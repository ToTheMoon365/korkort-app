# Practice: the images

S43 Övning is the page of the practice part, as WP-137 (#304) proposes it after the flow that the PO approved on 2026-12-22. S43 replaces S06, the plain choice of what to practise, which Övning's door opens until S43 is built. The flow sheet shows every screen from Övning's door on Home, through a session, to every page and sheet under it, all in Övning's turquoise.

| File | What it shows | The PO's review |
|---|---|---|
| `s43-practice.png` | S43 Övning in five states. Noah at the first start sees Börja här and the test areas in the package's order with their questions. Elin a week in sees Öva härnäst on her weakest area, and Dina områden on bars against the pass mark, the weakest first. Scrolled to the end, Elin sees Mina fel in red, Sparade frågor and Blandade frågor. Amina has every area over the pass mark, so Öva härnäst offers a whole exam. Without an account, the page has the free questions and a lock that leads to the sign-in. | Proposed on 2026-12-22 |
| `practice-flow.png` | The whole flow, as the PO asked on 2026-12-22. The top row goes from Övning's door on Home through S43, a question (S07), its answer, wrong and right (S08), to the new end of a session (S44), with a ring where the learner taps. The bottom row has the picture in full screen (S09), the law as a sheet (S10), the coach about the question and declining another topic (S17), the report of an error as a sheet (S20) and the end of Mina fel. | Proposed on 2026-12-22 |

[The flowchart of practice](../../../03-system/flowcharts/05-practice/README.md) shows where the page leads. `src/home/practice.js` draws the page with the pieces of Home, Teorikunskap and Din plan. `src/home/sheet.html?view=practice` lays out the sheet of S43, `sheet.html?view=practiceflow` the sheet of the flow, and `sheet.html?view=practiceone&kind=elin` shows one phone at a time. The names Noah, Elin and Amina are made up. So are the numbers: a bank of 2,140 questions in five test areas.
