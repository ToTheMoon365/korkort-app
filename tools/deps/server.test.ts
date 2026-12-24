import { mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import { findProductionPackages, findShippedServer } from './server.ts';

const folders: string[] = [];

afterEach(() => {
  for (const folder of folders.splice(0)) rmSync(folder, { recursive: true, force: true });
});

/** Writes a package.json into a new folder. */
function writePackage(folder: string, manifest: Record<string, unknown>): void {
  mkdirSync(folder, { recursive: true });
  writeFileSync(path.join(folder, 'package.json'), JSON.stringify(manifest));
}

/** Links a package folder into a node_modules folder, as pnpm does. */
function link(target: string, nodeModules: string, name: string): void {
  const linkPath = path.join(nodeModules, name);
  mkdirSync(path.dirname(linkPath), { recursive: true });
  symlinkSync(target, linkPath, 'junction');
}

/**
 * A workspace laid out as pnpm lays it out: the API's dependencies are links
 * into the store in node_modules/.pnpm, where each package finds its own
 * dependencies next to it, and a workspace package is a link to its folder.
 */
function workspace(): { root: string; api: string } {
  const root = realpathSync(mkdtempSync(path.join(tmpdir(), 'teoriproffs-deps-')));
  folders.push(root);
  const store = (name: string, version: string) =>
    path.join(root, 'node_modules', '.pnpm', `${name}@${version}`, 'node_modules');

  const api = path.join(root, 'services', 'api');
  writePackage(api, {
    name: '@teoriproffs/api',
    private: true,
    dependencies: { a: '^1.0.0', '@teoriproffs/own': 'workspace:*' },
    devDependencies: { 'dev-tool': '^1.0.0' },
    optionalDependencies: { 'not-installed': '^1.0.0' },
  });
  const own = path.join(root, 'packages', 'own');
  writePackage(own, { name: '@teoriproffs/own', private: true, dependencies: { b: '^1.0.0' } });

  writePackage(path.join(store('a', '1.0.0'), 'a'), {
    name: 'a',
    version: '1.0.0',
    license: 'MIT',
    dependencies: { c: '^2.0.0' },
    peerDependencies: { 'peer-only': '^1.0.0' },
  });
  writePackage(path.join(store('b', '1.0.0'), 'b'), {
    name: 'b',
    version: '1.0.0',
    license: 'ISC',
    dependencies: { c: '^2.0.0' },
  });
  writePackage(path.join(store('c', '2.0.0'), 'c'), {
    name: 'c',
    version: '2.0.0',
    license: 'Unlicense',
  });
  writePackage(path.join(store('dev-tool', '1.0.0'), 'dev-tool'), {
    name: 'dev-tool',
    version: '1.0.0',
    license: 'GPL-3.0-only',
  });
  writePackage(path.join(store('peer-only', '1.0.0'), 'peer-only'), {
    name: 'peer-only',
    version: '1.0.0',
    license: 'GPL-3.0-only',
  });

  link(path.join(store('a', '1.0.0'), 'a'), path.join(api, 'node_modules'), 'a');
  link(own, path.join(api, 'node_modules'), '@teoriproffs/own');
  link(
    path.join(store('dev-tool', '1.0.0'), 'dev-tool'),
    path.join(api, 'node_modules'),
    'dev-tool',
  );
  link(path.join(store('b', '1.0.0'), 'b'), path.join(own, 'node_modules'), 'b');
  link(path.join(store('c', '2.0.0'), 'c'), store('a', '1.0.0'), 'c');
  link(path.join(store('c', '2.0.0'), 'c'), store('b', '1.0.0'), 'c');
  link(path.join(store('peer-only', '1.0.0'), 'peer-only'), store('a', '1.0.0'), 'peer-only');
  return { root, api };
}

describe('the packages that ship in the API container', () => {
  it('lists the production dependencies of the API and of its workspace packages, each version once', () => {
    const { root, api } = workspace();

    expect(findProductionPackages(api, root)).toEqual([
      { name: 'a', version: '1.0.0', licence: 'MIT', delivery: ['server'] },
      { name: 'b', version: '1.0.0', licence: 'ISC', delivery: ['server'] },
      { name: 'c', version: '2.0.0', licence: 'Unlicense', delivery: ['server'] },
    ]);
  });

  it('fails when a dependency is not installed', () => {
    const { root, api } = workspace();
    rmSync(path.join(root, 'node_modules', '.pnpm', 'c@2.0.0'), { recursive: true });

    expect(() => findProductionPackages(api, root)).toThrow(
      'c, a dependency of a, is not installed',
    );
  });

  it("finds the API's own production dependencies, and none of its development tools", () => {
    const names = new Set(findShippedServer().map(({ name }) => name));

    for (const name of ['better-auth', 'drizzle-orm', 'hono', 'pg', 'zod', 'yaml']) {
      expect(names).toContain(name);
    }
    for (const name of ['vitest', 'drizzle-kit', '@electric-sql/pglite', 'typescript']) {
      expect(names).not.toContain(name);
    }
    expect([...names].filter((name) => name.startsWith('@teoriproffs/'))).toEqual([]);
  });
});
