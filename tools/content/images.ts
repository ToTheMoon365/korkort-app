// The images that the learner app carries with a bundled release (ADR-011). In
// the pilot, every image is an SVG, which the app draws from its text, so the
// content build writes the SVG text of every image that the release's items
// name to a JSON file next to the release.
import { readFileSync } from 'node:fs';
import path from 'node:path';

import type { ContentRelease } from '@teoriproffs/content-schema';

import { mediaFiles } from './folder.ts';

/** The images of a bundled release, as the learner app reads them. */
export interface BundledImages {
  /** The ID of the release's package. */
  package: string;
  /** The SVG text of each image, by its path in the package folder, such as `media/sign-z1.svg`. */
  images: Record<string, string>;
}

export interface BundledImagesResult {
  images: BundledImages;
  /** Why the app could not draw an image, one line per image. */
  problems: string[];
}

/**
 * The SVG text of every image that the items of `release` name, read from
 * `packageFolder`. Videos are left out: the app shows a text stand-in for
 * them (SWR-APP-052 comes later).
 */
export function bundledImages(release: ContentRelease, packageFolder: string): BundledImagesResult {
  const items = [
    ...release.questions,
    ...release.roadSigns,
    ...release.theorySections,
    ...release.lessons,
  ];
  const files = [...new Set(items.flatMap(mediaFiles))]
    .filter((file) => !file.endsWith('.mp4'))
    .sort();
  const images: Record<string, string> = {};
  const problems: string[] = [];
  for (const file of files) {
    if (!file.endsWith('.svg')) {
      problems.push(
        `${file} is not an SVG. In the pilot, the app shows SVG images only (ADR-011).`,
      );
      continue;
    }
    const svg = readFileSync(path.join(packageFolder, file), 'utf8').trim();
    const problem = svgProblem(svg);
    if (problem === undefined) images[file] = svg;
    else problems.push(`${file} ${problem} (ADR-011).`);
  }
  return { images: { package: release.package.id, images }, problems };
}

/**
 * Why react-native-svg would not draw the SVG as a browser does, or undefined
 * when it would. The app ignores `style` elements, runs no scripts and loads
 * no external files, so an SVG that needs one of them fails here, not on a
 * tester's phone.
 */
export function svgProblem(svg: string): string | undefined {
  if (!/^(?:<\?xml[^>]*\?>\s*)?<svg[\s>]/.test(svg)) return 'does not start with an svg element';
  if (!/<svg[^>]*\sviewBox\s*=/.test(svg)) {
    return 'has no viewBox on its svg element, which the app needs for the aspect ratio';
  }
  if (/<style[\s>]/i.test(svg)) return 'has a style element; use attributes instead';
  if (/<script[\s>]/i.test(svg)) return 'has a script element';
  if (/[\s:]href\s*=\s*["'](?!#)/i.test(svg)) {
    return 'refers to a file outside the SVG; only references such as href="#id" work';
  }
  return undefined;
}

/** The file next to a release file that holds its images: `test-images.json` next to `test-release.json`. */
export function imagesFileOf(releaseFile: string): string {
  if (!releaseFile.endsWith('-release.json')) {
    throw new Error(`${releaseFile} is not a release file whose name ends in -release.json.`);
  }
  return releaseFile.replace(/-release\.json$/, '-images.json');
}

/** The text of an images file, as `pnpm content:dev-release` writes it. */
export function imagesFileText(images: BundledImages): string {
  return `${JSON.stringify(images, null, 2)}\n`;
}
