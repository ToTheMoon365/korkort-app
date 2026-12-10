// Builds the release of the test package that the development build of the
// learner app installs (WP-006). Run it after a change to the test package.
//
// Usage: node tools/content/dev-release.ts
//
// It builds on top of the release that the app has, so a changed item needs a
// new version number (SWR-CMS-033). It writes the release only when the
// content changed, with the next number, so that a device that holds the
// older release installs the new one. It exits with 1 when the test package
// has problems.
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';

import { formatProblem } from '@kortklar/content-schema';

import {
  developmentReleaseFile,
  nextDevelopmentRelease,
  readDevelopmentRelease,
} from './development.ts';

const next = nextDevelopmentRelease({
  previous: readDevelopmentRelease(),
  builtAt: new Date().toISOString(),
});
const { release } = next;
if (release === undefined) {
  console.error(`The test package has ${String(next.problems.length)} problem(s):`);
  for (const problem of next.problems) console.error(`- ${formatProblem(problem)}`);
  process.exit(1);
}

const file = path.relative(process.cwd(), developmentReleaseFile);
if (next.changed) {
  mkdirSync(path.dirname(developmentReleaseFile), { recursive: true });
  writeFileSync(developmentReleaseFile, `${JSON.stringify(release, null, 2)}\n`);
  console.log(`Wrote release ${String(release.number)} of the test package to ${file}.`);
} else {
  console.log(
    `${file} holds release ${String(release.number)}, which has the content of the test package. ` +
      'Nothing was written.',
  );
}
