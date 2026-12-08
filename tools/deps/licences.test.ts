import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import {
  findLicenceViolations,
  findUnusedExceptions,
  isAllowed,
  licenceOf,
  packageRoot,
  parseLicencePolicy,
  type LicencePolicy,
  type ShippedPackage,
} from './licences.ts';

const policy = parseLicencePolicy(
  JSON.parse(readFileSync(new URL('licence-allowlist.json', import.meta.url), 'utf8')),
);
const allowed = policy.allowed;

const shipped = (name: string, licence: string): ShippedPackage => ({
  name,
  version: '1.0.0',
  licence,
  delivery: ['JavaScript bundle'],
});

describe('licence expressions', () => {
  it('allows a licence on the allow-list in any letter case', () => {
    expect(isAllowed('MIT', allowed)).toBe(true);
    expect(isAllowed('apache-2.0', allowed)).toBe(true);
  });

  it('rejects a licence outside the allow-list', () => {
    expect(isAllowed('MPL-2.0', allowed)).toBe(false);
    expect(isAllowed('GPL-3.0-only', allowed)).toBe(false);
  });

  it('allows a choice when one of the licences is on the allow-list', () => {
    expect(isAllowed('(BSD-3-Clause OR GPL-2.0)', allowed)).toBe(true);
    expect(isAllowed('MPL-2.0 OR MIT', allowed)).toBe(true);
    expect(isAllowed('(GPL-2.0 OR MPL-2.0)', allowed)).toBe(false);
  });

  it('needs every licence of a combination on the allow-list', () => {
    expect(isAllowed('MIT AND ISC', allowed)).toBe(true);
    expect(isAllowed('MIT AND Zlib', allowed)).toBe(false);
    expect(isAllowed('(MIT OR GPL-3.0) AND (ISC OR GPL-3.0)', allowed)).toBe(true);
  });

  it('allows a licence with an exception only when the allow-list names both', () => {
    expect(isAllowed('GPL-2.0-only WITH Classpath-exception-2.0', allowed)).toBe(false);
    expect(
      isAllowed(
        'GPL-2.0-only WITH Classpath-exception-2.0',
        new Set(['GPL-2.0-ONLY WITH CLASSPATH-EXCEPTION-2.0']),
      ),
    ).toBe(true);
  });

  it('rejects text that is not a licence expression', () => {
    for (const text of [
      'SEE LICENSE IN LICENSE.md',
      'UNLICENSED',
      'UNKNOWN',
      '',
      '(MIT',
      'MIT)',
      'MIT OR',
    ]) {
      expect(isAllowed(text, allowed), text).toBe(false);
    }
  });
});

describe('licence of a package', () => {
  it('reads the license field as text or as an object', () => {
    expect(licenceOf({ license: 'MIT' })).toBe('MIT');
    expect(licenceOf({ license: { type: 'ISC', url: 'https://example.org' } })).toBe('ISC');
  });

  it('offers each licence of the older licenses list as a choice', () => {
    expect(licenceOf({ licenses: [{ type: 'MIT' }, { type: 'Apache-2.0' }] })).toBe(
      'MIT OR Apache-2.0',
    );
  });

  it('reports a package without a licence as unknown', () => {
    expect(licenceOf({ name: 'no-licence' })).toBe('UNKNOWN');
    expect(licenceOf({ license: ' ' })).toBe('UNKNOWN');
  });
});

describe('package folder of a bundled file', () => {
  it('finds the folder of a package and of a scoped package', () => {
    expect(packageRoot('/node_modules/invariant/browser.js')).toBe('/node_modules/invariant');
    expect(packageRoot('/node_modules/@expo/metro-runtime/src/index.ts')).toBe(
      '/node_modules/@expo/metro-runtime',
    );
  });

  it('uses the innermost node_modules folder of the pnpm store', () => {
    expect(
      packageRoot('/node_modules/.pnpm/react@19.3.0/node_modules/react/cjs/react.production.js'),
    ).toBe('/node_modules/.pnpm/react@19.3.0/node_modules/react');
  });

  it('accepts Windows path separators', () => {
    expect(packageRoot('C:\\repo\\node_modules\\@scope\\name\\index.js')).toBe(
      'C:/repo/node_modules/@scope/name',
    );
  });

  it('ignores our own code and generated modules', () => {
    expect(packageRoot('/apps/learner/src/screens/StartScreen.tsx')).toBeUndefined();
    expect(packageRoot('\u0000polyfill:external-require')).toBeUndefined();
    expect(packageRoot('/node_modules/@scope')).toBeUndefined();
  });
});

describe('licence check of shipped packages', () => {
  const withException: LicencePolicy = {
    allowed,
    exceptions: [{ name: 'font-kit', licence: 'MPL-2.0', decision: 'D-900' }],
  };

  it('reports a shipped package with a licence outside the allow-list', () => {
    const packages = [shipped('fine', 'MIT'), shipped('copyleft', 'GPL-3.0-only')];

    expect(findLicenceViolations(packages, policy)).toEqual([shipped('copyleft', 'GPL-3.0-only')]);
  });

  it('accepts a licence that a decision allows for that package only', () => {
    const packages = [shipped('font-kit', 'MPL-2.0'), shipped('other-kit', 'MPL-2.0')];

    expect(findLicenceViolations(packages, withException).map((item) => item.name)).toEqual([
      'other-kit',
    ]);
  });

  it('applies an exception only to the licence that the decision approved', () => {
    const packages = [shipped('font-kit', 'GPL-3.0-only')];

    expect(findLicenceViolations(packages, withException)).toHaveLength(1);
    expect(findUnusedExceptions(packages, withException)).toEqual(withException.exceptions);
  });

  it('reports an exception that no shipped package needs', () => {
    expect(findUnusedExceptions([shipped('font-kit', 'MPL-2.0')], withException)).toEqual([]);
    expect(findUnusedExceptions([shipped('fine', 'MIT')], withException)).toHaveLength(1);
  });

  it('rejects an exception without a decision', () => {
    expect(() =>
      parseLicencePolicy({ allowed: ['MIT'], exceptions: [{ name: 'a', licence: 'MPL-2.0' }] }),
    ).toThrow('licence exception 0 needs a non-empty "name", "licence" and "decision"');
  });
});
