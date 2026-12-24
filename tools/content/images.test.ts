// The images that the learner app carries with its bundled releases (ADR-011).
import { existsSync, readFileSync } from 'node:fs';

import type { ContentRelease } from '@teoriproffs/content-schema';
import { testPackageFolder } from '@teoriproffs/test-package';
import { describe, expect, it } from 'vitest';

import { developmentReleaseFile, readDevelopmentRelease } from './development.ts';
import { bundledImages, imagesFileOf, imagesFileText, svgProblem } from './images.ts';
import { previewPackageFolder, previewReleaseFile } from './preview.ts';

const sign =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="40"/></svg>';

function testRelease(): ContentRelease {
  const release = readDevelopmentRelease();
  if (release === undefined) throw new Error('The app has no development release.');
  return release;
}

describe('the SVG check', () => {
  it('accepts an SVG with a viewBox, also after an XML declaration and with internal references', () => {
    expect(svgProblem(sign)).toBeUndefined();
    expect(svgProblem(`<?xml version="1.0" encoding="UTF-8"?>\n${sign}`)).toBeUndefined();
    expect(
      svgProblem(
        '<svg viewBox="0 0 10 10"><defs><path id="p" d="M0 0h10"/></defs><use href="#p"/></svg>',
      ),
    ).toBeUndefined();
  });

  it.each([
    ['<html><svg viewBox="0 0 10 10"/></html>', 'does not start with an svg element'],
    ['<svg width="10" height="10"/>', 'has no viewBox'],
    ['<svg viewBox="0 0 10 10"><style>circle { fill: red }</style></svg>', 'has a style element'],
    ['<svg viewBox="0 0 10 10"><script>alert(1)</script></svg>', 'has a script element'],
    ['<svg viewBox="0 0 10 10"><image href="sign.png"/></svg>', 'refers to a file outside'],
    ['<svg viewBox="0 0 10 10"><use xlink:href="other.svg#p"/></svg>', 'refers to a file outside'],
  ])('refuses %s', (svg, problem) => {
    expect(svgProblem(svg)).toContain(problem);
  });
});

describe('the images of a bundled release', () => {
  it('holds the SVG text of every image that the items name, but no video', () => {
    const { images, problems } = bundledImages(testRelease(), testPackageFolder);

    expect(problems).toEqual([]);
    expect(images.package).toBe('test');
    const files = Object.keys(images.images);
    expect(files).toEqual(
      Array.from({ length: 12 }, (_, index) => `media/sign-z${String(index + 1)}.svg`).sort(),
    );
    for (const svg of Object.values(images.images)) expect(svgProblem(svg)).toBeUndefined();
  });

  it('refuses an image that is not an SVG', () => {
    const release = testRelease();
    const [first, ...rest] = release.questions;
    if (first === undefined) throw new Error('The test package has no questions.');
    const withPhoto: ContentRelease = {
      ...release,
      questions: [
        { ...first, media: { type: 'image', file: 'media/photo.png', neededToAnswer: false } },
        ...rest,
      ],
    };

    expect(bundledImages(withPhoto, testPackageFolder).problems).toEqual([
      'media/photo.png is not an SVG. In the pilot, the app shows SVG images only (ADR-011).',
    ]);
  });

  it('names the images file after the release file', () => {
    expect(imagesFileOf('/app/src/dev/test-release.json')).toBe('/app/src/dev/test-images.json');
    expect(() => imagesFileOf('/app/src/dev/test.json')).toThrow('is not a release file');
  });

  it.each([
    ['the test package', developmentReleaseFile, testPackageFolder],
    ['the preview of the car B drafts', previewReleaseFile, previewPackageFolder],
  ])('are up to date in the learner app for %s', (_name, releaseFile, folder) => {
    const release = readDevelopmentRelease(releaseFile);
    if (release === undefined) throw new Error(`${releaseFile} is missing.`);
    const file = imagesFileOf(releaseFile);
    const { images, problems } = bundledImages(release, folder);

    expect(problems).toEqual([]);
    expect(
      existsSync(file) ? readFileSync(file, 'utf8') : undefined,
      `${file} is not up to date. Run \`pnpm content:dev-release\`.`,
    ).toBe(imagesFileText(images));
  });
});
