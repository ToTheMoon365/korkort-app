# The road signs: the images

S18 Vägmärken is the page of the road signs, with a group of signs (S46), a sign (S47), a round of ten (S19) and its end (S44) under it. The PO approved their flow on 2026-12-23 (D-189). These images are the design in that flow, proposed for WP-074 (#204) and WP-075 (#205) and waiting for the PO's yes. The signs are the real ones of car B, `content/se-b/media`, which come from Transportstyrelsen.

| File | What it shows | The PO's review |
|---|---|---|
| `s18-road-signs.png` | S18 in six states. Noah before his first round sees Börja här and the first group, and the card on top shows the signs that come next. Elin has 12 signs to practise again and knows 84 of 324, and every group has its bar. Scrolled to the end, she sees the ten groups and AI-coachen. The search finds a sign by its name, its code or a word of its meaning. Without an account, Varningsmärken are open and the other groups locked. Amina knows every sign. The list beside them numbers what is new since the flow. | Proposed |
| `signs-flow.png` | A round and the pages under S18. The top row goes from Vägmärken's door on Home through a picture with four names, a wrong answer with the two signs side by side, a name with four pictures and a right answer, to the end of the round (S44), with a ring where the learner taps. The bottom row has a group as a poster with the state on each sign (S46), a sign in its sheet (S47), and the sign beside the one that it is easily taken for. | Proposed |

[The flowchart of the road signs](../../../03-system/flowcharts/07-road-signs/README.md) shows where each screen leads. `src/home/signs.js` draws the screens with the pieces of Home, Övning and Teorikunskap. `src/home/sheet.html?view=signs` and `?view=signsflow` lay out the two sheets, and `sheet.html?view=signsone&kind=elin,group` shows one or more phones at a time.
