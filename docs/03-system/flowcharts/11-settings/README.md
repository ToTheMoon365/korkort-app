# Settings

The settings of a learner, with the account, Hela vägen, the updates and the texts to read, and the settings of a tester, who can test the whole app without waiting. The PO approved both flows on 2026-12-25 (D-206), and none of them is built yet: the app still has a plain page for testing the functions.

| | |
|---|---|
| Screens | S24 Settings, S25 Change the email address, S26 Privacy notice and terms, S27 Open-source notices, S50 Settings of a tester |
| Design | Test version: a plain version for testing the functions, until its design is made in WP-076 to WP-079 (#206 to #209) and WP-166 (#349) |
| Requirements | SWR-APP-049, SWR-APP-058, SWR-APP-060, SWR-APP-062, SWR-APP-067, SWR-APP-082, SWR-APP-083, SWR-APP-088, SWR-APP-107, SWR-APP-142, SWR-APP-145 to SWR-APP-149, SWR-APP-157, SWR-APP-227, SWR-APP-268, SWR-APP-269, SWR-APP-315, SWR-API-068 |
| Decisions | D-117, D-125, D-137, D-140, D-191, D-192, D-203, D-205, D-206 |

## The settings of a learner

The PO asked on 2026-12-25 for the updates over the air, the sign-out, the version of the app and Hela vägen with everything that is included as a page of its own, in a clear structure.

[![The flowchart of the settings](flowchart.drawio.svg)](flowchart.drawio.svg)

Today the page shows every choice of each setting in a long list. The first questions tell the learner twice that the answers can be changed in the settings, and the page cannot change them yet (SWR-APP-157).

## The settings of a tester

The PO asked on the same day for settings of a tester beside those of a real learner, with haidar@test.se as the tester who tests the app from start to finish.

[![The flowchart of the tester's settings](tester.drawio.svg)](tester.drawio.svg)

Today every account in a development build sees the choice of the content package, "Visa touren igen" and "Nollställ appen" among the settings.

## What it rests on

- Apple advises few settings with good defaults, and asks apps to let people change something where they use it ([Apple, Settings](https://developer.apple.com/design/human-interface-guidelines/settings), read on 2026-12-25).
- Google advises an overview in groups with the most used first, and pages of their own for what is large ([Android, Settings](https://developer.android.com/design/ui/mobile/guides/patterns/settings), read on 2026-12-25).
- Both stores ask that an account that is created in an app can be deleted from it ([Apple](https://developer.apple.com/support/offering-account-deletion-in-your-app/), [Google](https://support.google.com/googleplay/android-developer/answer/13327111)). The row comes with the launch (SWR-APP-125), and until then the PO handles such requests (STK-053).
- Expo Go loads no updates over the air. The app's own build does, and a development build lets the tester choose what the update server answers.

## Where it leads

- [02 Sign-in](../02-sign-in/README.md), from "Logga in".
- [10 Locks, the free version and Hela vägen](../10-access-and-purchase/README.md), from the row "Hela vägen".
- [01 Welcome tour](../01-welcome-tour/README.md), from "Se touren igen".

What the part does not have yet is in the list [Not in the app yet](../README.md#not-in-the-app-yet).
