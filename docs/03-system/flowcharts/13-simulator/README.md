# Simulator

The traffic simulator, the groundbreaking function of Teoriproffs (D-144). The learner meets a small, animated traffic situation and acts in it: who drives first, what the driver should do, or whether the car stops in time. The choice plays out, the app says why in one sentence from the law, and the learner sees the right order from the driver's seat. The PO approved the flow on 2026-12-25 (D-209, WP-102 #253), and the same day the two ways to ask it for a scene and to drive one's own road (D-210). On 2026-12-26 the PO approved the design of its page (D-211) and asked for a teacher in the seat beside the learner who drives (D-212). None of it is built in the app yet.

| | |
|---|---|
| Screens | S34 Simulator, S36 A situation, S44 The end of a round |
| Design | [The design of S34](../../../06-ux/mockups/13-simulator/README.md) was approved on 2026-12-26 (D-211). S36 comes next, one state at a time (WP-102) |
| To see and feel | A playable page with S34 and four situations in 3D: a roundabout with one lane and with two, who drives first in a crossing, and whether the car stops in time at a school. A fifth takes the first lesson to a real roundabout in Gothenburg, made from map data. Its S36 is not a design yet. [How to build and open it](../../../06-ux/mockups/README.md#sources) |
| Requirements | STK-065, STK-070, SYS-180 to SYS-195, SYS-201, SYS-203, SYS-204, SYS-245 to SYS-249, SYS-260, SYS-261. Drafts, which are approved with the design of S36: SYS-236 to SYS-244, SYS-254 to SYS-259, SYS-262 to SYS-274, and with the design of one's own road: STK-071, SYS-250 to SYS-253. Hazard perception follows at the launch: STK-066, SYS-196, SYS-197 |
| Rules | [The rules of the simulator](../../simulator-rules.md): which traffic rules it is for, the place that shows each one, and what the teacher watches |
| Decisions | D-142, D-144, D-146 to D-148, D-153, D-161, D-209 to D-212, and [ADR-013](../../../decisions/adr/ADR-013-scene-engine-of-the-simulator.md) on the engine, which is proposed |
| Risks | RISK-012 and RISK-013 in the [risk register](../../../decisions/risk-register.md) |

## The learner's way

[![The flowchart of the simulator](flowchart.drawio.svg)](flowchart.drawio.svg)

## The learner drives with a teacher

The PO tried the playable page on 2026-12-26 and wanted the app to be a teacher in the seat beside (D-212). It asks the learner to take any exit, and sees the lane, the change of lanes, the turn signals, the gaps and who has to brake. It says something in time, and says less as it goes well. The chart shows a roundabout, and every other place in [the rules of the simulator](../../simulator-rules.md) works the same way. It waits for the PO with the design of S36, and it can be tried in [the playable page](../../../06-ux/mockups/README.md#sources).

[![How the learner drives with a teacher](teacher.drawio.svg)](teacher.drawio.svg)

## The engine

How a situation is written, checked, brought to the phone, judged and drawn, and where AI takes part.

[![The engine of the simulator](engine.drawio.svg)](engine.drawio.svg)

## Two more ways in

The PO asked for both with the approval of the flow (D-209) and approved how they work (D-210). Ask the simulator is built first (WP-171, #356), and drive your own road after the test on one real drive (WP-114 #265, WP-174 #359). A situation has one form, a description of the place, the road users and the weather, so all three ways use the same engine: a situation that is written before a release, a scene that a learner asks for, and a place on the learner's own road.

### Ask the simulator

The learner asks in their own words, about five times a day. A checked situation on the phone is offered first, without counting (D-211). Otherwise Claude writes a description of a scene, the rule engine runs it before anyone sees it, and the phone draws it.

[![How the learner asks the simulator](ask.drawio.svg)](ask.drawio.svg)

### Drive your own road

The learner writes where to drive, as in a GPS, and meets the places on the way from the driver's seat, built from the open data of the roads.

[![How the learner drives their own road](road.drawio.svg)](road.drawio.svg)

## What it is for

- **To know a rule in traffic, and not only on paper.** A question asks for the wording of a rule. A situation asks the learner to find out which rule applies, and the variant asks it again in a new picture.
- **To see what a mistake leads to.** The choice plays out and stops just before two road users touch, so the learner sees why the rule is there without seeing a crash.
- **To look where a driver looks.** The driver's seat shows where the danger comes from, which a picture from above cannot.
- **To be ready for the test that comes.** The EU's driving licence directive names hazard perception among the subjects of the theory test, and the member states apply it from November 2029 (D-144). The same scenes and the same engine carry it (WP-108, #259).

## Does it need AI?

Not when a learner plays. The rules of who yields to whom are the same every time, so a rule engine in code gives the right answer at once, offline and at no cost, and tests can check it. A language model can be wrong about who drives first, costs something each time and needs a connection.

AI takes part in two places. Agents write the situations before a release, as they write the questions, and the rule engine has the last word. And the learner may ask the coach about a situation, within the daily limit and the monthly cap. A question to the simulator is the third (D-210): Claude writes the description of a scene that a learner asks for, and the rule engine has the last word there too.

## What it costs

| | |
|---|---|
| Each situation that a learner plays | 0 kr |
| A new scene from a learner's question | About 1 öre, or about 85 kr a month if 50 testers ask five times every day, within the cap of 500 kr (SYS-038) |
| Licences and services | None. The drawing uses three in a page inside the app, both open source under the MIT License ([ADR-013](../../../decisions/adr/ADR-013-scene-engine-of-the-simulator.md), proposed) |
| Writing the situations | The same way of working as for the questions, in WP-106 (#257) |
| Building it | WP-102 to WP-107 and WP-127 on the board, and it delays the rest of the pilot (RISK-012) |

## What it changes in what is approved

The PO approved each of these with the flow (D-209).

1. **The view.** D-144 and SYS-180 say that a situation is seen from above, and D-147 keeps a 3D view as an idea for later (WP-113, #264), because it is heavy on low-cost phones and seemed to teach no more. The scene is drawn in 3D from the start: from above and behind the learner's car, and from the driver's seat when the right order plays. One scene gives both views, Germany's official test shows its animated situations from the driver's seat, and hazard perception needs that view too. The drawing is tried on a real phone before anything else is built, and the flat view from above is the way back.
2. **The round.** A kind gives a round of five situations. A missed rule comes back in it as a variant, as a missed sign does in Vägmärken, so the learner has nothing to choose. After a situation that opened alone, the learner may take "En till med samma regel" (SYS-187).
3. **The stopping distance.** The learner first answers "Hinner du stanna?" for the speed, the road, the light and the driver in the scene, so that there is a result to count (SYS-190). After that, all four can be changed and tried again (SYS-183).
4. **Two at the same time.** When the rules let two road users drive at the same time, every order that the rules allow is right (SYS-181).

After trying the playable page, the PO asked for three more (D-210):

5. **From above first.** Every situation starts from above. The learner chooses another view with a tap, and the chosen view stays.
6. **The head turns.** In the car the learner sees to the left when the traffic comes from there, as a driver does who looks whether the road is free. A finger turns the head further, to both sides.
7. **More traffic when the learner drives.** Cars come from every side and behind, another traffic each time. There is something to wait for, and always a way on for the learner who waits for it.

And after trying it again, the PO asked for this (D-212):

8. **A teacher beside the learner.** "Vad gör du?" was a choice between two or three actions, "Kör", "Vänta" and "Stanna" (SYS-182). Now the learner drives, and the teacher says what it sees. The list stays for a learner who uses a screen reader or has asked for less motion. This waits for the PO with the design of S36.
9. **Not strict at the line.** The first page said that it was wrong to stand a little over the give-way line. The teacher looks at the others: it is a fault only when somebody has to brake, stop or wait for the learner.

## What it rests on

- 40.6 % of the theory tests for B were passed in 2025 ([market analysis](../../../00-inception/market-analysis.md), section 2).
- A meta-analysis of 57 papers found that training in hazard perception makes drivers clearly better at it, and that active training does so most consistently. How long it lasts and what it does to the number of accidents is less certain ([Prabhakharan and others, 2024](https://irep.ntu.ac.uk/id/eprint/51376)). The papers are about hazards and not about who yields to whom.
- Germany's official theory test has had animated situations of about 20 seconds since 1 April 2014. They show the view through the windscreen, with the dashboard and the mirrors ([Auto Bild](https://www.autobild.de/artikel/fuehrerscheinpruefung-5047101.html), read on 2026-12-25).
- A Polish app lets the player drive through junctions and tap who goes first, in 100 junctions built by hand ([Crossroads: Driving Test](https://apps.apple.com/us/app/id1541762555), read on 2026-12-25). We found no Swedish theory app that does it. What is new here is the law behind every answer, variants that the rule engine checks, the driver's seat, and that the app chooses the situation from what the learner has missed.
- The right-hand rule of the first situation is in 3 kap. 18 § trafikförordningen (1998:1276), which the package holds in `content/se-b/provisions`.

## Where it leads

- [04 Home](../04-home/README.md), whose door names the situation of the day, and Teorikunskap with the lesson of a rule.
- [05 Practice](../05-practice/README.md), where a situation comes among the questions and from an explanation.
- [09 Coach](../09-coach/README.md), which can show a situation with its answer and be asked about one.
- [10 Locks, the free version and Hela vägen](../10-access-and-purchase/README.md), for the situations that are locked.
