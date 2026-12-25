import { Redirect } from 'expo-router';
import type { ComponentType } from 'react';

/**
 * The page of a tester (S50) for haidar@test.se in a development build that
 * signs in with the test server (SWR-APP-334). Metro drops a require in a
 * __DEV__ branch from a production build, so the page never reaches its
 * bundles, which `pnpm check:licences` checks.
 */
let TesterPage: ComponentType | undefined;
if (__DEV__) {
  /* eslint-disable @typescript-eslint/no-require-imports -- an import would put the page into every build */
  const { TesterPage: Page } =
    require('../tester/TesterPage') as typeof import('../tester/TesterPage');
  TesterPage = Page;
  /* eslint-enable @typescript-eslint/no-require-imports */
}

export function TesterScreen() {
  return TesterPage === undefined ? <Redirect href="/" /> : <TesterPage />;
}
