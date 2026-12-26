# UX mockups

These images show the design that the PO has reviewed. They are the reference for the work packages that build the screens in EP-021. The folder holds only final or nearly final designs, and no drafts. The app is the source of truth for every finished screen.

## One folder for each part of the app

The images stand in one folder for each part of the app, numbered in the order that a learner meets the parts, as the flowcharts in [docs/03-system/flowcharts](../../03-system/flowcharts/README.md) do. A part gets its folder when its screens have their design in the app. Most other screens are still plain versions for testing the functions, so they have no images yet. Home has drawings of its proposed design in `04-home`, on the branch of WP-060, until screenshots of the built screen replace them. The screenshots of the sign-in and of S31 replaced their drawings on 2026-12-20 (D-143), and git keeps the drawings in its history, for example `git show 2138fb1:docs/06-ux/mockups/sign-in-flow.png`.

| Part | Screens | Images | Flowchart and screens |
|---|---|---|---|
| Welcome tour | S29, S30 | [01-welcome-tour](01-welcome-tour/README.md) | [01-welcome-tour](../../03-system/flowcharts/01-welcome-tour/README.md) |
| Sign-in | S02, S03, S04 | [02-sign-in](02-sign-in/README.md) | [02-sign-in](../../03-system/flowcharts/02-sign-in/README.md) |
| Getting to know a new learner | S31 | [03-new-learner](03-new-learner/README.md) | [03-new-learner](../../03-system/flowcharts/03-new-learner/README.md) |
| Home, Din plan and Boken | S01, S32, S39 to S41 | [04-home](04-home/README.md) | [04-home](../../03-system/flowcharts/04-home/README.md) |
| Practice | S43, S07 to S10, S17, S20 and S44 | [05-practice](05-practice/README.md) | [05-practice](../../03-system/flowcharts/05-practice/README.md) |
| The exam | S33 and S11 to S15 | [06-exam](06-exam/README.md) | [06-exam](../../03-system/flowcharts/06-exam/README.md) |
| Road signs | S18, S46, S47, S19 and S44 | [07-road-signs](07-road-signs/README.md) | [07-road-signs](../../03-system/flowcharts/07-road-signs/README.md) |
| Framsteg | S16 and S48 | [08-progress](08-progress/README.md) | [08-progress](../../03-system/flowcharts/08-progress/README.md) |
| Locks, the free version and Hela vägen | C52, C53, S28 and S49 | [10-access-and-purchase](10-access-and-purchase/README.md) | [10-access-and-purchase](../../03-system/flowcharts/10-access-and-purchase/README.md) |
| Settings, and the settings of a tester | S24 to S27, S50 and S51 | [11-settings](11-settings/README.md) | [11-settings](../../03-system/flowcharts/11-settings/README.md) |
| Simulator | S34, S36, and S44 after a round | [13-simulator](13-simulator/README.md) | [13-simulator](../../03-system/flowcharts/13-simulator/README.md) |

## An image without a folder

| File | What it shows | Reviewed by the PO |
|---|---|---|
| `design-language-board.png` | The design language: the colour roles, the type scale in Readex Pro, spacing, radii and the shared components (UXS-002, WP-054). Only this page of the board was approved. The page with the journeys was rejected. | 2026-12-15 |

Every picture is drawn for Teoriproffs, and none is taken from a third party.

## Sources

The folder `src` holds the HTML and JavaScript that draw the pictures:

- `src/welcome/tour-common.js` holds the shared parts of the tour's drawings: the wave, the texts, the footer and the coach's avatar.
- `src/welcome/scene.js` and `src/welcome/vehicles.js` draw the crossroads in isometric projection.
- `src/welcome/packages.js` draws the six package vehicles from the side, and `src/welcome/paket-showroom.html` shows them at a large size.
- `src/ux` holds the brand paths in `brand.js`, the icons in `icons.js` and the board of the design language in `board.html`.
- `src/sign-in/signin.js` draws the sign-in in every state and every frame of its motion, with the wave as the app's `BrandWave` draws it. `flow.html` and `motion.html` lay out the two sheets `sign-in-flow.png` and `sign-in-motion.png`, which git keeps since the screenshots replaced them. `play.html` plays the motion in a browser in a loop: `?clip=wrong` plays a wrong code, and `?t=8400` holds the frame at 8400 ms.
- `src/new-learner/learner.js` draws S31, getting to know a new learner, in each of its states with the pieces of `src/sign-in/signin.js` and the packages of `src/welcome/packages.js`. It draws the pictures that a learner can choose, in the style of the coach's avatar, and the learner's card, the licence card of the brand mark, which fills in as the learner answers. `flow.html` lays out the sheet, which starts from the fifth phone of `sign-in-code-states.png`, the right code of S03 as built. That picture is in git's history only, so restore it first, with `git show 2138fb1:docs/06-ux/mockups/sign-in-code-states.png > sign-in-code-states.png` in this folder, to draw the sheet again. Opened as it is, it draws the first version; `flow.html?progress=ring` draws the second. `node export-avatars.cjs` in `src/new-learner` writes its eight pictures for the app as SVG text in `apps/learner/src/newLearner/avatars.ts`. Run it again, and then Prettier on that file, after a picture changes.
- `src/home/home.js` draws Home (S01) as WP-060 proposes it, with the pieces of `src/sign-in/signin.js` and the card and ring of `src/new-learner/learner.js`, whose card now also draws the licence's vehicle as the built card does (D-141). `sheet.html?view=learners`, `sheet.html?view=moments`, `sheet.html?view=drive` and `sheet.html?view=first` lay out the four sheets in `04-home`.
- `src/home/practice.js` draws S43 Övning and the screens of a session with the pieces of Home, Teorikunskap and Din plan. `src/home/sheet.html?view=practice` and `?view=practiceflow` lay out their sheets in `05-practice`.
- `src/home/exam.js` draws S33 Prov and the screens of an exam in the same way, and `src/home/boost.js` what they give the pages already built. `src/home/sheet.html?view=exam`, `?view=examflow`, `?view=examleft` and `?view=boost` lay out their sheets in `06-exam`.
- `src/home/signs.js` draws S18 Vägmärken with its group, its sign and its round in the same way, with the pictures of `content/se-b/media`. `src/home/sheet.html?view=signs` and `?view=signsflow` lay out their sheets in `07-road-signs`.
- `src/home/progress.js` draws S16 Framsteg with a test area in its sheet (S48) in the same way. `src/home/sheet.html?view=progress` and `?view=progressflow` lay out their sheets in `08-progress`.
- `src/home/way.js` draws Hela vägen, S28 with the purchase, S49 and the pages after the official test, in the same way. `src/home/sheet.html?view=way`, `?view=waybuy`, `?view=waytest` and `?view=waylocks` lay out their sheets in `10-access-and-purchase`.
- `src/home/settings.js` draws the settings, S24 to S27, the receipts (S51) and the settings of a tester (S50) in the same way. `src/home/sheet.html?view=settings`, `?view=settingschoices`, `?view=settingsaccount`, `?view=settingsreceipt` and `?view=tester` lay out their sheets in `11-settings`.
- `src/simulator` is the playable simulator (WP-102, #253), to see and feel before anything is built (D-209). It shows the world in 3D, with its page S34, the situations of S36 in rounds of five, a real place, three views, light and weather. It is the design that `13-simulator` shows. `zsh build.sh <folder>` makes the models from `kit`, fetches three and meshoptimizer from npm, and lays out a page that a phone on the same network can open.
  - **The page.** `home.js` and `home.css` draw S34, and `cards.js` has its situations, its words, its made-up learners and where the camera stands for each picture. `cards` has the still pictures that `tools/cards.mjs` takes, which show until the world is built. `play.js` is the player: it opens the card, asks, explains and lets the learner drive. `words.js` has the parts of its sheet, `marks.js` what it draws on the road, `round.js` a round of five and `end.js` the end of it (S44), with the styles in `scene.css`. The page has ready-made answers to its questions and calls no AI.
  - **The rules.** `scenes.js` describes the situations, `rules.js` works out who drives first in a crossing and why, `places.js` makes a place from its measures, `traffic.js` moves everyone by the rules and judges what the learner does, and `flow.js` makes the traffic that the learner drives in, another one for each seed. These five draw nothing, so that a test can run them. `world.js` and the other files draw what they say.
  - **The real place.** `danska-vagen.js` is a roundabout in Gothenburg, which `tools/place.mjs` made from map data (© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), under the Open Database License). The roads, crossings, paths, bus stops, trees, lamps, parking spaces and outlines of the houses come from the map, and the height and the colour of the houses are made up.
  - **The tools.** `node tools/check.mjs` runs every scene that is written down, without a picture. `node tools/lessons.mjs` takes hundreds of lessons with the teacher in a minute: who drives by the book must hear no remark, and who makes a mistake must hear about that one. `node tools/provisions.mjs <file>` writes the wording of the provisions that the scenes cite, from `content/se-b`, and `build.sh` calls it. `node tools/walk.mjs <address> <folder>` walks through the page as a learner does and saves the pictures, `node tools/states.mjs <address> <folder>` makes the sheets of `13-simulator`, `node tools/weigh.mjs <address>` measures what the card and each scene cost to draw, and `node tools/film.mjs <address> <folder> <chapter>` draws the pictures of a film.
  - **Its first idea**, with a renderer of its own, is in git's history (`2d42daa`).
- `src/sign-in/code-picture.svg` is a picture of the sign-in with a code: a padlock with a code field, a shield and an envelope. It was drawn on 2026-12-17 for the room under the form of S02, and the PO parked it the same day for a later screen, such as S03. Its comment gives its colours and its motion.

To render a page, open it in Chrome. A headless Chrome can also save it as an image. Its own profile keeps it apart from a Chrome that is already open, and the time budget lets the font load first:

```sh
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --user-data-dir="$(mktemp -d)" \
  --hide-scrollbars --virtual-time-budget=3000 --force-device-scale-factor=2 --window-size=1100,480 \
  --screenshot=01-welcome-tour/s30-tour-packages-large.png "file://$PWD/src/welcome/paket-showroom.html"
```

A film of a motion comes from its frames. `?view=wayframes` lays out 16 of them at a time, eight in a row, and ffmpeg takes them apart again (`brew install ffmpeg`):

```sh
frames="$(mktemp -d)"
for i in $(seq 0 29); do
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --user-data-dir="$(mktemp -d)" \
    --hide-scrollbars --virtual-time-budget=3000 --force-device-scale-factor=2 --window-size=3144,1704 \
    --screenshot="$frames/$i.png" "file://$PWD/src/home/sheet.html?view=wayframes&from=$((i * 16))&to=$((i * 16 + 16))"
done
ffmpeg -framerate 30/16 -i "$frames/%d.png" -vf untile=8x2 -c:v libx264 -crf 20 -pix_fmt yuv420p -movflags +faststart \
  10-access-and-purchase/hela-vagen-purchase.mp4
```

The pages load Readex Pro from the learner app's dependency `@expo-google-fonts/readex-pro`, so run `pnpm install` first. The font is under the SIL Open Font License 1.1.

The icons in `src/ux/icons.js` are Lucide icons, taken from `lucide-react-native` as in the app, under the ISC licence and, for the icons that come from Feather, the MIT licence. The file starts with both. To write it again from the installed package, run `node icons.cjs` in `src/ux`.

The app shows the tour from the same drawings (WP-055, D-133). `node export-art.cjs` in `src/welcome` writes them for the app: the six vehicles and the coach's avatar as SVG text in `apps/learner/src/welcome/art.ts`, and the crossroads as `apps/learner/assets/welcome/crossroads.webp`, at three times its width of 410 dp. The crossroads goes as a picture because its vehicles take about 1 MB of SVG text, too much for a phone to parse. The script needs Google Chrome and `cwebp`, which Homebrew installs with `brew install webp`. Run it again after a drawing of the tour changes.

Comments in the app's code that give the source of a size or a colour still name these drawings, such as `new-learner-flow-v2.png`. Git keeps them, as above.

ESLint, Prettier and knip skip the folder, because these are drawings and not code of the product.
