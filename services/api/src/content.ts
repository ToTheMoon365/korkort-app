// The content releases that the API holds (WP-086). In the pilot the app
// carries its releases (SWR-APP-112), and the service reads the same
// releases from a folder when it starts. From them the API serves the free
// tier of each package without sign-in (SWR-API-062), and it knows which
// answers that a device made without an account may join the account
// (SWR-API-105).
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

import {
  formatSourceReference,
  parseRelease,
  releaseFormat,
  type ContentPackage,
  type ContentRelease,
  type ExamFormat,
  type Provision,
  type Question,
  type Released,
} from '@teoriproffs/content-schema';
import { Hono } from 'hono';

/** The content releases that the API holds, by package and number. */
export interface ContentReleases {
  /** The release with the number, or undefined when the API does not hold it. */
  release(packageId: string, number: number): ContentRelease | undefined;
  /** The newest release of the package that the API holds, or undefined. */
  latest(packageId: string): ContentRelease | undefined;
}

/** The releases of a list. A package and number that appear twice are an error. */
export function contentReleases(list: readonly ContentRelease[]): ContentReleases {
  const byPackage = new Map<string, Map<number, ContentRelease>>();
  for (const release of list) {
    const numbers = byPackage.get(release.package.id) ?? new Map<number, ContentRelease>();
    if (numbers.has(release.number)) {
      throw new Error(
        `Release ${String(release.number)} of package ${release.package.id} appears twice.`,
      );
    }
    numbers.set(release.number, release);
    byPackage.set(release.package.id, numbers);
  }
  return {
    release: (packageId, number) => byPackage.get(packageId)?.get(number),
    latest(packageId) {
      const numbers = byPackage.get(packageId);
      return numbers === undefined ? undefined : numbers.get(Math.max(...numbers.keys()));
    },
  };
}

/**
 * Reads the releases in a folder of release archives, in which `pnpm
 * content:release` writes each release of a package as
 * `<archive>/<number>/release.json`. A release in an older format is left
 * out, because it has no free tier. A release in this format that does not
 * parse is an error, because content is parsed and never trusted (tools
 * landscape, section 4.4).
 */
export function readReleases(folder: string): ContentRelease[] {
  const releases: ContentRelease[] = [];
  for (const archive of subfolders(folder)) {
    for (const numbered of subfolders(archive)) {
      const file = path.join(numbered, 'release.json');
      if (!existsSync(file)) continue;
      try {
        const data: unknown = JSON.parse(readFileSync(file, 'utf8'));
        const format: unknown =
          typeof data === 'object' && data !== null ? Reflect.get(data, 'format') : undefined;
        if (typeof format === 'number' && format < releaseFormat) continue;
        releases.push(parseRelease(data));
      } catch (error) {
        const reason = error instanceof Error ? error.message : String(error);
        throw new Error(`${file} is not a release that the API can read. ${reason}`, {
          cause: error,
        });
      }
    }
  }
  return releases;
}

function subfolders(folder: string): string[] {
  return readdirSync(folder, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => path.join(folder, entry.name))
    .sort();
}

/** The free tier of a package as the API serves it without sign-in (SWR-API-062). */
export interface FreeTierContent {
  package: string;
  /** The number of the release that the free tier comes from. */
  release: number;
  /** The test areas of the package with their names, which the questions name by ID. */
  testAreas: ContentPackage['testAreas'];
  /** The format of the free exam simulation (SWR-CMS-053). */
  examFormat: ExamFormat;
  practiceQuestions: Released<Question>[];
  /** The questions of the free exam simulation, which are always these. */
  examQuestions: Released<Question>[];
  /** The wording of the provisions that the free questions cite (SWR-CMS-004). */
  provisions: Provision[];
}

/** The free tier of a release with its questions, or undefined when the release has none. */
function freeTierOf(release: ContentRelease): FreeTierContent | undefined {
  const { freeTier } = release.package;
  if (freeTier === undefined) return undefined;
  const byId = new Map(release.questions.map((question) => [question.id, question]));
  const questions = (ids: readonly string[]) =>
    ids.flatMap((id) => {
      const question = byId.get(id);
      return question === undefined ? [] : [question];
    });
  const practiceQuestions = questions(freeTier.practiceQuestions);
  const examQuestions = questions(freeTier.examQuestions);
  const cited = new Set(
    [...practiceQuestions, ...examQuestions].flatMap(({ sources }) =>
      sources.map(formatSourceReference),
    ),
  );
  return {
    package: release.package.id,
    release: release.number,
    testAreas: release.package.testAreas,
    examFormat: freeTier.examFormat,
    practiceQuestions,
    examQuestions,
    provisions: release.provisions.filter((provision) =>
      cited.has(formatSourceReference(provision)),
    ),
  };
}

/** Whether the question is a practice or exam question of the release's free tier (SWR-CMS-038). */
export function isFreeQuestion(release: ContentRelease, questionId: string): boolean {
  const { freeTier } = release.package;
  if (freeTier === undefined) return false;
  return (
    freeTier.practiceQuestions.includes(questionId) || freeTier.examQuestions.includes(questionId)
  );
}

/**
 * The content that the API serves: the free tier of each package, from its
 * newest release, without a session (SWR-API-062, D-134). No other content of
 * a package is served here. In the pilot the app carries its releases
 * (SWR-APP-112), and the launch serves the files of a release only with an
 * entitlement (SWR-API-061).
 */
export function contentRoutes({ releases }: { releases: ContentReleases }): Hono {
  const content = new Hono();
  content.get('/packages/:packageId/free-tier', (c) => {
    const release = releases.latest(c.req.param('packageId'));
    const freeTier = release === undefined ? undefined : freeTierOf(release);
    if (freeTier === undefined) return c.json({ error: 'The package has no free tier.' }, 404);
    return c.json(freeTier);
  });
  return content;
}
