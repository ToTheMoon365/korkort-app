# Settings

The settings of a learner, with the account, Hela vägen, the updates and the texts to read, and the settings of a tester, who can test the whole app without waiting. The PO approved both flows on 2026-12-25 (D-206) and their design the same day (D-207), and the app has them.

| | |
|---|---|
| Screens | S24 Settings, S25 Change the email address, S26 Privacy notice and terms, S27 Open-source notices, S50 Settings of a tester, S51 Purchases and receipts |
| Design | Built with the design that the PO approved on 2026-12-25 (D-207), in WP-076 to WP-079 (#206 to #209), WP-166 (#349, S50) and WP-167 (#350, S51) |
| Requirements | SWR-APP-049, SWR-APP-058, SWR-APP-060, SWR-APP-062, SWR-APP-067, SWR-APP-082, SWR-APP-083, SWR-APP-088, SWR-APP-107, SWR-APP-142, SWR-APP-145 to SWR-APP-149, SWR-APP-157, SWR-APP-227, SWR-APP-268, SWR-APP-269, SWR-APP-315 to SWR-APP-349, SWR-API-068, SWR-API-110 |
| Decisions | D-117, D-125, D-137, D-140, D-191, D-192, D-203, D-205 to D-208 |
| Images | [docs/06-ux/mockups/11-settings](../../../06-ux/mockups/11-settings/README.md) |

## The settings of a learner

The PO asked on 2026-12-25 for the updates over the air, the sign-out, the version of the app and Hela vägen with everything that is included as a page of its own, in a clear structure.

[![The flowchart of the settings](flowchart.drawio.svg)](flowchart.drawio.svg)

The PO asked later the same day for the payment and a receipt to download, with the day and the time of the purchase. "Köp och kvitton" (S51) came with the design, which the PO approved the same day (D-207). While it was built, the PO asked that the settings say whether the learner has the free version or has bought (D-208), which the first row does.

Before that day the page showed every choice of each setting in a long list, and could not change the answers of the first questions.

## The settings of a tester

The PO asked on the same day for settings of a tester beside those of a real learner, with haidar@test.se as the tester who tests the app from start to finish. Later that day the PO asked for a made-up purchase, so that its receipt can be seen, and for a hop between a free and a bought account. The card "Kontot" came with the design (D-207). "Utan uppkoppling" came while the page was built, when the PO asked that the tester can test more than a learner sees (D-208).

[![The flowchart of the tester's settings](tester.drawio.svg)](tester.drawio.svg)

Before that day every account in a development build saw the choice of the content package, "Visa touren igen" and "Nollställ appen" among the settings.

## What it rests on

- Apple advises few settings with good defaults, and asks apps to let people change something where they use it ([Apple, Settings](https://developer.apple.com/design/human-interface-guidelines/settings), read on 2026-12-25).
- Google advises an overview in groups with the most used first, and pages of their own for what is large ([Android, Settings](https://developer.android.com/design/ui/mobile/guides/patterns/settings), read on 2026-12-25).
- Both stores ask that an account that is created in an app can be deleted from it ([Apple](https://developer.apple.com/support/offering-account-deletion-in-your-app/), [Google](https://support.google.com/googleplay/android-developer/answer/13327111)). The row comes with the launch (SWR-APP-125), and until then the PO handles such requests (STK-053).
- A row with a drawing of its own is found faster than a row of words, and a page with drawings on only some rows makes people miss the others ([Baymard](https://baymard.com/research-articles/use-icons-in-the-account-dashboard), read on 2026-12-25).
- What holds now stands under the name of the setting, and a page has at most 10 to 15 rows ([Android, Settings guidelines](https://source.android.com/docs/core/settings/settings-guidelines), read on 2026-12-25).
- The stores have receipts of their own: a buyer finds them at [Apple](https://support.apple.com/en-euro/118212), and [Google](https://support.google.com/googlepay/answer/7644144) lets a buyer in the EEA download one with the VAT. From 1 March 2027 Google Play shows the developer in place of Google as the one who offers an app in the EEA ([Google](https://support.google.com/googleplay/android-developer/answer/17594752)). Read on 2026-12-25.
- The buyer has to get a confirmation of the agreement in a form that can be kept, which also says that the right of withdrawal is waived, and a way to withdraw in the app while the right holds ([lag 2005:59](https://lagen.nu/2005:59), 2 kap. 4 and 10 a §§, read on 2026-12-25).
- Expo Go loads no updates over the air. The app's own build does, and a development build lets the tester choose what the update server answers.

## Where it leads

- [02 Sign-in](../02-sign-in/README.md), from "Logga in".
- [10 Locks, the free version and Hela vägen](../10-access-and-purchase/README.md), from the row "Hela vägen".
- [01 Welcome tour](../01-welcome-tour/README.md), from "Se touren igen".

What the part does not have yet is in the list [Not in the app yet](../README.md#not-in-the-app-yet).
