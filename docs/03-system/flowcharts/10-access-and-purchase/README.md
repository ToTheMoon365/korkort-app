# Locks, the free version and Hela vägen

What a lock says when the learner presses it, what the free version holds and what happens when it is used up, and Hela vägen, which opens everything for 1, 3 or 12 months: its offer, the purchase and the opened road. Until the launch, the button of the offer says "Köpet öppnar när Teoriproffs lanseras." in place of a purchase (D-145).

| | |
|---|---|
| Screens | C52 Popup of a lock, C53 Popup of the free version, C63 Popup of the last seven days, S28 Hela vägen, S49 The road is open |
| Design | Built with their design: C52 and C53 as the PO asked on 2026-12-23 (D-193), and S28, S49 and C63 as the PO approved them on 2026-12-24 (D-204) in WP-080 (#210) |
| Requirements | SWR-APP-096, SWR-APP-100, SWR-APP-104, SWR-APP-105, SWR-APP-107, SWR-APP-108, SWR-APP-152, SWR-APP-262 to SWR-APP-265, SWR-APP-269, SWR-APP-301 to SWR-APP-315, SWR-API-013 |
| Decisions | D-116, D-134, D-145, D-191, D-193, D-203, D-204 |
| Images | [docs/06-ux/mockups/10-access-and-purchase](../../../06-ux/mockups/10-access-and-purchase/README.md) |

## The locks

[![The flowchart of the locks, the free version and Hela vägen](flowchart.drawio.svg)](flowchart.drawio.svg)

## The offer, the purchase and the guarantee

The way from a lock to the opened road, as the app has it, and on to the official test and the guarantee, whose pages WP-081 (#211) builds. The PO approved the whole flow and its design on 2026-12-24 (D-203, D-204). A box marked Approved is not in the app yet.

[![The flowchart of the offer, the purchase and the guarantee](purchase.drawio.svg)](purchase.drawio.svg)

## Three kinds of learner

What each learner may use, from the entitlement that the API returns and in every build (D-191):

| Part | Without an account | An account, the free version | Hela vägen |
|---|---|---|---|
| Övning | 5 questions | 5 questions | Every question |
| Prov | A short exam of 10 questions | A short exam of 10 questions | Whole exams |
| Teorikunskap | The first three moments of the plan | The first three moments of the plan | Every moment |
| Vägmärken | The first group | The first group | Every group |
| Din plan | The free steps, then a lock | The free steps, then a lock | The whole plan |
| Framsteg | Needs an account | The free answers, with a lock on the likely score | The whole page |
| AI-coachen | Needs an account | 3 questions a day | 20 questions a day |

The numbers come from the package's release, so a new release changes them without a new app.

## Where it leads

- [02 Sign-in](../02-sign-in/README.md), when nobody is signed in, and then what was locked, or back to the offer.
- [03 Getting to know a new learner](../03-new-learner/README.md), when the sign-in on the way to a purchase makes a new account, and then back to the offer.
- [04 Home](../04-home/README.md), [05 Practice](../05-practice/README.md), [06 Exam](../06-exam/README.md), [07 Road signs](../07-road-signs/README.md), [08 Progress](../08-progress/README.md) and [09 Coach](../09-coach/README.md), back to the page with the lock, or on to what it had stopped once Hela vägen is open.

What the part does not have yet is in the list [Not in the app yet](../README.md#not-in-the-app-yet).
