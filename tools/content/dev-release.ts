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
// so that a device that holds the older one installs the new one. It exits
// with 1 when the test package or the car B folder has problems.
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';

import { formatProblem } from '@kortklar/content-schema';

import {
  developmentReleaseFile,
  nextDevelopmentRelease,
  readDevelopmentRelease,
  type NextDevelopmentRelease,
} from './development.ts';
import { nextPreviewRelease, previewReleaseFile } from './preview.ts';

const builtAt = new Date().toISOString();
const builds: { name: string; source: string; file: string; next: NextDevelopmentRelease }[] = [
  {
    name: 'the test package',
    source: 'the test package',
    file: developmentReleaseFile,
    next: nextDevelopmentRelease({ previous: readDevelopmentRelease(), builtAt }),
  },
  {
    name: 'the preview of content/se-b',
    source: 'content/se-b',
    file: previewReleaseFile,
    next: nextPreviewRelease({ previous: readDevelopmentRelease(previewReleaseFile), builtAt }),
  },
];

for (const { name, source, file, next } of builds) {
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
}
