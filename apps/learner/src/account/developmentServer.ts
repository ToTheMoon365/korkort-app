// The server that a development build without the API's address signs in with
// (D-137): the test server among what a tester has, which no release contains
// (SWR-APP-335). Metro drops a require in a __DEV__ branch from a production
// build, and `pnpm check:licences` fails if anything of it is in the bundles.
import type { Fetch } from './client';

interface DevelopmentServer {
  /** The address that stands for the server. It names no real host. */
  url: string;
  fetch: Fetch;
}

/** The test server, or undefined in a release. */
export function developmentServer(): DevelopmentServer | undefined {
  if (__DEV__) {
    /* eslint-disable @typescript-eslint/no-require-imports -- an import would put the server into every build */
    const { sharedTestServer } =
      require('../tester/testServer') as typeof import('../tester/testServer');
    /* eslint-enable @typescript-eslint/no-require-imports */
    return sharedTestServer();
  }
  return undefined;
}
