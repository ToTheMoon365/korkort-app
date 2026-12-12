// The device's session with the API, kept only in expo-secure-store
// (SWR-APP-084): never in the local store, in logs or in crash reports.
import * as SecureStore from 'expo-secure-store';

const tokenKey = 'session.token';
const emailKey = 'session.email';

export interface StoredSession {
  token: string;
  email: string;
}

export async function readSession(): Promise<StoredSession | undefined> {
  const [token, email] = await Promise.all([
    SecureStore.getItemAsync(tokenKey),
    SecureStore.getItemAsync(emailKey),
  ]);
  return token === null || email === null ? undefined : { token, email };
}

export async function writeSession(session: StoredSession): Promise<void> {
  await SecureStore.setItemAsync(tokenKey, session.token);
  await SecureStore.setItemAsync(emailKey, session.email);
}

export async function clearSession(): Promise<void> {
  await SecureStore.deleteItemAsync(tokenKey);
  await SecureStore.deleteItemAsync(emailKey);
}
