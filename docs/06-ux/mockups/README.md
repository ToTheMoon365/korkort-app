# UX mockups

These images show the design that the PO has reviewed. They are the reference for the work packages that build the screens in EP-021. The folder holds only final or nearly final designs, and no drafts. The app is the source of truth for every finished screen.

| File | What it shows | Reviewed by the PO |
|---|---|---|
| `design-language-board.png` | The design language: the colour roles, the type scale in Readex Pro, spacing, radii and the shared components (UXS-002, WP-054). Only this page of the board was approved. The page with the journeys was rejected. | 2026-12-15 |
| `launch-screen.png` | The launch screen at its last still frame: the brand mark under the wave, with the tagline (WP-053, D-132). | 2026-12-15 |
| `tour-all-pages.png` | The welcome tour after the launch screen, with all four pages side by side (WP-055, D-133). Each page has a label that names what it shows (WP-057). | 2026-12-18 |
| `tour-1-crossroads.png` | Page 1: a crossroads where every kind of vehicle meets, under the label Körkortsteori. | 2026-12-18 |
| `tour-2-question.png` | Page 2: a question, its right answer and the law behind it (se-b-q-0007, Trafikförordningen 3 kap. 14 §), with the label Scenariofrågor. | 2026-12-18 |
| `tour-3-coach.png` | Page 3: the learner asks the coach about the question, shown as one thread, with the label Skräddarsydd coach. The answer carries the AI label (SYS-035). | 2026-12-18 |
| `tour-4-packages.png` | Page 4: the six packages of D-129, each with its licence, with the label Allt i en app. Car B is available and the others are coming (D-036). Get started leads to the sign-in. | 2026-12-18 |
| `tour-packages-large.png` | The six package drawings at a large size. | 2026-12-15 |
| `sign-in-flow.png` | The sign-in, S02 and S03, in all their states. The first row is the way from the tour's last page when all goes well, and the second row has the other ways and the problems, each under the screen that it comes from. The status bar, the wave and the primary button stand where they stood on the tour. | 2026-12-17 |
| `sign-in-motion.png` | The motion of the sign-in, held at the times shown: the tour's page motion between the screens, the keyboard, a right code and a wrong code. | 2026-12-17 |
| `sign-in-code-states.png` | S03 as built (WP-058, D-138): at rest with the wait for a new code, typing with the number keyboard, a wrong code, a blocked code with the button that sends a new code, and the right code. | 2026-12-18 |
| `new-learner-flow-v1.png` | The first version of S31, getting to know a new learner, right after the first sign-in of a new account: a welcome, five optional questions and an end, with the learner's card filling in beside the title. The second row has the other ways: an existing account, answering later, leaving halfway, a test that is not booked, and the new personal data. | 2026-12-18 |
| `new-learner-flow-v2.png` | The second version of S31, which the PO chose: a thin ring round the learner's card shows how far the learner has come. It fills a fifth for each question and is full on the last, and the row under the button says which question it is, where the first version has dots. The rest is as in the first version. | 2026-12-18 |

The images of the launch screen and the tour are screenshots of the app in Swedish. They show the screen of an iPhone 15, 393 × 852 dp, at twice its size, and were taken in an Android emulator with the status bar in demo mode. The PO approved the tour on a phone on 2026-12-16, and its labels, texts and titles on 2026-12-18 (WP-057, D-136). The screenshots of 2026-12-16 replaced the drawings of the tour that the PO had approved on 2026-12-15 (D-133), and those of 2026-12-18 replace the screenshots of 2026-12-16. Git keeps the older images in its history, for example `git show f5d91f0:docs/06-ux/mockups/tour-all-pages.png` for the drawings and `git show 32b28e0:docs/06-ux/mockups/tour-all-pages.png` for the first screenshots. The images of the sign-in are drawings in Swedish of the same screen, apart from the tour's last page, which is its screenshot of 2026-12-18. The UX specification lists the changes to S02 and S03 that the PO settled on the phone after these drawings. `sign-in-code-states.png` shows S03 with those changes, in screenshots taken in the same way as those of the tour, with the test server of D-137. The sheet of the new learner is a drawing in Swedish of the same screen, apart from S03, which is the fifth phone of `sign-in-code-states.png`.

Every picture is drawn for Kortklar, and none is taken from a third party.

## Sources

The folder `src` holds the HTML and JavaScript that draw the pictures:

- `src/welcome/tour-common.js` holds the shared parts of the tour's drawings: the wave, the texts, the footer and the coach's avatar.
- `src/welcome/scene.js` and `src/welcome/vehicles.js` draw the crossroads in isometric projection.
- `src/welcome/packages.js` draws the six package vehicles from the side, and `src/welcome/paket-showroom.html` shows them at a large size.
- `src/ux` holds the brand paths in `brand.js`, the icons in `icons.js` and the board of the design language in `board.html`.
- `src/sign-in/signin.js` draws the sign-in in every state and every frame of its motion, with the wave as the app's `BrandWave` draws it. `flow.html` and `motion.html` lay out the two sheets. `play.html` plays the motion in a browser in a loop: `?clip=wrong` plays a wrong code, and `?t=8400` holds the frame at 8400 ms.
- `src/new-learner/learner.js` draws S31, getting to know a new learner, in each of its states with the pieces of `src/sign-in/signin.js` and the packages of `src/welcome/packages.js`. It draws the pictures that a learner can choose, in the style of the coach's avatar, and the learner's card, the licence card of the brand mark, which fills in as the learner answers. `flow.html` lays out the sheet, which starts from the fifth phone of `sign-in-code-states.png`, the right code of S03 as built. Opened as it is, it draws the first version; `flow.html?progress=ring` draws the second. `node export-avatars.cjs` in `src/new-learner` writes its eight pictures for the app as SVG text in `apps/learner/src/newLearner/avatars.ts`. Run it again, and then Prettier on that file, after a picture changes.
- `src/sign-in/code-picture.svg` is a picture of the sign-in with a code: a padlock with a code field, a shield and an envelope. It was drawn on 2026-12-17 for the room under the form of S02, and the PO parked it the same day for a later screen, such as S03. Its comment gives its colours and its motion.

To render a page, open it in Chrome. A headless Chrome can also save it as an image. Its own profile keeps it apart from a Chrome that is already open, and the time budget lets the font load first:

```sh
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --user-data-dir="$(mktemp -d)" \
  --hide-scrollbars --virtual-time-budget=3000 --force-device-scale-factor=2 --window-size=1100,480 \
  --screenshot=tour-packages-large.png "file://$PWD/src/welcome/paket-showroom.html"
```

The pages load Readex Pro from the learner app's dependency `@expo-google-fonts/readex-pro`, so run `pnpm install` first. The font is under the SIL Open Font License 1.1.

The icons in `src/ux/icons.js` are Lucide icons, taken from `lucide-react-native` as in the app, under the ISC licence and, for the icons that come from Feather, the MIT licence. The file starts with both. To write it again from the installed package, run `node icons.cjs` in `src/ux`.

The app shows the tour from the same drawings (WP-055, D-133). `node export-art.cjs` in `src/welcome` writes them for the app: the six vehicles and the coach's avatar as SVG text in `apps/learner/src/welcome/art.ts`, and the crossroads as `apps/learner/assets/welcome/crossroads.webp`, at three times its width of 410 dp. The crossroads goes as a picture because its vehicles take about 1 MB of SVG text, too much for a phone to parse. The script needs Google Chrome and `cwebp`, which Homebrew installs with `brew install webp`. Run it again after a drawing of the tour changes.

ESLint, Prettier and knip skip the folder, because these are drawings and not code of the product.
