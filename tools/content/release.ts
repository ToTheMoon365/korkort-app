// Builds the next content release of a package (WP-003).
//
// Usage: node tools/content/release.ts <package-folder> --archive <folder> [--seed <n>] [--check]
//
// It runs the content checks on every file of the package, builds the release
// on top of the newest release in the archive, and lists the review sample of
// the new and changed items with its seed (SWR-CMS-031). With --check it
// writes nothing. Otherwise it adds the release to the archive. It exits with
// 1 when the content has problems and with 2 when the call is wrong.
import { randomInt } from 'node:crypto';
import { parseArgs } from 'node:util';

import { formatProblem } from '@teoriproffs/content-schema';

import { prepareRelease, writeRelease } from './archive.ts';

const usage =
  'Usage: node tools/content/release.ts <package-folder> --archive <folder> [--seed <n>] [--check]';

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    archive: { type: 'string' },
    seed: { type: 'string' },
    check: { type: 'boolean', default: false },
  },
});
const [packageFolder] = positionals;
const seed = values.seed === undefined ? randomInt(2 ** 31) : Number(values.seed);
if (
  packageFolder === undefined ||
  values.archive === undefined ||
  !Number.isSafeInteger(seed) ||
  seed < 0
) {
  console.error(usage);
  process.exit(2);
}

const prepared = prepareRelease({
  packageFolder,
  archiveFolder: values.archive,
  builtAt: new Date().toISOString(),
  seed,
});
const { release } = prepared;
if (release === undefined) {
  console.error(`The content has ${String(prepared.problems.length)} problem(s):`);
  for (const problem of prepared.problems) console.error(`- ${formatProblem(problem)}`);
  process.exit(1);
}

console.log(
  `Release ${String(release.number)} of package ${release.package.id}: ` +
    `${String(release.questions.length)} questions, ${String(release.roadSigns.length)} road signs, ` +
    `${String(release.theorySections.length)} theory sections, ${String(release.moments.length)} moments, ` +
    `${String(release.lessons.length)} lessons, ${String(release.situations.length)} situations ` +
    `and ${String(release.provisions.length)} provisions.`,
);
console.log(
  `Review sample with seed ${String(seed)}: ${String(prepared.sample.length)} of ` +
    `${String(prepared.newOrChanged.length)} new or changed items.`,
);
for (const key of prepared.sample) console.log(`- ${key}`);
if (values.check) console.log('Checked only. Nothing was written.');
else console.log(`Wrote ${writeRelease(release, packageFolder, values.archive)}.`);
