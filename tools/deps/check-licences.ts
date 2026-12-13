// CI check: fails when a package that ships in the learner app or in the
// API's container has a licence outside the allow-list in section 12 of the
// process handbook, when the app's open-source notices do not match the
// packages that ship (SWR-APP-142), or when test content or the preview of
// the drafts reaches the app's production bundles (test plan, section 5).
//
// Usage: node tools/deps/check-licences.ts
//
// shipped.ts finds the packages that reach the user's device, and server.ts
// the production dependencies of the API. Build and development tools such
// as Metro, Babel and Vitest stay on the build machine, and section 12 lets
// them use any open-source licence.
import { existsSync, readFileSync } from 'node:fs';

import { loadTestPackage } from '@kortklar/test-package';

import { readDevelopmentRelease } from '../content/development.ts';
import { previewReleaseFile } from '../content/preview.ts';

import {
  findLicenceViolations,
  findUnusedExceptions,
  parseLicencePolicy,
  type Delivery,
} from './licences.ts';
import { formatNotices, noticesFile, noticesOf } from './notices.ts';
import { apiPackage, findShippedServer } from './server.ts';
import { appPackage, findShippedApp } from './shipped.ts';
import { findPreviewContent, findTestContent, testContentIds } from './test-content.ts';

const policyFile = new URL('licence-allowlist.json', import.meta.url);

const { packages: shipped, bundles } = findShippedApp();
const server = findShippedServer();

const policy = parseLicencePolicy(JSON.parse(readFileSync(policyFile, 'utf8')));
const violations = findLicenceViolations(shipped, policy);
const count = (delivery: Delivery): string =>
  String(shipped.filter((item) => item.delivery.includes(delivery)).length);
const summary =
  `${String(shipped.length)} packages ship in ${appPackage}: ${count('JavaScript bundle')} ` +
  `with code in the JavaScript bundles and ${count('native code')} with native code.`;

for (const exception of findUnusedExceptions([...shipped, ...server], policy)) {
  console.warn(
    `The licence exception for ${exception.name} (${exception.decision}) is no longer needed; ` +
      'remove it from tools/deps/licence-allowlist.json.',
  );
}
if (violations.length === 0) {
  console.log(`${summary} All have a licence on the allow-list.`);
} else {
  console.error(
    `${summary} These have a licence outside the allow-list (process handbook, section 12):`,
  );
  for (const item of violations) {
    console.error(`  ${item.name}@${item.version}: ${item.licence} (${item.delivery.join(', ')})`);
  }
  console.error(
    'Replace the package, or ask the PO for a decision and add an exception to ' +
      'tools/deps/licence-allowlist.json.',
  );
  process.exitCode = 1;
}

// The API's container installs its production dependencies (ADR-003), so
// they ship as well, though they never reach a device.
const serverViolations = findLicenceViolations(server, policy);
const serverSummary = `${String(server.length)} packages ship in the container of ${apiPackage}.`;
if (serverViolations.length === 0) {
  console.log(`${serverSummary} All have a licence on the allow-list.`);
} else {
  console.error(
    `${serverSummary} These have a licence outside the allow-list (process handbook, section 12):`,
  );
  for (const item of serverViolations) {
    console.error(`  ${item.name}@${item.version}: ${item.licence}`);
  }
  console.error(
    'Replace the package, or ask the PO for a decision and add an exception to ' +
      'tools/deps/licence-allowlist.json.',
  );
  process.exitCode = 1;
}

// The notices in the app's settings must name every shipped package with its
// licence text, and nothing else (SWR-APP-142).
const builtNotices = noticesOf(shipped);
for (const name of builtNotices.unused) {
  console.warn(
    `The licence text source of ${name} is no longer needed; remove it from tools/deps/licence-texts.json.`,
  );
}
if (builtNotices.problems.length > 0) {
  console.error('The open-source notices lack the licence text of these packages (SWR-APP-142):');
  for (const problem of builtNotices.problems) console.error(`  ${problem}`);
  process.exitCode = 1;
} else if (
  !existsSync(noticesFile) ||
  readFileSync(noticesFile, 'utf8') !== formatNotices(builtNotices.notices)
) {
  console.error(
    'The open-source notices in the app do not match the packages that ship. Run `pnpm notices`.',
  );
  process.exitCode = 1;
} else {
  console.log(
    `The open-source notices name all ${String(builtNotices.notices.length)} packages with their licence texts.`,
  );
}

// The bundles are production bundles, so the test package and the two
// releases that the development build carries must be missing from them.
const preview = readDevelopmentRelease(previewReleaseFile);
const developmentContent = [
  ...findTestContent(bundles, testContentIds(loadTestPackage())),
  ...findPreviewContent(bundles, preview === undefined ? [] : [preview.package.id]),
];
if (developmentContent.length > 0) {
  console.error(
    'Test content or the preview of the drafts is in the production bundles of the app (test plan, section 5):',
  );
  for (const finding of developmentContent) console.error(`  ${finding}`);
  console.error(
    'The app may load them only in a __DEV__ branch, as apps/learner/src/content/releases.ts does.',
  );
  process.exitCode = 1;
} else {
  console.log('Neither test content nor the preview of the drafts is in the bundles.');
}
