// CI check: fails when the learner app's dependency tree contains a package
// from the deny list of advertising and tracking libraries (SWR-APP-140).
//
// Usage: node tools/deps/check-trackers.ts [--tree <file>]
// Without --tree, it asks pnpm for the app's tree. With --tree, it reads the
// output of `pnpm list --json --depth Infinity` from a file.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';

import { runPnpm } from './run.ts';
import { findTrackers, parseDenylist, type ProjectNode } from './trackers.ts';

const appPackage = '@teoriproffs/learner';
const denylistFile = new URL('tracker-denylist.json', import.meta.url);
const repoRoot = path.resolve(import.meta.dirname, '../..');

const { values } = parseArgs({ options: { tree: { type: 'string' } } });
const listing =
  values.tree === undefined
    ? runPnpm(['list', '--filter', appPackage, '--depth', 'Infinity', '--json'], repoRoot)
    : readFileSync(values.tree, 'utf8');

const projects = JSON.parse(listing) as ProjectNode[];
const project = projects.find((candidate) => candidate.name === appPackage);
if (project === undefined) {
  console.error(`${appPackage} is not in the dependency listing.`);
  process.exit(2);
}

const denylist = parseDenylist(JSON.parse(readFileSync(denylistFile, 'utf8')));
const findings = findTrackers(project, denylist);

if (findings.length === 0) {
  console.log(
    `No advertising or tracking libraries in ${appPackage} (${String(denylist.length)} deny list entries checked).`,
  );
} else {
  console.error(`Advertising or tracking libraries found in ${appPackage} (SWR-APP-140):`);
  for (const finding of findings) {
    console.error(`  ${finding.name}@${finding.version}: ${finding.reason}`);
    console.error(`    via ${finding.path.join(' > ')}`);
  }
  process.exitCode = 1;
}
