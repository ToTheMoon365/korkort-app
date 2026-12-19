# First start

From the moment the app opens until Home: the launch screen, the welcome tour, and where the first start and every later start lead.

| | |
|---|---|
| Screens | S29 Launch screen, S30 Welcome tour |
| Status | Built and designed |
| Requirements | SWR-APP-126, SWR-APP-150, SWR-APP-151 |
| Decisions | D-130 to D-133, D-135 |
| Work packages | WP-053, WP-055 |
| Images | [docs/06-ux/mockups/01-first-start](../../../06-ux/mockups/01-first-start/README.md) |

## The flowchart

What decides where a start goes, and where the flow goes on in other charts.

[![The flowchart of First start](flowchart.drawio.svg)](flowchart.drawio.svg)

## The screens

The screens as the app shows them, in the order that the learner meets them, with the buttons that lead on. Home has no picture, because it is still a plain version for testing the functions (WP-060 designs it).

[![The screens of First start](screen-flow.drawio.svg)](screen-flow.drawio.svg)

## Gaps

- In the code, but not in the UX specification: the tour counts as seen as soon as the sign-in opens, so a learner who closes the app during the sign-in gets Home without an account at the next start.
- Not built yet: the cold start is not measured (SWR-APP-126).

## Where it leads

- [Sign-in](../sign-in.drawio.svg), after Hoppa över or Kom igång.
- [Getting to know a new learner](../new-learner.drawio.svg), after the first sign-in of a new account.
- [Home](../home.drawio.svg), at a later start, after the sign-in, and after Prova gratis utan konto.
