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
  return typeof value === 'string' && value !== '' ? value : undefined;
}
