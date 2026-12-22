// The native libraries of the learner app's Android build (SWR-APP-142):
// the external modules that Gradle adds to the app, such as React Native's
// Android libraries, Hermes, AndroidX and Kotlin, with their licences and
// licence texts. The npm packages with native code are in the npm notices
// (notices.ts); these are the libraries that their Gradle builds depend on.
//
// Listing them needs the Android SDK, so write-native-notices.ts lists them
// on a computer that has it, and records the npm packages with native code
// that the list was made from. The licence check in CI then only compares
// that record with the packages that ship, and asks for a new list when
// they differ.
import path from 'node:path';

import { isRecord, isText } from './guards.ts';
import type { FoundPackage } from './shipped.ts';

/** A module on the app's release runtime classpath, as native-libraries.gradle lists it. */
export interface NativeModule {
  readonly group: string;
  readonly name: string;
  readonly version: string;
  /** The licences of its POM, or of the nearest parent POM that states any. */
  readonly licences: readonly { readonly name: string; readonly url: string }[];
  /**
   * The licence and NOTICE files in its JAR or AAR, by their path there, with
   * the JARs inside an AAR as "classes.jar!/META-INF/NOTICE".
   */
  readonly files: Readonly<Record<string, string>>;
}

/** A native library in the notices, as the app reads it. */
interface NativeLibrary {
  /** The Maven coordinates without the version, such as androidx.core:core. */
  name: string;
  version: string;
  /** The SPDX expression of its licence, such as Apache-2.0. */
  licence: string;
  /** The key of its licence text in `texts`. */
  text: string;
  /**
   * The key in `texts` of the attribution notices of its NOTICE files, which
   * Apache-2.0 asks every copy to show, when it has any.
   */
  notice?: string;
}

/** The native notices, as apps/learner/src/legal/native-libraries.json holds them. */
export interface NativeNotices {
  /** The npm packages with native code that the list was made from, as name@version. */
  builtWith: string[];
  libraries: NativeLibrary[];
  /** The licence texts and notices by key, each once, because many libraries share one. */
  texts: Record<string, string>;
}

/** What native-licence-texts.json says about the libraries of one Maven group. */
interface NativeGroupSource {
  /** The shipped npm package from the same repository whose licence file covers the group. */
  readonly fromPackage?: string;
  /** A file in tools/deps with the licence file of the group's repository. */
  readonly fromFile?: string;
  /** The SPDX identifier, when the group's POMs name the licence too vaguely to tell. */
  readonly licence?: string;
}

/** Where the licence text of a native library comes from (native-licence-texts.json). */
export interface NativeTextSources {
  /**
   * By SPDX identifier: a file in tools/deps with the standard text of a
   * licence whose text names no copyright holder, such as Apache-2.0.
   */
  readonly byLicence: Readonly<Record<string, string>>;
  /** By Maven group, for the groups whose artifacts carry no licence file. */
  readonly byGroup: Readonly<Record<string, NativeGroupSource>>;
}

/** The file in the app that holds the native notices. */
export const nativeNoticesFile = path.resolve(
  import.meta.dirname,
  '..',
  '..',
  'apps',
  'learner',
  'src',
  'legal',
  'native-libraries.json',
);

/** Reads the output of native-libraries.gradle and rejects malformed entries. */
export function parseNativeModules(json: unknown): NativeModule[] {
  if (!Array.isArray(json)) throw new Error('the native libraries need to be a JSON array');
  return json.map((item: unknown, index) => {
    if (
      !isRecord(item) ||
      !isText(item.group) ||
      !isText(item.name) ||
      !isText(item.version) ||
      !Array.isArray(item.licences) ||
      !isRecord(item.files)
    ) {
      throw new Error(
        `native library ${String(index)} needs a "group", "name", "version", "licences" and "files"`,
      );
    }
    const group = item.group;
    const name = item.name;
    const licences = item.licences.map((licence: unknown) => {
      if (!isRecord(licence)) throw new Error(`a licence of ${group}:${name} is not an object`);
      return {
        name: typeof licence.name === 'string' ? licence.name.trim() : '',
        url: typeof licence.url === 'string' ? licence.url.trim() : '',
      };
    });
    const files = Object.fromEntries(
      Object.entries(item.files).map(([file, text]) => {
        if (typeof text !== 'string') throw new Error(`${file} of ${group}:${name} is not a text`);
        return [file, text];
      }),
    );
    return { group, name, version: item.version, licences, files };
  });
}

/** SPDX identifiers by the names and addresses that POMs use for them. */
const knownLicences: readonly { id: string; name: RegExp; url: RegExp }[] = [
  {
    id: 'Apache-2.0',
    name: /^(?:the )?(?:apache(?: software)? licen[cs]e,? ?(?:version |v)?2(?:\.0)?|apache[- ]2(?:\.0)?|asl,? (?:version )?2(?:\.0)?)$/i,
    url: /apache\.org\/licenses\/license-2\.0/i,
  },
  {
    id: 'MIT',
    name: /^(?:the )?mit(?: licen[cs]e)?$/i,
    url: /opensource\.org\/licen[cs]es?\/mit\b/i,
  },
  {
    id: 'BSD-3-Clause',
    name: /^(?:the )?(?:bsd[- ]3[- ]clause|new bsd|modified bsd|3-clause bsd)(?: licen[cs]e)?$/i,
    url: /opensource\.org\/licenses\/bsd-3-clause/i,
  },
  {
    id: 'BSD-2-Clause',
    name: /^(?:the )?(?:bsd[- ]2[- ]clause|simplified bsd|2-clause bsd)(?: licen[cs]e)?$/i,
    url: /opensource\.org\/licenses\/bsd-2-clause/i,
  },
  {
    // Google's licence of Play services and of some Firebase libraries. It is
    // not open source, so it ships only by a PO decision (D-182).
    id: 'LicenseRef-Android-SDK-License',
    name: /^android software development kit licen[cs]e$/i,
    url: /developer\.android\.com\/studio\/terms/i,
  },
];

/**
 * The SPDX expression of a module's licences. Maven assumes that a user may
 * choose any of several licences, so they join with OR. A licence that is
 * not known gives "UNKNOWN", with its name, which no allow-list accepts.
 */
export function licenceOfModule(module: NativeModule): string {
  if (module.licences.length === 0) return 'UNKNOWN';
  const ids = module.licences.map((licence) => {
    const known = knownLicences.find(
      ({ name, url }) => name.test(licence.name) || (licence.url !== '' && url.test(licence.url)),
    );
    return known?.id ?? `UNKNOWN (${licence.name === '' ? licence.url : licence.name})`;
  });
  const unique = [...new Set(ids)];
  return unique.length === 1 ? (unique[0] ?? 'UNKNOWN') : unique.join(' OR ');
}

/** Reads native-licence-texts.json and rejects malformed entries. */
export function parseNativeTextSources(json: unknown): NativeTextSources {
  if (!isRecord(json) || !isRecord(json.byLicence) || !isRecord(json.byGroup)) {
    throw new Error('native-licence-texts.json needs a "byLicence" object and a "byGroup" object');
  }
  const byLicence = Object.fromEntries(
    Object.entries(json.byLicence).map(([id, file]) => {
      if (!isText(file))
        throw new Error(`byLicence.${id} in native-licence-texts.json needs a file`);
      return [id, file];
    }),
  );
  const fields = ['fromPackage', 'fromFile', 'licence'];
  const byGroup = Object.fromEntries(
    Object.entries(json.byGroup).map(([group, source]): [string, NativeGroupSource] => {
      if (
        !isRecord(source) ||
        Object.keys(source).length === 0 ||
        Object.keys(source).some((key) => !fields.includes(key)) ||
        Object.values(source).some((value) => !isText(value)) ||
        (source.fromPackage !== undefined && source.fromFile !== undefined)
      ) {
        throw new Error(
          `byGroup.${group} in native-licence-texts.json needs "fromPackage" or "fromFile", "licence", or both`,
        );
      }
      const { fromPackage, fromFile, licence } = source;
      return [
        group,
        {
          ...(isText(fromPackage) ? { fromPackage } : {}),
          ...(isText(fromFile) ? { fromFile } : {}),
          ...(isText(licence) ? { licence } : {}),
        },
      ];
    }),
  );
  return { byLicence, byGroup };
}

/** The result of building the native notices. */
export interface BuiltNativeNotices {
  notices: NativeNotices;
  /** Libraries without a licence text, or whose source does not hold. */
  problems: string[];
  /** Entries of native-licence-texts.json that no library needs. */
  unused: string[];
}

/**
 * The native notices of the modules. A module takes its licence text from
 * the first of these that it has:
 *
 * 1. the source that native-licence-texts.json names for its Maven group;
 * 2. the licence files in its artifact, which hold the copyright notices
 *    that a licence such as MIT asks every copy to keep, after the standard
 *    text of its licence when it has one;
 * 3. the standard text of its licence, which only a licence without a
 *    copyright notice in its text, such as Apache-2.0, has.
 *
 * Its NOTICE files go with it as its notice. Each text is kept once, also
 * when two artifacts lay it out differently, and a copy of a standard text
 * takes the SPDX identifier as its key.
 */
export function buildNativeNotices(
  modules: readonly NativeModule[],
  builtWith: readonly string[],
  sources: NativeTextSources,
  read: {
    /** The licence text of a shipped npm package, or undefined. */
    packageText: (name: string) => string | undefined;
    /** A file in tools/deps. */
    file: (file: string) => string;
  },
): BuiltNativeNotices {
  const texts: Record<string, string> = {};
  const keyOfText = new Map<string, string>();
  const libraries: NativeLibrary[] = [];
  const problems: string[] = [];
  const usedGroups = new Set<string>();
  const usedLicences = new Set<string>();
  const standardKeys = new Map(
    Object.entries(sources.byLicence).map(([id, file]) => [comparable(read.file(file)), id]),
  );

  /** Keeps a text once, and gives its key. */
  function keep(key: string, text: string): string {
    const form = comparable(text);
    const known = keyOfText.get(form);
    if (known !== undefined) return known;
    const standard = standardKeys.get(form);
    if (standard !== undefined) usedLicences.add(standard);
    let unique = standard ?? key;
    for (let count = 2; texts[unique] !== undefined; count += 1) {
      unique = `${key} (${String(count)})`;
    }
    texts[unique] = normalised(text);
    keyOfText.set(form, unique);
    return unique;
  }

  const sorted = [...modules].sort((a, b) =>
    `${a.group}:${a.name}`.localeCompare(`${b.group}:${b.name}`, 'en'),
  );
  for (const module of sorted) {
    const name = `${module.group}:${module.name}`;
    const id = `${name}:${module.version}`;
    // An entry for the library alone, as group:name, goes before its group's.
    const key = sources.byGroup[name] === undefined ? module.group : name;
    const group = sources.byGroup[key];
    if (group !== undefined) usedGroups.add(key);
    const licence = group?.licence ?? licenceOfModule(module);
    const standardFile = sources.byLicence[licence];
    const standard = standardFile === undefined ? undefined : read.file(standardFile);
    const files = Object.entries(module.files).sort(([a], [b]) => a.localeCompare(b, 'en'));
    const noticeFiles = joined(files.filter(([file]) => isNotice(file)).map(([, text]) => text));
    // A licence file adds something only when the standard text of the
    // licence does not hold it, as AndroidX's copy of Apache-2.0 without
    // its appendix.
    const ownFiles = files
      .filter(([file]) => !isNotice(file))
      .map(([, text]) => text)
      .filter((text) => standard === undefined || !comparable(standard).includes(comparable(text)));

    let text: string | undefined;
    if (group?.fromPackage !== undefined) {
      const packageText = read.packageText(group.fromPackage);
      if (packageText === undefined) {
        problems.push(
          `${id} takes its licence text from ${group.fromPackage}, which does not ship with a licence file`,
        );
      } else {
        text = keep(group.fromPackage, packageText);
      }
    } else if (group?.fromFile !== undefined) {
      text = keep(path.basename(group.fromFile).replace(/\.txt$/, ''), read.file(group.fromFile));
    } else if (joined(ownFiles) !== '') {
      text = keep(name, joined(standard === undefined ? ownFiles : [standard, ...ownFiles]));
    } else if (standard !== undefined) {
      text = keep(licence, standard);
    } else {
      problems.push(
        `${id} (${licence}) has no licence file; add the source of its group's licence text to tools/deps/native-licence-texts.json`,
      );
    }
    if (text !== undefined) {
      libraries.push({
        name,
        version: module.version,
        licence,
        text,
        ...(noticeFiles === '' ? {} : { notice: keep(`${name} NOTICE`, noticeFiles) }),
      });
    }
  }

  const unused = [
    ...Object.keys(sources.byGroup).filter((group) => !usedGroups.has(group)),
    ...Object.keys(sources.byLicence).filter((licence) => !usedLicences.has(licence)),
  ].sort();
  const sortedTexts = Object.fromEntries(
    Object.entries(texts).sort(([a], [b]) => a.localeCompare(b, 'en')),
  );
  return {
    notices: { builtWith: [...builtWith], libraries, texts: sortedTexts },
    problems,
    unused,
  };
}

/** The npm packages with native code, as name@version, in the order of their names. */
export function nativePackagesOf(packages: readonly FoundPackage[]): string[] {
  return packages
    .filter((item) => item.delivery.includes('native code'))
    .map((item) => `${item.name}@${item.version}`)
    .sort((a, b) => a.localeCompare(b, 'en'));
}

/** Reads the native notices file and rejects a malformed one. */
export function parseNativeNotices(json: unknown): NativeNotices {
  if (
    !isRecord(json) ||
    !Array.isArray(json.builtWith) ||
    !Array.isArray(json.libraries) ||
    !isRecord(json.texts)
  ) {
    throw new Error('native-libraries.json needs "builtWith", "libraries" and "texts"');
  }
  const builtWith = json.builtWith.filter(isText);
  const texts = Object.fromEntries(
    Object.entries(json.texts).filter((entry): entry is [string, string] => isText(entry[1])),
  );
  const libraries = json.libraries.map((item: unknown, index): NativeLibrary => {
    if (
      !isRecord(item) ||
      !isText(item.name) ||
      !isText(item.version) ||
      !isText(item.licence) ||
      !isText(item.text) ||
      (item.notice !== undefined && !isText(item.notice))
    ) {
      throw new Error(`native library ${String(index)} in native-libraries.json is malformed`);
    }
    return {
      name: item.name,
      version: item.version,
      licence: item.licence,
      text: item.text,
      ...(isText(item.notice) ? { notice: item.notice } : {}),
    };
  });
  return { builtWith, libraries, texts };
}

/** The native notices as the app's file holds them. */
export function formatNativeNotices(notices: NativeNotices): string {
  return `${JSON.stringify(notices, null, 2)}\n`;
}

/** Whether a file of an artifact is a NOTICE file, such as META-INF/NOTICE.txt. */
function isNotice(file: string): boolean {
  return /^notice/i.test(file.slice(file.lastIndexOf('/') + 1));
}

/** The different texts of several files, each once, as one text. */
function joined(files: readonly string[]): string {
  const unique = new Map<string, string>();
  for (const text of files) {
    const clean = normalised(text);
    if (clean !== '' && !unique.has(comparable(clean))) unique.set(comparable(clean), clean);
  }
  return [...unique.values()].join('\n\n');
}

/** A form of a text that is the same for the same words with other line ends and spacing. */
function comparable(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

/** A licence text with Unix line ends and without white space around it. */
function normalised(text: string): string {
  return text.replaceAll('\r\n', '\n').trim();
}
