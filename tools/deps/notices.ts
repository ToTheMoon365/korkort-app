// The open-source notices that the learner app shows in its settings
// (SWR-APP-142, D-107): the name, version, licence and full licence text of
// every package that ships in the app. The licence texts carry the copyright
// notices that the licences require in every copy.
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

import { isRecord, isText } from './guards.ts';
import type { FoundPackage } from './shipped.ts';

/** One package in the notices, as the app reads it. */
export interface Notice {
  name: string;
  version: string;
  /** The licence that the package's package.json states, such as MIT. */
  licence: string;
  /** The full licence text, in its original language. */
  text: string;
}

/** The file in the app that holds the notices. */
export const noticesFile = path.resolve(
  import.meta.dirname,
  '..',
  '..',
  'apps',
  'learner',
  'src',
  'legal',
  'open-source.json',
);

/** Where the licence text of a package without a licence file comes from (licence-texts.json). */
export interface LicenceTextSources {
  /** By package name: the shipped package from the same repository whose licence file covers it. */
  readonly fromPackage: Readonly<Record<string, string>>;
  /** By package name: a file in tools/deps with the licence file of its repository. */
  readonly fromFile: Readonly<Record<string, string>>;
}

/** The result of building the notices. */
export interface BuiltNotices {
  notices: Notice[];
  /** Packages without a licence text, or whose source in licence-texts.json does not hold. */
  problems: string[];
  /** Entries of licence-texts.json for packages that ship with their own licence file, or not at all. */
  unused: string[];
}

/**
 * Licence files such as LICENSE, LICENCE.md, license.txt, LICENSE-MIT,
 * LICENSE_FONT or COPYING.
 */
const licenceFileName = /^(?:licen[cs]e|copying)(?:[._-][\w.-]+)?$/i;

/**
 * The licence text in a package folder: every licence file in the folder
 * itself, in the order of their names. Undefined when the folder has none.
 */
export function licenceText(folder: string): string | undefined {
  const texts = readdirSync(folder, { withFileTypes: true })
    .filter((entry) => entry.isFile() && licenceFileName.test(entry.name))
    .map(({ name }) => name)
    .sort()
    .map((name) => normalised(readFileSync(path.join(folder, name), 'utf8')))
    .filter((text) => text !== '');
  return texts.length === 0 ? undefined : texts.join('\n\n');
}

/** Reads licence-texts.json and rejects malformed entries. */
export function parseLicenceTextSources(json: unknown): LicenceTextSources {
  if (!isRecord(json) || !isRecord(json.fromPackage) || !isRecord(json.fromFile)) {
    throw new Error('licence-texts.json needs a "fromPackage" object and a "fromFile" object');
  }
  const textValues = (record: Record<string, unknown>, field: string): Record<string, string> =>
    Object.fromEntries(
      Object.entries(record).map(([name, value]) => {
        if (!isText(value)) throw new Error(`${field}.${name} in licence-texts.json needs a text`);
        return [name, value];
      }),
    );
  return {
    fromPackage: textValues(json.fromPackage, 'fromPackage'),
    fromFile: textValues(json.fromFile, 'fromFile'),
  };
}

/**
 * The notices of the shipped packages. A package without a licence file of
 * its own takes its text from the source that licence-texts.json gives:
 * another shipped package of the same repository, or a file.
 */
export function buildNotices(
  packages: readonly FoundPackage[],
  sources: LicenceTextSources,
  readSourceFile: (file: string) => string,
): BuiltNotices {
  const own = new Map(packages.map((item) => [item, licenceText(item.folder)]));
  const notices: Notice[] = [];
  const problems: string[] = [];
  const needed = new Set<string>();

  for (const item of packages) {
    const { name, version, licence } = item;
    const id = `${name}@${version}`;
    let text = own.get(item);
    if (text === undefined) {
      needed.add(name);
      const from = sources.fromPackage[name];
      const file = sources.fromFile[name];
      if (from !== undefined) {
        const source = packages.find((candidate) => candidate.name === from);
        if (source === undefined) {
          problems.push(`${id} takes its licence text from ${from}, which does not ship`);
        } else if (source.repository === undefined || source.repository !== item.repository) {
          problems.push(
            `${id} takes its licence text from ${from}, but they name different repositories`,
          );
        } else {
          text = own.get(source);
          if (text === undefined) {
            problems.push(`${id} takes its licence text from ${from}, which has no licence file`);
          }
        }
      } else if (file !== undefined) {
        text = normalised(readSourceFile(file));
      } else {
        problems.push(
          `${id} has no licence file; add the source of its licence text to tools/deps/licence-texts.json`,
        );
      }
    }
    if (text !== undefined) notices.push({ name, version, licence, text });
  }

  const unused = [...Object.keys(sources.fromPackage), ...Object.keys(sources.fromFile)]
    .filter((name) => !needed.has(name))
    .sort();
  return { notices, problems, unused };
}

const depsFolder = import.meta.dirname;

/** The notices of the shipped packages, with the sources in tools/deps/licence-texts.json. */
export function noticesOf(packages: readonly FoundPackage[]): BuiltNotices {
  const sources = parseLicenceTextSources(
    JSON.parse(readFileSync(path.join(depsFolder, 'licence-texts.json'), 'utf8')),
  );
  return buildNotices(packages, sources, (file) =>
    readFileSync(path.join(depsFolder, file), 'utf8'),
  );
}

/** The notices as the app's file holds them. */
export function formatNotices(notices: readonly Notice[]): string {
  return `${JSON.stringify(notices, null, 2)}\n`;
}

/** A licence text with Unix line ends and without white space around it. */
function normalised(text: string): string {
  return text.replaceAll('\r\n', '\n').trim();
}
