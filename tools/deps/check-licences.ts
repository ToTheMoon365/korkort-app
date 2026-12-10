// CI check: fails when a package that ships in the learner app has a licence
// outside the allow-list in section 12 of the process handbook, or when test
// content or the preview of the drafts reaches the app's production bundles
// (test plan, section 5).
//
// Usage: node tools/deps/check-licences.ts
//
// Two kinds of packages reach the user's device: packages with code in the
// JavaScript bundles, and packages whose native code autolinking links into
// the app. The check bundles the app for Android and iOS with source maps to
// find the first kind, and asks Expo autolinking for the second. Build tools
// such as Metro and Babel stay on the build machine, and section 12 lets them
// use any open-source licence.
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { loadTestPackage } from '@kortklar/test-package';

import { readDevelopmentRelease } from '../content/development.ts';
import { previewReleaseFile } from '../content/preview.ts';

import { isRecord, isText } from './guards.ts';
import {
  findLicenceViolations,
  findUnusedExceptions,
  licenceOf,
  packageRoot,
  parseLicencePolicy,
  type Delivery,
  type ShippedPackage,
} from './licences.ts';
import { runNode } from './run.ts';
import {
  findPreviewContent,
  findTestContent,
  testContentIds,
  type Bundle,
} from './test-content.ts';

const appPackage = '@kortklar/learner';
const repoRoot = path.resolve(import.meta.dirname, '../..');
const appRoot = path.join(repoRoot, 'apps', 'learner');
const expoBin = path.join(appRoot, 'node_modules', 'expo', 'bin');
const policyFile = new URL('licence-allowlist.json', import.meta.url);

/** Package folders, with the ways their code reaches the device. */
const folders = new Map<string, Set<Delivery>>();
const addFolder = (folder: string, delivery: Delivery): void => {
  const deliveries = folders.get(folder) ?? new Set<Delivery>();
  deliveries.add(delivery);
  folders.set(folder, deliveries);
};

/** The app's production bundles for Android and iOS, with their source maps. */
const exportBundles = (): Bundle[] => {
  const outputDir = mkdtempSync(path.join(tmpdir(), 'kortklar-licences-'));
  try {
    const exportArgs = ['export', '--platform', 'android', '--platform', 'ios', '--source-maps'];
    try {
      runNode([path.join(expoBin, 'cli'), ...exportArgs, '--output-dir', outputDir], appRoot);
    } catch (error) {
      const output = (error as { stdout?: unknown }).stdout;
      throw new Error(`${appPackage} did not bundle:\n${String(output)}`, { cause: error });
    }
    return ['android', 'ios'].flatMap((platform) => {
      const bundleDir = path.join(outputDir, '_expo', 'static', 'js', platform);
      return readdirSync(bundleDir)
        .filter((name) => !name.endsWith('.map'))
        .map((file) => {
          const mapFile = `${file}.map`;
          const map: unknown = JSON.parse(readFileSync(path.join(bundleDir, mapFile), 'utf8'));
          if (!isRecord(map) || !Array.isArray(map.sources)) {
            throw new Error(`the source map ${mapFile} has no "sources" list`);
          }
          return {
            name: `${platform}/${file}`,
            code: readFileSync(path.join(bundleDir, file)),
            sources: (map.sources as unknown[]).filter(isText),
          };
        });
    });
  } finally {
    rmSync(outputDir, { recursive: true, force: true });
  }
};
const bundles = exportBundles();

// Packages with code in the JavaScript bundles. Metro writes the source paths
// relative to its server root, which is the repository root.
for (const source of bundles.flatMap(({ sources }) => sources)) {
  const root = packageRoot(source);
  if (root !== undefined) {
    // A path with a drive letter is already absolute.
    addFolder(/^[A-Za-z]:\//.test(root) ? root : path.join(repoRoot, root), 'JavaScript bundle');
  }
}

// Packages whose native code autolinking links into the app: Expo modules,
// and React Native libraries together with React Native itself.
const autolinking = (args: readonly string[]): Record<string, unknown> => {
  const output: unknown = JSON.parse(
    runNode([path.join(expoBin, 'autolinking'), ...args, '--json'], appRoot),
  );
  if (!isRecord(output)) {
    throw new Error(`expo-modules-autolinking ${args.join(' ')} did not print a JSON object`);
  }
  return output;
};
for (const platform of ['android', 'apple']) {
  for (const module of Object.values(autolinking(['search', '--platform', platform]))) {
    if (!isRecord(module) || !isText(module.path)) {
      throw new Error(`an Expo module for ${platform} has no "path"`);
    }
    addFolder(module.path, 'native code');
  }
}
for (const platform of ['android', 'ios']) {
  const config = autolinking(['react-native-config', '--platform', platform]);
  if (!isText(config.reactNativePath) || !isRecord(config.dependencies)) {
    throw new Error(
      `the React Native config for ${platform} has no "reactNativePath" or "dependencies"`,
    );
  }
  addFolder(config.reactNativePath, 'native code');
  for (const dependency of Object.values(config.dependencies)) {
    if (!isRecord(dependency) || !isText(dependency.root) || !isRecord(dependency.platforms)) {
      throw new Error(`a React Native library for ${platform} has no "root" or "platforms"`);
    }
    if (dependency.platforms[platform] != null) {
      addFolder(dependency.root, 'native code');
    }
  }
}

// One entry per package version, with its licence from its package.json.
const byVersion = new Map<string, ShippedPackage>();
for (const [folder, deliveries] of folders) {
  const manifest: unknown = JSON.parse(readFileSync(path.join(folder, 'package.json'), 'utf8'));
  if (!isRecord(manifest) || !isText(manifest.name) || !isText(manifest.version)) {
    throw new Error(`${path.join(folder, 'package.json')} has no "name" or "version"`);
  }
  const key = `${manifest.name}@${manifest.version}`;
  const known = byVersion.get(key)?.delivery ?? [];
  byVersion.set(key, {
    name: manifest.name,
    version: manifest.version,
    licence: licenceOf(manifest),
    delivery: [...new Set([...known, ...deliveries])].sort(),
  });
}
const shipped = [...byVersion.values()].sort((a, b) =>
  a.name === b.name ? a.version.localeCompare(b.version) : a.name.localeCompare(b.name),
);

// A format change in Expo's tools must not turn the check green by finding
// nothing, and React Native ships both ways in every app.
const reactNative = shipped.find((item) => item.name === 'react-native');
if (reactNative?.delivery.length !== 2) {
  throw new Error(
    'react-native was not found both in the bundles and among the native modules; ' +
      'the output of Expo export or autolinking may have changed',
  );
}

const policy = parseLicencePolicy(JSON.parse(readFileSync(policyFile, 'utf8')));
const violations = findLicenceViolations(shipped, policy);
const count = (delivery: Delivery): string =>
  String(shipped.filter((item) => item.delivery.includes(delivery)).length);
const summary =
  `${String(shipped.length)} packages ship in ${appPackage}: ${count('JavaScript bundle')} ` +
  `with code in the JavaScript bundles and ${count('native code')} with native code.`;

for (const exception of findUnusedExceptions(shipped, policy)) {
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
