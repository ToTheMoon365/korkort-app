import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import {
  buildNotices,
  formatNotices,
  licenceText,
  noticesFile,
  parseLicenceTextSources,
  type LicenceTextSources,
} from './notices.ts';
import { repositoryOf, type FoundPackage } from './shipped.ts';

const folders: string[] = [];

afterEach(() => {
  for (const folder of folders.splice(0)) rmSync(folder, { recursive: true, force: true });
});

/** A package folder with the given files. */
function packageFolder(files: Record<string, string>): string {
  const folder = mkdtempSync(path.join(tmpdir(), 'teoriproffs-notices-'));
  folders.push(folder);
  for (const [name, text] of Object.entries(files)) {
    const file = path.join(folder, name);
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, text);
  }
  return folder;
}

function found(name: string, folder: string, repository?: string): FoundPackage {
  return {
    name,
    version: '1.0.0',
    licence: 'MIT',
    delivery: ['JavaScript bundle'],
    folder,
    ...(repository === undefined ? {} : { repository }),
  };
}

const noSources: LicenceTextSources = { fromPackage: {}, fromFile: {} };
const noFiles = (file: string): string => {
  throw new Error(`unexpected file ${file}`);
};

describe('licence texts in a package folder', () => {
  it('reads every licence file of the folder in name order, with Unix line ends', () => {
    const folder = packageFolder({
      'LICENSE-MIT': 'MIT text\r\nline 2\r\n',
      LICENSE_FONT: 'Font licence',
      'LICENCE.md': '  British spelling  ',
      'COPYING.txt': 'GNU-style name',
      'index.js': 'not a licence',
      'licenses/third-party.txt': 'in a subfolder',
    });
    expect(licenceText(folder)).toBe(
      'GNU-style name\n\nBritish spelling\n\nMIT text\nline 2\n\nFont licence',
    );
  });

  it('finds none in a folder without a licence file, or with an empty one', () => {
    expect(licenceText(packageFolder({ 'README.md': 'MIT' }))).toBeUndefined();
    expect(licenceText(packageFolder({ LICENSE: ' \n' }))).toBeUndefined();
  });
});

describe('the notices', () => {
  it('give each shipped package its own licence text', () => {
    const built = buildNotices(
      [found('a', packageFolder({ LICENSE: 'Licence of a' }))],
      noSources,
      noFiles,
    );
    expect(built).toEqual({
      notices: [{ name: 'a', version: '1.0.0', licence: 'MIT', text: 'Licence of a' }],
      problems: [],
      unused: [],
    });
  });

  it('name a package without a licence text, so that the licence check fails', () => {
    const built = buildNotices([found('bare', packageFolder({}))], noSources, noFiles);
    expect(built.notices).toEqual([]);
    expect(built.problems).toEqual([
      'bare@1.0.0 has no licence file; add the source of its licence text to tools/deps/licence-texts.json',
    ]);
  });

  it('take the text of another shipped package of the same repository, or of a file', () => {
    const repository = 'github.com/owner/mono';
    const packages = [
      found('main', packageFolder({ LICENSE: 'Licence of the repository' }), repository),
      found('@scope/part', packageFolder({}), repository),
      found('loose', packageFolder({})),
    ];
    const sources = { fromPackage: { '@scope/part': 'main' }, fromFile: { loose: 'loose.txt' } };
    const built = buildNotices(packages, sources, (file) => `Text of ${file}\r\n`);
    expect(built.problems).toEqual([]);
    expect(built.notices.map(({ name, text }) => [name, text])).toEqual([
      ['main', 'Licence of the repository'],
      ['@scope/part', 'Licence of the repository'],
      ['loose', 'Text of loose.txt'],
    ]);
  });

  it('refuse a source of another repository, one that does not ship, or one without a text', () => {
    const packages = [
      found('other', packageFolder({ LICENSE: 'Other licence' }), 'github.com/owner/other'),
      found('empty', packageFolder({}), 'github.com/owner/mono'),
      found('part', packageFolder({}), 'github.com/owner/mono'),
      found('orphan', packageFolder({}), 'github.com/owner/mono'),
      found('copy', packageFolder({}), 'github.com/owner/mono'),
    ];
    const sources = {
      fromPackage: { part: 'other', orphan: 'missing', copy: 'empty', empty: 'other' },
      fromFile: {},
    };
    expect(buildNotices(packages, sources, noFiles).problems).toEqual([
      'empty@1.0.0 takes its licence text from other, but they name different repositories',
      'part@1.0.0 takes its licence text from other, but they name different repositories',
      'orphan@1.0.0 takes its licence text from missing, which does not ship',
      'copy@1.0.0 takes its licence text from empty, which has no licence file',
    ]);
  });

  it('list the sources that no shipped package needs', () => {
    const packages = [found('own', packageFolder({ LICENSE: 'Own licence' }))];
    const sources = { fromPackage: { own: 'x', gone: 'x' }, fromFile: { left: 'left.txt' } };
    expect(buildNotices(packages, sources, noFiles).unused).toEqual(['gone', 'left', 'own']);
  });

  it('read licence-texts.json and refuse a malformed one', () => {
    expect(parseLicenceTextSources({ fromPackage: { a: 'b' }, fromFile: {} })).toEqual({
      fromPackage: { a: 'b' },
      fromFile: {},
    });
    expect(() => parseLicenceTextSources({ fromPackage: {} })).toThrow('"fromFile" object');
    expect(() => parseLicenceTextSources({ fromPackage: { a: 1 }, fromFile: {} })).toThrow(
      'fromPackage.a in licence-texts.json needs a text',
    );
  });

  it('match the file in the app, which lists every package with its licence text', () => {
    const notices: unknown = JSON.parse(readFileSync(noticesFile, 'utf8'));
    expect(Array.isArray(notices) && notices.length > 0).toBe(true);
    expect(formatNotices(notices as [])).toBe(readFileSync(noticesFile, 'utf8'));
    for (const notice of notices as Record<string, unknown>[]) {
      expect(Object.keys(notice)).toEqual(['name', 'version', 'licence', 'text']);
      expect(notice.text).toMatch(/\S/);
    }
  });
});

describe('repositories', () => {
  it('compare the forms in which package.json files name a repository', () => {
    const forms = [
      'git+https://github.com/Owner/Name.git',
      { type: 'git', url: 'https://github.com/owner/name', directory: 'packages/part' },
      'git+ssh://git@github.com/owner/name.git',
      'git@github.com:owner/name.git',
      'owner/name',
    ];
    expect(forms.map(repositoryOf)).toEqual(Array(5).fill('github.com/owner/name'));
    expect(repositoryOf(undefined)).toBeUndefined();
    expect(repositoryOf({ type: 'git' })).toBeUndefined();
  });
});
