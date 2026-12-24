// Builds the two releases that the development build of the learner app
// installs: the release of the test package (WP-006) and the preview of the
// car B drafts in content/se-b (WP-045). Run it after a change to either.
//
// Usage: node tools/content/dev-release.ts
//
// The release of the test package builds on top of the release that the app
// has, so a changed item needs a new version number (SWR-CMS-033). The
// preview shows the drafts as they are, so they need no new version number.
// Each file is written only when its content changed, with the next number,
// so that a device that holds the older one installs the new one. Next to
// each release, it writes the SVG text of the release's images (ADR-011)
// when that changed. It exits with 1 when the test package or the car B
// folder has problems.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

import { formatProblem } from '@teoriproffs/content-schema';
import { testPackageFolder } from '@teoriproffs/test-package';

import {
  developmentReleaseFile,
  nextDevelopmentRelease,
  readDevelopmentRelease,
  type NextDevelopmentRelease,
} from './development.ts';
import { bundledImages, imagesFileOf, imagesFileText } from './images.ts';
import { nextPreviewRelease, previewPackageFolder, previewReleaseFile } from './preview.ts';

const builtAt = new Date().toISOString();
const builds: {
  name: string;
  source: string;
  folder: string;
  file: string;
  next: NextDevelopmentRelease;
}[] = [
  {
    name: 'the test package',
    source: 'the test package',
    folder: testPackageFolder,
    file: developmentReleaseFile,
    next: nextDevelopmentRelease({ previous: readDevelopmentRelease(), builtAt }),
  },
  {
    name: 'the preview of content/se-b',
    source: 'content/se-b',
    folder: previewPackageFolder,
    file: previewReleaseFile,
    next: nextPreviewRelease({ previous: readDevelopmentRelease(previewReleaseFile), builtAt }),
  },
];

for (const { name, source, folder, file, next } of builds) {
  const { release } = next;
  const shown = path.relative(process.cwd(), file);
  if (release === undefined) {
    console.error(`The release of ${name} has ${String(next.problems.length)} problem(s):`);
    for (const problem of next.problems) console.error(`- ${formatProblem(problem)}`);
    process.exitCode = 1;
  } else if (next.changed) {
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, `${JSON.stringify(release, null, 2)}\n`);
    console.log(`Wrote release ${String(release.number)} of ${name} to ${shown}.`);
  } else {
    console.log(
      `${shown} holds release ${String(release.number)}, which has the content of ${source}. ` +
        'Nothing was written.',
    );
  }
  if (release !== undefined) writeImages(name, release, folder, file);
}

/** Writes the images of a release next to it, when they changed (ADR-011). */
function writeImages(
  name: string,
  release: NonNullable<NextDevelopmentRelease['release']>,
  folder: string,
  releaseFile: string,
): void {
  const { images, problems } = bundledImages(release, folder);
  if (problems.length > 0) {
    console.error(`The images of ${name} have ${String(problems.length)} problem(s):`);
    for (const problem of problems) console.error(`- ${problem}`);
    process.exitCode = 1;
    return;
  }
  const file = imagesFileOf(releaseFile);
  const text = imagesFileText(images);
  const shown = path.relative(process.cwd(), file);
  if (existsSync(file) && readFileSync(file, 'utf8') === text) {
    console.log(`${shown} holds the images of ${name}. Nothing was written.`);
    return;
  }
  writeFileSync(file, text);
  console.log(
    `Wrote the ${String(Object.keys(images.images).length)} images of ${name} to ${shown}.`,
  );
}
