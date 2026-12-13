import Constants from 'expo-constants';

/**
 * The address of the API from the app's configuration (`extra.apiUrl` in
 * app.json), or undefined while the pilot's server does not run yet, which
 * comes last (D-116). Without it, the app works without an account.
 */
export function apiUrl(): string | undefined {
  const extra: unknown = Constants.expoConfig?.extra;
  const value: unknown =
    typeof extra === 'object' && extra !== null ? Reflect.get(extra, 'apiUrl') : undefined;
  return typeof value === 'string' ? allowedApiUrl(value, __DEV__) : undefined;
}

/**
 * The address when the app may connect to it. The app connects to the API
 * only over https, which the API serves with TLS 1.2 or later (SWR-APP-139,
 * SWR-API-086). A development build may also use http, for an API that a
 * developer runs on a computer in the local network. A production build
 * then works without an account rather than send anything in clear text.
 */
export function allowedApiUrl(address: string, development: boolean): string | undefined {
  if (/^https:\/\/[^\s/?#]+/i.test(address)) return address;
  return development && /^http:\/\/[^\s/?#]+/i.test(address) ? address : undefined;
}
