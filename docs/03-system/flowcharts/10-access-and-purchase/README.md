# Locks, the free version and premium

What a lock says when the learner presses it, what the free version holds and what happens when it is used up, and S28, which compares the free version with premium and starts a purchase. While payments are off in the API, every purchase ends with "Premium går inte att köpa än."

| | |
|---|---|
| Screens | C52 Popup of a lock, C53 Popup of the free version, S28 Premium |
| Design | C52 and C53 are built with their design, as the PO asked on 2026-12-23 (D-193). S28 is a plain version for testing the functions, and WP-080 (#210) designs it |
| Requirements | SWR-APP-096, SWR-APP-099, SWR-APP-100, SWR-APP-152, SWR-APP-262 to SWR-APP-265, SWR-APP-269, SWR-API-013 |
| Decisions | D-116, D-134, D-145, D-191, D-193 |
| Images | [docs/06-ux/mockups/10-access-and-purchase](../../../06-ux/mockups/10-access-and-purchase/README.md) |

## The flowchart

[![The flowchart of the locks, the free version and premium](flowchart.drawio.svg)](flowchart.drawio.svg)

## Hela vägen, approved and not built

The way from a lock to the purchase, and on to the official test and the guarantee, as the PO approved its flow and its design on 2026-12-24 (D-203, D-204). Hela vägen is the name that replaces premium. WP-080 (#210) builds the way to the opened road, and WP-081 (#211) the way after the official test. The purchase opens at the launch (D-145).

[![The flowchart of the offer, the purchase and the guarantee](purchase.drawio.svg)](purchase.drawio.svg)

## Three kinds of learner

What each learner may use, from the entitlement that the API returns and in every build (D-191):

| Part | Without an account | An account, the free version | Premium |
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

- [02 Sign-in](../02-sign-in/README.md), when nobody is signed in, and then what was locked.
- [04 Home](../04-home/README.md), [05 Practice](../05-practice/README.md), [06 Exam](../06-exam/README.md), [07 Road signs](../07-road-signs/README.md), [08 Progress](../08-progress/README.md) and [09 Coach](../09-coach/README.md), back to the page with the lock.

What the part does not have yet is in the list [Not in the app yet](../README.md#not-in-the-app-yet).
