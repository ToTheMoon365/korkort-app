import path from 'node:path';

import { loadTestPackage } from '@teoriproffs/test-package';
import { describe, expect, it } from 'vitest';

import { developmentReleaseFile, readDevelopmentRelease } from '../content/development.ts';
import { previewReleaseFile } from '../content/preview.ts';

import {
  findPreviewContent,
  findTestContent,
  testContentIds,
  type Bundle,
} from './test-content.ts';

const repoRoot = path.resolve(import.meta.dirname, '../..');
const testIds = testContentIds(loadTestPackage());

/** A bundle with the given code and source paths. */
const bundle = (code: string, sources: string[] = []): Bundle => ({
  name: 'android/entry.hbc',
  code: new TextEncoder().encode(code),
  sources,
});

describe('test content in the bundles', () => {
  it('knows every item and provision of the test package by an ID that only test content has', () => {
    expect(testIds).toHaveLength(90 + 12 + 6 + 9 + 61);
    expect(testIds).toEqual(expect.arrayContaining(['test-q-1-01', 'testforordningen-1-1']));
    expect(
      testIds.filter((id) => !id.startsWith('test-') && !id.startsWith('testforordningen-')),
    ).toEqual([]);
  });

  it('TC-APP-275 finds source files of the test package, of the development release and of the tools of a tester', () => {
    // Metro writes the source paths relative to the repository root.
    const release = path.relative(repoRoot, developmentReleaseFile).replaceAll('\\', '/');
    expect(release).toBe('apps/learner/src/dev/test-release.json');

    const preview = path.relative(repoRoot, previewReleaseFile).replaceAll('\\', '/');
    expect(preview).toBe('apps/learner/src/dev/preview-release.json');

    const testFiles = [
      release,
      preview,
      'packages/test-package/src/index.ts',
      'node_modules/.pnpm/node_modules/@teoriproffs/test-package/src/index.ts',
      'C:\\work\\teoriproffs\\apps\\learner\\src\\dev\\media.ts',
      'apps/learner/src/tester/TesterPage.tsx',
      'apps/learner/src/tester/testServer.ts',
    ];
    const appFiles = [
      'apps/learner/app/_layout.tsx',
      'apps/learner/src/content/releases.ts',
      'apps/learner/src/developer/notes.ts',
      'apps/learner/src/screens/TesterScreen.tsx',
      'packages/local-store/src/content.ts',
      'node_modules/.pnpm/my-test-package@1.0.0/node_modules/my-test-package/index.js',
      '__prelude__',
    ];
    expect(findTestContent([bundle('', [...appFiles, ...testFiles])], testIds)).toEqual(
      testFiles.map((file) => `android/entry.hbc has the file ${file}`),
    );
  });

  it('finds the IDs of test items in the bundled code, where a bundled release shows', () => {
    const code = 'x\u0000question/test-q-1-01\u0000test-sign-12\u0000testforordningen-9-1\u0000y';
    expect(findTestContent([bundle(code)], testIds)).toEqual([
      'android/entry.hbc has 3 IDs of items in the test package, such as test-q-1-01, test-sign-12, testforordningen-9-1',
    ]);
    expect(findTestContent([bundle('SELECT * FROM questions WHERE package = ?')], testIds)).toEqual(
      [],
    );
  });

  it('finds the preview of the car B drafts by the ID of its package (WP-045)', () => {
    expect(readDevelopmentRelease(previewReleaseFile)?.package.id).toBe('se-b-preview');

    const code = 'x\u0000se-b-preview\u0000question/se-b-q-0001\u0000y';
    expect(findPreviewContent([bundle(code)], ['se-b-preview'])).toEqual([
      'android/entry.hbc has the preview package se-b-preview',
    ]);
    // A real release of the package has the same item IDs, but not the ID of the preview.
    const released = 'x\u0000se-b\u0000question/se-b-q-0001\u0000y';
    expect(findPreviewContent([bundle(released)], ['se-b-preview'])).toEqual([]);
  });
});
