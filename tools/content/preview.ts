// The preview of the car B drafts that the development build of the learner
// app installs besides the release of the test package (WP-045), so that the
// PO can try the app with the real questions while they are drafted, and
// review them on a phone. The preview is never shipped: the app loads it only
// when __DEV__ is true, and the licence check fails when a production bundle
// contains the ID of its package.
import path from 'node:path';
import { isDeepStrictEqual } from 'node:util';

import {
  buildRelease,
  type ContentProblem,
  type ContentRelease,
  type PackageContent,
} from '@teoriproffs/content-schema';

import { loadTestPackage } from '@teoriproffs/test-package';

import type { NextDevelopmentRelease } from './development.ts';
import { readPackageFolder } from './folder.ts';

const repoRoot = path.join(import.meta.dirname, '..', '..');

/** The package folder whose drafts the preview shows. */
export const previewPackageFolder = path.join(repoRoot, 'content', 'se-b');

/** The file in the learner app that holds the preview. */
export const previewReleaseFile = path.join(
  repoRoot,
  'apps',
  'learner',
  'src',
  'dev',
  'preview-release.json',
);

/** The ID of the package that holds the preview of a package, such as se-b-preview. */
export function previewPackageId(packageId: string): string {
  return `${packageId}-preview`;
}

/**
 * Builds the preview of the items in a package folder, on top of the previous
 * preview. Every item that is not withdrawn goes in as an approved item of the
 * preview package, so drafts, verified items and approved items all show. The
 * release rules apply as in the content build, with these exceptions:
 *
 * - The drafts need not cover the exam format yet (SWR-CMS-009).
 * - The package need not have its free tier yet (SWR-CMS-038), which is
 *   chosen once the questions are approved. A free tier that is there must
 *   be right.
 * - Until the package has traffic situations of its own (WP-106), the preview
 *   shows those of the test package, whose knowledge points the package does
 *   not have (SWR-CMS-074).
 * - A draft may change without a new version number until it is published
 *   (SWR-CMS-033), so the preview is built without the earlier releases.
 *
 * A changed preview gets the next number, so that a device that holds the
 * previous one installs it. When the content is the same, it returns the
 * previous preview as it is.
 */
export function nextPreviewRelease(options: {
  previous: ContentRelease | undefined;
  builtAt: string;
  packageFolder?: string;
}): NextDevelopmentRelease {
  const { previous, builtAt, packageFolder = previewPackageFolder } = options;
  const { content, problems } = readPackageFolder(packageFolder);
  if (content === undefined) return { release: undefined, problems, changed: false };

  const borrowed = !content.items.some(({ kind }) => kind === 'situation');
  if (borrowed) content.items.push(...loadTestPackage().situations);
  const built = buildRelease(previewContent(content), { builtAt });
  const releaseProblems = built.problems.filter(
    (problem) =>
      problem.requirement !== 'SWR-CMS-009' &&
      !isMissingFreeTier(problem) &&
      !(borrowed && problem.requirement === 'SWR-CMS-074'),
  );
  const all = [...problems, ...releaseProblems];
  if (all.length > 0) return { release: undefined, problems: all, changed: false };
  if (previous !== undefined && sameContent(built.release, previous)) {
    return { release: previous, problems: [], changed: false };
  }
  const release = { ...built.release, number: (previous?.number ?? 0) + 1 };
  return { release, problems: [], changed: true };
}

function isMissingFreeTier({ path, requirement }: ContentProblem): boolean {
  return requirement === 'SWR-CMS-038' && path === 'freeTier';
}

/**
 * The items of a package that are not withdrawn, as approved items of its
 * preview package, with the provisions and the course plan of the package.
 */
function previewContent(content: PackageContent): PackageContent {
  const id = previewPackageId(content.definition.id);
  const preview: PackageContent = {
    definition: { ...content.definition, id },
    items: content.items
      .filter(({ state }) => state !== 'withdrawn')
      .map((item) => ({ ...item, package: id, state: 'approved' as const })),
    provisions: content.provisions.map((provision) => ({ ...provision, package: id })),
  };
  if (content.coursePlan !== undefined) preview.coursePlan = { ...content.coursePlan, package: id };
  return preview;
}

/**
 * Whether two previews differ in nothing but their number and the times of
 * their build and publication. It compares them as the file holds them, so a
 * field that is undefined counts as missing.
 */
function sameContent(a: ContentRelease, b: ContentRelease): boolean {
  const content = (release: ContentRelease): unknown => {
    const unpublished = <Item extends { publishedAt: string }>(items: Item[]): Item[] =>
      items.map((item) => ({ ...item, publishedAt: '' }));
    return JSON.parse(
      JSON.stringify({
        ...release,
        number: 0,
        builtAt: '',
        published: {},
        questions: unpublished(release.questions),
        roadSigns: unpublished(release.roadSigns),
        theorySections: unpublished(release.theorySections),
        moments: unpublished(release.moments),
        lessons: unpublished(release.lessons),
        situations: unpublished(release.situations),
      }),
    );
  };
  return isDeepStrictEqual(content(a), content(b));
}
