// The release of the synthetic test package that the development build of the
// learner app installs (WP-006), so that the app can be tried before the first
// real release exists. The test package is never shipped (test plan, section
// 5): the app loads the release only when __DEV__ is true, and the licence
// check fails when the release reaches a production bundle.
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { isDeepStrictEqual } from 'node:util';

import {
  buildRelease,
  parseRelease,
  releaseFormat,
  type ContentProblem,
  type ContentRelease,
} from '@teoriproffs/content-schema';
import { testPackageFolder } from '@teoriproffs/test-package';

import { readPackageFolder } from './folder.ts';

/** The file in the learner app that holds the development release. */
export const developmentReleaseFile = path.join(
  import.meta.dirname,
  '..',
  '..',
  'apps',
  'learner',
  'src',
  'dev',
  'test-release.json',
);

/**
 * The development release in the app, or undefined when the app has none yet
 * or has one in an older release format. A release in an older format is no
 * base for the next one: the next release starts the new format at number 1,
 * and the app installs it because its format differs (installRelease).
 */
export function readDevelopmentRelease(
  file: string = developmentReleaseFile,
): ContentRelease | undefined {
  if (!existsSync(file)) return undefined;
  try {
    const data: unknown = JSON.parse(readFileSync(file, 'utf8'));
    if (isOlderFormat(data)) return undefined;
    return parseRelease(data);
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    throw new Error(`\`${file}\` is not a release that this build can read. ${reason}`, {
      cause: error,
    });
  }
}

function isOlderFormat(data: unknown): boolean {
  const format: unknown =
    typeof data === 'object' && data !== null ? Reflect.get(data, 'format') : undefined;
  return typeof format === 'number' && format < releaseFormat;
}

export interface NextDevelopmentRelease {
  /** Undefined when the test package has problems. */
  release: ContentRelease | undefined;
  problems: ContentProblem[];
  /** Whether the release differs from the previous one in more than its number and build time. */
  changed: boolean;
}

/**
 * Builds the development release on top of the previous one, as the content
 * build builds on top of the archive: a changed item needs a new version
 * number (SWR-CMS-033), and a changed release gets the next number, so that a
 * device that holds the previous one installs it. When the content is the
 * same, it returns the previous release as it is.
 */
export function nextDevelopmentRelease(options: {
  previous: ContentRelease | undefined;
  builtAt: string;
  packageFolder?: string;
}): NextDevelopmentRelease {
  const { previous, builtAt, packageFolder = testPackageFolder } = options;
  const { content, problems } = readPackageFolder(packageFolder);
  if (content === undefined) return { release: undefined, problems, changed: false };

  const built = buildRelease(content, { builtAt, previous });
  const all = [...problems, ...built.problems];
  if (all.length > 0) return { release: undefined, problems: all, changed: false };
  if (previous !== undefined && sameContent(built.release, previous)) {
    return { release: previous, problems: [], changed: false };
  }
  return { release: built.release, problems: [], changed: true };
}

/**
 * Whether two releases differ in nothing but their number and build time. It
 * compares them as the release file holds them, so a field that is undefined
 * counts as missing.
 */
function sameContent(a: ContentRelease, b: ContentRelease): boolean {
  const content = (release: ContentRelease): unknown =>
    JSON.parse(JSON.stringify({ ...release, number: 0, builtAt: '' }));
  return isDeepStrictEqual(content(a), content(b));
}
