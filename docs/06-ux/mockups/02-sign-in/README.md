# Sign-in: the images

The sign-in with an email code, as the app shows it: S02 with the terms of S04, and S03. Both screens are built and designed (WP-057, WP-058).

| File | What it shows | Reviewed by the PO |
|---|---|---|
| `s02-sign-in.png` | S02 as it opens from the welcome tour: the round back button on the wave, the sent letter beside the title, the email field, the acceptance of the terms with its two links, "Skicka kod" where the tour's "Kom igång" stood, and "Prova gratis utan konto" (SWR-APP-081, SWR-APP-082, SWR-APP-153, D-135). | 2026-12-20 |
| `s02-sign-in-errors.png` | "Skicka kod" with an empty form: each error stands in words at its field, and nothing is sent. | 2026-12-20 |
| `s02-sign-in-typing.png` | The address written and the terms accepted, with the letter keyboard open and the button above it. | 2026-12-20 |
| `s03-code.png` | S03 at rest with the number keyboard: the open envelope with the code as six stars where S02's letter stands, the six cells, the timer of the code, "Logga in" and the advice to look in the spam folder (D-138). | 2026-12-20 |
| `s03-code-wrong.png` | A wrong code: the cells turn red, the line under them says what to do, and "Skicka ny kod" can send a new code at once. "Ändra adress" stands at the bottom. | 2026-12-20 |
| `s03-code-right.png` | The right code of an account that exists: the cells turn green, and the learner is greeted by the chosen name, "Välkommen tillbaka, Amina." (SWR-APP-156). A new account sees "Du är inloggad." and then S31. | 2026-12-20 |

[The screen flow](../../../03-system/flowcharts/02-sign-in/screen-flow.drawio.svg) shows these screens in the order that the learner meets them, with the buttons that lead on, and [the flowchart](../../../03-system/flowcharts/02-sign-in/flowchart.drawio.svg) shows every message and problem.

The images are screenshots of the app in Swedish, taken on 2026-12-20 in the Android emulator with the status bar in demo mode, on the screen of a Pixel 9 Pro XL, 448 × 997 dp, at twice its size. The PO approved them on 2026-12-20. The development build answered the sign-in with its test server (D-137), and the address `amina@exempel.se` is made up. They replace the drawings of the sign-in that the PO approved on 2026-12-17 and 2026-12-18 (D-135, D-138), which git keeps in its history, for example `git show 2138fb1:docs/06-ux/mockups/sign-in-flow.png`.
