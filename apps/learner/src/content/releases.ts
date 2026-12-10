/**
 * The content releases that this build of the app carries, unread, for the
 * local store to install (SWR-APP-002). A production build carries none yet.
 *
 * The development build carries the release of the synthetic test package
 * (test plan, section 5), so that the app can be tried before the first real
 * release exists. Metro removes the branch, and the release with it, from a
 * production build, where `__DEV__` is false. `pnpm check:licences` fails if
 * the release ever reaches a production bundle.
 */
export function bundledReleases(): unknown[] {
  if (__DEV__) {
    // eslint-disable-next-line @typescript-eslint/no-require-imports -- an import would put the release into every build, while Metro drops a require in a __DEV__ branch from a production build
    const release: unknown = require('../dev/test-release.json');
    return [release];
  }
  return [];
}
