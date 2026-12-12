// Writes the open-source notices of the learner app, which its settings show
// (SWR-APP-142, D-107), to apps/learner/src/legal/open-source.json.
//
// Usage: node tools/deps/write-notices.ts, or pnpm notices
//
// Run it after a change of the app's dependencies. The licence check in CI
// fails when the file differs from what this writes, or when a shipped
// package has no licence text.
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';

import { formatNotices, noticesFile, noticesOf } from './notices.ts';
import { findShippedApp } from './shipped.ts';

const { packages } = findShippedApp();
const { notices, problems, unused } = noticesOf(packages);
for (const name of unused) {
  console.warn(
    `The licence text source of ${name} is no longer needed; remove it from tools/deps/licence-texts.json.`,
  );
}
if (problems.length > 0) {
  console.error('These shipped packages have no licence text:');
  for (const problem of problems) console.error(`  ${problem}`);
  process.exitCode = 1;
} else {
  mkdirSync(path.dirname(noticesFile), { recursive: true });
  writeFileSync(noticesFile, formatNotices(notices));
  console.log(
    `Wrote the notices of ${String(notices.length)} packages to ${path.relative(process.cwd(), noticesFile)}.`,
  );
}
