# @teoriproffs/test-package

The synthetic test package of the [test plan](../../docs/05-test/test-plan.md), section 5, for the tests of every subsystem. It is written only for testing and never shipped.

- `content/` is a content folder in the format of [@teoriproffs/content-schema](../content-schema/README.md). It has 3 test areas, each with 30 questions, 15 knowledge points and 2 theory sections, and 12 road signs in 3 road sign categories of 6, 4 and 2 signs. The last category has too few signs for road sign practice to take all three wrong choices from it. Every item is approved and has all four languages.
- The questions cover 2 to 5 options, an image that is needed to answer, image options and one video.
- The exam format has 12 questions, 4 per test area, of which 10 are scored. The pass mark is 8, the time limit 10 minutes and the extended limits 15 and 18 minutes.
- The free tier (WP-085) has 5 practice questions and a fixed exam of 10 other questions, 4, 3 and 3 from the three test areas, with the numbers of the car B free exam: a pass mark of 8, a time limit of 7 minutes and extended limits of 11 and 13 minutes. The questions were drawn at random, with the two road sign questions in the mix: question 2 of test area 2 is a practice question, and question 1 is in the exam.
- The moments (WP-124) are 3 per test area, each with 5 of the test area's 15 knowledge points. Their places in the plan alternate between the test areas. The course plan, Testkursplanen (2026:2), has 10 goals: one for each moment, and one more that the first moment also covers, with a dash under its point.
- The traffic situations (WP-102) are the nine crossings of the approved design (D-213), with every light, weather and sign that the simulator draws. The rules of the road decide their order, so they cite the real Trafikförordningen, in 4 provision files with its official wording. They come from [src/traffic.ts](src/traffic.ts).
- The other texts are synthetic and cite a fictional statute, Testförordningen (2026:1). The 57 sections that the items cite each have a provision file with a synthetic wording, so the test package builds a complete release.

```ts
import { loadTestPackage } from '@teoriproffs/test-package';

const { definition, questions, roadSigns, situations, provisions } = loadTestPackage();
```

`loadTestPackage` reads every file through the content checks and throws with every problem if one fails.

## Changing the test package

The files come from [src/content.ts](src/content.ts) and [src/traffic.ts](src/traffic.ts). Change the generator, not the files, and run:

```sh
pnpm --filter @teoriproffs/test-package generate
```

A test fails when the files differ from what the generator writes.

The development build of the learner app installs a release of the test package from `apps/learner/src/dev/test-release.json`. After a change to the test package, build that release again:

```sh
pnpm content:dev-release
```

It builds on top of the release in the app, as the content build does on top of the archive, so a changed item needs a new version number (SWR-CMS-033), and the release gets the next number, so that a device with the older release installs the new one. A test fails when the release in the app differs from the test package. The release never reaches a production build: the app loads it only when `__DEV__` is true, and `pnpm check:licences` fails when a production bundle contains an ID of a test item. The same command also builds the preview of the car B content, which the development build installs as well ([content/README.md](../../content/README.md)).

The video `content/media/test-video.mp4` is binary, so the generator keeps it but does not write it. It was made with this command:

```sh
ffmpeg -f lavfi -i "color=c=0x1f6feb:s=64x64:d=1:r=10" -c:v libx264 -pix_fmt yuv420p \
  -movflags +faststart -an -map_metadata -1 -fflags +bitexact -flags:v +bitexact \
  content/media/test-video.mp4
```

The Somali audio files are not here yet. They come with the audio build of SWR-CMS-016, which no work package covers yet. It belongs to EP-009, Languages, read-aloud and accessibility.
