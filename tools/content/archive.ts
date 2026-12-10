// The release archive: one folder per release, named by its number, with the
// release file and the media files that its items name (SWR-CMS-033). The
// content build adds releases and never changes or removes one.
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from 'node:fs';
import path from 'node:path';

import {
  buildRelease,
  parseRelease,
  type ContentProblem,
  type ContentRelease,
} from '@kortklar/content-schema';

import { mediaFiles, readPackageFolder } from './folder.ts';
import { drawReviewSample } from './sample.ts';

export const releaseFile = 'release.json';

export interface PreparedRelease {
  /** Undefined when the content has problems. */
  release: ContentRelease | undefined;
  problems: ContentProblem[];
  /** The keys of the new and changed items. */
  newOrChanged: string[];
  /** The review sample of the new and changed items (SWR-CMS-031). */
  sample: string[];
}

/**
 * Checks a package folder and builds its next release on top of the newest
 * release in the archive, without writing anything.
 */
export function prepareRelease(options: {
  packageFolder: string;
  archiveFolder: string;
  builtAt: string;
  seed: number;
}): PreparedRelease {
  const { content, problems } = readPackageFolder(options.packageFolder);
  if (content === undefined) return { release: undefined, problems, newOrChanged: [], sample: [] };

  const previous = latestRelease(options.archiveFolder);
  const built = buildRelease(content, { builtAt: options.builtAt, previous });
  const all = [...problems, ...built.problems];
  return {
    release: all.length === 0 ? built.release : undefined,
    problems: all,
    newOrChanged: built.newOrChanged,
    sample: drawReviewSample(built.newOrChanged, options.seed),
  };
}

/** Adds a release and the media files that its items name to the archive. */
export function writeRelease(
  release: ContentRelease,
  packageFolder: string,
  archiveFolder: string,
): string {
  const folder = path.join(archiveFolder, String(release.number));
  if (existsSync(folder)) {
    throw new Error(`The archive already has release ${String(release.number)} in ${folder}.`);
  }
  const items = [...release.questions, ...release.roadSigns, ...release.theorySections];
  for (const file of new Set(items.flatMap(mediaFiles))) {
    mkdirSync(path.dirname(path.join(folder, file)), { recursive: true });
    copyFileSync(path.join(packageFolder, file), path.join(folder, file));
  }
  mkdirSync(folder, { recursive: true });
  writeFileSync(path.join(folder, releaseFile), `${JSON.stringify(release, null, 2)}\n`);
  return folder;
}

/** The release with the highest number in the archive, or undefined for an empty or missing archive. */
export function latestRelease(archiveFolder: string): ContentRelease | undefined {
  if (!existsSync(archiveFolder)) return undefined;
  const numbers = readdirSync(archiveFolder)
    .filter((name) => /^[1-9]\d*$/.test(name))
    .map(Number)
    .sort((a, b) => a - b);
  const latest = numbers.at(-1);
  if (latest === undefined) return undefined;
  const file = path.join(archiveFolder, String(latest), releaseFile);
  let release: ContentRelease;
  try {
    release = parseRelease(JSON.parse(readFileSync(file, 'utf8')));
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    throw new Error(`${file} is not a release that this build can read. ${reason}`, {
      cause: error,
    });
  }
  if (release.number !== latest) {
    throw new Error(`${file} is release ${String(release.number)}, not release ${String(latest)}.`);
  }
  return release;
}
