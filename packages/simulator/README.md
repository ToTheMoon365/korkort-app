# @teoriproffs/simulator

The engine of the traffic simulator (ADR-013). It works out a scene from its description: the crossing, the ways through it, who drives first, and how everyone drives. It draws nothing, so the content build and the tests run the same code as the phone.

The code runs on Hermes, in the web view that draws the scene and on Node.js, so it uses only the built-ins of ES2022 and no Node.js or browser APIs. Its `tsconfig.json` enforces this.

All lengths are in metres, all angles in radians against the clock from the east, and all times in seconds. The middle of the crossing is 0, 0. The learner comes from the south.

## From the description to the rules

`new RightOfWay(scene)` takes a place and its road users. The rules look only at the signs, at the sides that two road users come from, and at whether their ways meet:

| What decides | Who yields | Rule | Provision |
|---|---|---|---|
| One of the two roads has the sign B2 | Who comes on that road | `stop` | 3 kap. 19 § |
| One of the two roads has the sign B1 | Who comes on that road | `giveWay` | 3 kap. 21 § |
| One comes from the right of the other | The other | `rightHand` | 3 kap. 18 § |
| They come towards each other, and one turns left over the way of the other | Who turns left | `leftTurn` | 3 kap. 24 § |

| Member | Gives |
|---|---|
| `duties` | Everyone who has to yield: who, to whom and by which rule |
| `order` | An order that the rules allow, or nothing when they leave nobody to begin |
| `mistakeIn(order)` | The first in an order that drives before somebody it yields to. An order without a mistake is right, so all right orders count (SWR-APP-361). |
| `atOnce()` | Two that may drive at the same time (SWR-APP-368) |
| `reasonFor(id, order)` | Why someone has its place in the order, for the text of the explanation (SWR-APP-367) |
| `clues()` | What the learner has to go by before the answer |

The engine gives reasons and clues as data. The app writes the sentences, in the languages that it speaks.

## The drive

`playOrder(task, order)` plays an order that the rules allow: each road user drives when those before it have left its way. `playMistake(task, duty)` lets the two of a mistake drive and ends just before they touch (SWR-APP-363). `showsWhy(task, duty)` says whether they come near each other at all, which the content build asks (SWR-CMS-072). The first two give a `Playback`, in which everyone's place is written down 30 times a second. `momentsAt(playback, seconds)` gives any moment of it, so the drive takes the same time on every phone, however many pictures it draws (SWR-APP-357).

A driver slows down for the bends of its way and keeps room to those ahead of it, by the intelligent driver model of Treiber, Hennecke and Helbing.

## The place

`crossingOf(place)` gives the crossing: how far a point is from the edge of the asphalt, the paint, the wear of the wheels, the pavement, the ways through it and where the signs stand. The picture and the rules use the same numbers, so what the learner sees is what the rules look at.
