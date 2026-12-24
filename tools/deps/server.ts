// The packages that ship in the API's container (ADR-003): the production
// dependencies of @teoriproffs/api and of the workspace packages that it uses,
// with everything that they depend on in turn. Development tools such as
// Vitest and drizzle-kit stay out, because the container installs only the
// production dependencies.
//
// Peer dependencies are left out: a package that needs one at run time lists
// it among its own dependencies, as the API does with pg for drizzle-orm.
// Optional dependencies count when they are installed.
import { existsSync, readFileSync, realpathSync } from 'node:fs';
import path from 'node:path';

import { isRecord, isText } from './guards.ts';
import { licenceOf, type ShippedPackage } from './licences.ts';

export const apiPackage = '@teoriproffs/api';
const repoRoot = path.resolve(import.meta.dirname, '../..');
const apiRoot = path.join(repoRoot, 'services', 'api');

interface Manifest {
  readonly name: string;
  readonly version: string;
  readonly licence: string;
  readonly dependencies: readonly string[];
  readonly optionalDependencies: readonly string[];
}

function readManifest(folder: string): Manifest {
  const json: unknown = JSON.parse(readFileSync(path.join(folder, 'package.json'), 'utf8'));
  if (!isRecord(json) || !isText(json.name)) {
    throw new Error(`${folder}/package.json has no "name"`);
  }
  const names = (field: unknown): string[] => (isRecord(field) ? Object.keys(field) : []);
  return {
    name: json.name,
    version: isText(json.version) ? json.version : '0.0.0',
    licence: licenceOf(json),
    dependencies: names(json.dependencies),
    optionalDependencies: names(json.optionalDependencies),
  };
}

/**
 * The folder of a dependency as Node.js finds it from a package's folder:
 * in the nearest node_modules folder on the way up to the root.
 */
function resolveDependency(from: string, name: string, root: string): string | undefined {
  for (let folder = from; ; folder = path.dirname(folder)) {
    const candidate = path.join(folder, 'node_modules', name);
    if (existsSync(path.join(candidate, 'package.json'))) return realpathSync(candidate);
    if (folder === root || path.dirname(folder) === folder) return undefined;
  }
}

/** Whether a folder holds code of the repository's own, rather than an installed package. */
function isOwnCode(folder: string, root: string): boolean {
  return !path.relative(root, folder).split(path.sep).includes('node_modules');
}

/**
 * The installed packages that a workspace package needs at run time, one
 * entry per version, in the order of name and version. The workspace's own
 * packages are left out, and so are their development dependencies.
 */
export function findProductionPackages(start: string, root: string): ShippedPackage[] {
  const found = new Map<string, ShippedPackage>();
  const visited = new Set<string>();
  const visit = (folder: string): void => {
    if (visited.has(folder)) return;
    visited.add(folder);
    const manifest = readManifest(folder);
    if (!isOwnCode(folder, root)) {
      found.set(folder, {
        name: manifest.name,
        version: manifest.version,
        licence: manifest.licence,
        delivery: ['server'],
      });
    }
    for (const name of manifest.dependencies) {
      const dependency = resolveDependency(folder, name, root);
      if (dependency === undefined) {
        throw new Error(`${name}, a dependency of ${manifest.name}, is not installed`);
      }
      visit(dependency);
    }
    for (const name of manifest.optionalDependencies) {
      const dependency = resolveDependency(folder, name, root);
      if (dependency !== undefined) visit(dependency);
    }
  };
  visit(realpathSync(start));

  const unique = new Map<string, ShippedPackage>();
  for (const item of found.values()) unique.set(`${item.name}@${item.version}`, item);
  return [...unique.values()].sort((a, b) => {
    const byName = a.name.localeCompare(b.name);
    return byName !== 0 ? byName : a.version.localeCompare(b.version);
  });
}

/** The packages that ship in the API's container. */
export function findShippedServer(): ShippedPackage[] {
  return findProductionPackages(apiRoot, repoRoot);
}
