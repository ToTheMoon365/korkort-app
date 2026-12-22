# Practice: the images

S43 Övning is the page of the practice part, as WP-137 (#304) proposes it after the flow that the PO approved on 2026-12-22. S43 replaces S06, the plain choice of what to practise, which Övning's door opens until S43 is built. The screens of a session (S07 to S10 and S20) are still plain versions, so they have no images yet.

| File | What it shows | The PO's review |
|---|---|---|
| `s43-practice.png` | S43 Övning in five states. Noah at the first start sees Börja här and the test areas in the package's order with their questions. Elin a week in sees Öva härnäst on her weakest area, and Dina områden on bars against the pass mark, the weakest first. Scrolled to the end, Elin sees Mina fel in red, Sparade frågor and Blandade frågor. Amina has every area over the pass mark, so Öva härnäst offers a whole exam. Without an account, the page has the free questions and a lock that leads to the sign-in. | Proposed on 2026-12-22 |

[The flowchart of practice](../../../03-system/flowcharts/05-practice/README.md) shows where the page leads. `src/home/practice.js` draws the page with the pieces of Home, Teorikunskap and Din plan. `src/home/sheet.html?view=practice` lays out the sheet, and `sheet.html?view=practiceone&kind=elin` shows one phone at a time. The names Noah, Elin and Amina are made up. So are the numbers: a bank of 2,140 questions in five test areas.
