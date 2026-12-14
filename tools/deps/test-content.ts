// The synthetic test package is never shipped (test plan, section 5), and
// neither is the preview of the car B drafts (WP-045). The development build
// of the learner app carries a release of each, which Metro keeps out of a
// production build only while the app loads them in a __DEV__ branch. The
// licence check bundles the app for production, and this finds test content
// and the preview in those bundles.
import type { TestPackage } from '@kortklar/test-package';

/** A bundle that Expo exported, with the source paths from its source map. */
export interface Bundle {
  /** The platform and the file name, such as "android/entry-1234.hbc". */
  name: string;
  code: Uint8Array;
  sources: readonly string[];
}

/** The folders of test content, as they appear in the source paths of a bundle. */
const testContentFolders = [
  // The test package, by its folder and by its package name.
  '/packages/test-package/',
  '/@kortklar/test-package/',
  // The development build's own folder: the releases that
  // tools/content/dev-release.ts writes, and the screen gallery (WP-051).
  '/apps/learner/src/dev/',
];

/** The IDs of the items and provisions of the test package. No other content has them. */
export function testContentIds(testPackage: TestPackage): string[] {
  const { questions, roadSigns, theorySections, provisions } = testPackage;
  return [...questions, ...roadSigns, ...theorySections, ...provisions].map(({ id }) => id);
}

/**
 * Lists the test content in the bundles: source files of the test package or
 * the development release, and the IDs of the test package's items in the
 * bundled code. Metro leaves JSON files out of source maps, so a bundled
 * release shows only through its IDs.
 */
export function findTestContent(bundles: readonly Bundle[], testIds: readonly string[]): string[] {
  return bundles.flatMap(({ name, code, sources }) => {
    const files = sources
      .filter((source) => {
        const file = `/${source.replaceAll('\\', '/')}`;
        return testContentFolders.some((folder) => file.includes(folder));
      })
      .map((file) => `${name} has the file ${file}`);
    const text = Buffer.from(code.buffer, code.byteOffset, code.byteLength);
    const ids = testIds.filter((id) => text.includes(id));
    if (ids.length === 0) return files;
    return [
      ...files,
      `${name} has ${String(ids.length)} IDs of items in the test package, such as ${ids.slice(0, 3).join(', ')}`,
    ];
  });
}

/**
 * Lists the bundles that hold the preview of the car B drafts (WP-045), by the
 * ID of its package. Every item and provision of the preview names that ID,
 * while a real release of the package has the same item IDs.
 */
export function findPreviewContent(
  bundles: readonly Bundle[],
  previewPackageIds: readonly string[],
): string[] {
  return bundles.flatMap(({ name, code }) => {
    const text = Buffer.from(code.buffer, code.byteOffset, code.byteLength);
    return previewPackageIds
      .filter((id) => text.includes(id))
      .map((id) => `${name} has the preview package ${id}`);
  });
}
