/**
 * The content releases that this build of the app carries, unread, for the
 * local store to install (SWR-APP-002). A production build carries none yet.
 *
 * The development build carries two releases, so that the app can be tried
 * before the first real release exists:
 *
 * - the preview of the car B drafts, as the package `se-b-preview`, so that
 *   the PO can try the app with the real questions while they are drafted
 *   (WP-045);
 * - the release of the synthetic test package (test plan, section 5), which
 *   the automated tests use.
 *
 * Metro removes the branch, and the releases with it, from a production
 * build, where `__DEV__` is false. `pnpm check:licences` fails if either
 * release ever reaches a production bundle.
 */
export function bundledReleases(): unknown[] {
  if (__DEV__) {
    /* eslint-disable @typescript-eslint/no-require-imports -- an import would put the releases into every build, while Metro drops a require in a __DEV__ branch from a production build */
    const preview: unknown = require('../dev/preview-release.json');
    const test: unknown = require('../dev/test-release.json');
    /* eslint-enable @typescript-eslint/no-require-imports */
    return [preview, test];
  }
  return [];
}
