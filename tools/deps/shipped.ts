// The packages that ship in the learner app. The licence check and the
// open-source notices of the app both start from this list.
//
// Two kinds of packages reach the user's device: packages with code in the
// JavaScript bundles, and packages whose native code autolinking links into
// the app. The app is bundled for Android and iOS with source maps to find
// the first kind, and Expo autolinking names the second. Build tools such as
// Metro and Babel stay on the build machine.
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { isRecord, isText } from './guards.ts';
import { licenceOf, packageRoot, type Delivery, type ShippedPackage } from './licences.ts';
import { runNode } from './run.ts';
import type { Bundle } from './test-content.ts';

export const appPackage = '@teoriproffs/learner';
const repoRoot = path.resolve(import.meta.dirname, '../..');
const appRoot = path.join(repoRoot, 'apps', 'learner');
const expoBin = path.join(appRoot, 'node_modules', 'expo', 'bin');

/** A shipped package, with the folder that holds the version that ships. */
export interface FoundPackage extends ShippedPackage {
  readonly folder: string;
  /** The repository that its package.json names, as `host/owner/name`, if it names one. */
  readonly repository?: string;
}

export interface ShippedApp {
  /** One entry per package version, in the order of name and version. */
  readonly packages: readonly FoundPackage[];
  /** The production bundles for Android and iOS. */
  readonly bundles: readonly Bundle[];
}

/** Bundles the app and asks autolinking for its native modules. It takes a few minutes. */
export function findShippedApp(): ShippedApp {
  /** Package folders, with the ways their code reaches the device. */
  const folders = new Map<string, Set<Delivery>>();
  const addFolder = (folder: string, delivery: Delivery): void => {
    const deliveries = folders.get(folder) ?? new Set<Delivery>();
    deliveries.add(delivery);
    folders.set(folder, deliveries);
  };

  const bundles = exportBundles();
  // Packages with code in the JavaScript bundles. Metro writes the source
  // paths relative to its server root, which is the repository root.
  for (const source of bundles.flatMap(({ sources }) => sources)) {
    const root = packageRoot(source);
    if (root !== undefined) {
      // A path with a drive letter is already absolute.
      addFolder(/^[A-Za-z]:\//.test(root) ? root : path.join(repoRoot, root), 'JavaScript bundle');
    }
  }

  for (const folder of nativeFolders()) addFolder(folder, 'native code');
  const packages = packagesIn(folders);

  // A format change in Expo's tools must not make the list empty without a
  // word, and React Native ships both ways in every app.
  const reactNative = packages.find((item) => item.name === 'react-native');
  if (reactNative?.delivery.length !== 2) {
    throw new Error(
      'react-native was not found both in the bundles and among the native modules; ' +
        'the output of Expo export or autolinking may have changed',
    );
  }
  return { packages, bundles };
}

/**
 * The npm packages whose native code autolinking links into the app, without
 * bundling the app. It takes a few seconds.
 */
export function findNativePackages(): FoundPackage[] {
  const folders = new Map<string, Set<Delivery>>();
  for (const folder of nativeFolders()) folders.set(folder, new Set<Delivery>(['native code']));
  const packages = packagesIn(folders);
  if (!packages.some((item) => item.name === 'react-native')) {
    throw new Error(
      'react-native was not found among the native modules; the output of autolinking may have changed',
    );
  }
  return packages;
}

/**
 * The folders of the packages whose native code autolinking links into the
 * app: Expo modules, and React Native libraries together with React Native
 * itself.
 */
function nativeFolders(): string[] {
  const folders: string[] = [];
  for (const platform of ['android', 'apple']) {
    for (const module of Object.values(autolinking(['search', '--platform', platform]))) {
      if (!isRecord(module) || !isText(module.path)) {
        throw new Error(`an Expo module for ${platform} has no "path"`);
      }
      folders.push(module.path);
    }
  }
  for (const platform of ['android', 'ios']) {
    const config = autolinking(['react-native-config', '--platform', platform]);
    if (!isText(config.reactNativePath) || !isRecord(config.dependencies)) {
      throw new Error(
        `the React Native config for ${platform} has no "reactNativePath" or "dependencies"`,
      );
    }
    folders.push(config.reactNativePath);
    for (const dependency of Object.values(config.dependencies)) {
      if (!isRecord(dependency) || !isText(dependency.root) || !isRecord(dependency.platforms)) {
        throw new Error(`a React Native library for ${platform} has no "root" or "platforms"`);
      }
      if (dependency.platforms[platform] != null) {
        folders.push(dependency.root);
      }
    }
  }
  return folders;
}

/** One entry per package version in the folders, with its licence from its package.json. */
function packagesIn(folders: ReadonlyMap<string, ReadonlySet<Delivery>>): FoundPackage[] {
  const byVersion = new Map<string, FoundPackage>();
  for (const [folder, deliveries] of folders) {
    const manifest: unknown = JSON.parse(readFileSync(path.join(folder, 'package.json'), 'utf8'));
    if (!isRecord(manifest) || !isText(manifest.name) || !isText(manifest.version)) {
      throw new Error(`${path.join(folder, 'package.json')} has no "name" or "version"`);
    }
    const key = `${manifest.name}@${manifest.version}`;
    const known = byVersion.get(key);
    const repository = repositoryOf(manifest.repository);
    byVersion.set(key, {
      name: manifest.name,
      version: manifest.version,
      licence: licenceOf(manifest),
      delivery: [...new Set([...(known?.delivery ?? []), ...deliveries])].sort(),
      folder: known?.folder ?? folder,
      ...(repository === undefined ? {} : { repository }),
    });
  }
  return [...byVersion.values()].sort((a, b) =>
    a.name === b.name
      ? a.version.localeCompare(b.version, 'en')
      : a.name.localeCompare(b.name, 'en'),
  );
}

/** The app's production bundles for Android and iOS, with their source maps. */
function exportBundles(): Bundle[] {
  const outputDir = mkdtempSync(path.join(tmpdir(), 'teoriproffs-licences-'));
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
}

/**
 * The repository of a package.json `repository` field as `host/owner/name`,
 * so that the forms git+https://host/owner/name.git, git+ssh://git@host/owner/name
 * and owner/name compare equal.
 */
export function repositoryOf(field: unknown): string | undefined {
  const url = isRecord(field) ? field.url : field;
  if (!isText(url)) return undefined;
  const match = /^(?:[\w+]+:\/\/)?(?:[^@/]+@)?([^/:]+)[/:]([^/]+)\/([^/]+?)(?:\.git)?\/?$/.exec(
    url.trim(),
  );
  if (match === null) {
    const short = /^([\w.-]+)\/([\w.-]+)$/.exec(url.trim());
    return short === null
      ? undefined
      : `github.com/${short[1] ?? ''}/${short[2] ?? ''}`.toLowerCase();
  }
  return `${match[1] ?? ''}/${match[2] ?? ''}/${match[3] ?? ''}`.toLowerCase();
}

function autolinking(args: readonly string[]): Record<string, unknown> {
  const output: unknown = JSON.parse(
    runNode([path.join(expoBin, 'autolinking'), ...args, '--json'], appRoot),
  );
  if (!isRecord(output)) {
    throw new Error(`expo-modules-autolinking ${args.join(' ')} did not print a JSON object`);
  }
  return output;
}
