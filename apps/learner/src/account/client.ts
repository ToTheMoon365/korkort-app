// Sign-in with a one-time code by email, through the API's Better Auth routes
// (SWR-APP-081, services/api/README.md). The code has 6 digits and holds for
// 10 minutes; the API answers a request for a code in the same way for every
// address, so the app never tells whether an address has an invitation.

/** The part of `fetch` that the client uses, so that tests can answer as the API. */
export type Fetch = (
  url: string,
  init: { method: 'POST'; headers: Record<string, string>; body: string },
) => Promise<{ status: number; json(): Promise<unknown> }>;

function post(fetch: Fetch, apiUrl: string, route: string, body: unknown, token?: string) {
  const headers: Record<string, string> = { 'content-type': 'application/json' };
  if (token !== undefined) headers.authorization = `Bearer ${token}`;
  return fetch(`${apiUrl.replace(/\/$/, '')}${route}`, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  });
}

export type CodeRequest = 'sent' | 'too many' | 'offline';

/** Asks the API to send a sign-in code to the address. */
export async function requestCode(
  fetch: Fetch,
  apiUrl: string,
  email: string,
): Promise<CodeRequest> {
  try {
    const response = await post(fetch, apiUrl, '/api/auth/email-otp/send-verification-otp', {
      email,
      type: 'sign-in',
    });
    if (response.status === 200) return 'sent';
    return response.status === 429 ? 'too many' : 'offline';
  } catch {
    return 'offline';
  }
}

export type SignInResult =
  | {
      token: string;
      /**
       * Whether this code created the account (SWR-API-107), so that the app
       * gets to know the new learner (SWR-APP-154). An API that does not say
       * so yet counts as an account that exists.
       */
      newAccount: boolean;
      /**
       * The name that the learner chose for the account, or null without
       * one (SWR-API-108), so that the sign-in greets the learner by it also
       * on a new phone (SWR-APP-156). An API that does not say so gives null.
       */
      chosenName: string | null;
    }
  | { refused: 'wrong code' | 'too many attempts' | 'offline' };

/** Signs in with the code from the email, and returns the session token. */
export async function signInWithCode(
  fetch: Fetch,
  apiUrl: string,
  email: string,
  code: string,
): Promise<SignInResult> {
  try {
    const response = await post(fetch, apiUrl, '/api/auth/sign-in/email-otp', { email, otp: code });
    if (response.status === 200) {
      const data: unknown = await response.json();
      const body = typeof data === 'object' && data !== null ? data : {};
      const token: unknown = Reflect.get(body, 'token');
      const newAccount: unknown = Reflect.get(body, 'newAccount');
      const chosenName: unknown = Reflect.get(body, 'chosenName');
      if (typeof token === 'string' && token !== '')
        return {
          token,
          newAccount: newAccount === true,
          chosenName:
            typeof chosenName === 'string' && chosenName.trim() !== '' ? chosenName : null,
        };
      return { refused: 'offline' };
    }
    if (response.status === 403) return { refused: 'too many attempts' };
    return { refused: response.status === 400 ? 'wrong code' : 'offline' };
  } catch {
    return { refused: 'offline' };
  }
}

/** Asks the API to send a code to the new address of the signed-in account (SWR-APP-088). */
export async function requestEmailChange(
  fetch: Fetch,
  apiUrl: string,
  token: string,
  newEmail: string,
): Promise<CodeRequest> {
  try {
    const response = await post(
      fetch,
      apiUrl,
      '/api/auth/email-otp/request-email-change',
      { newEmail },
      token,
    );
    if (response.status === 200) return 'sent';
    return response.status === 429 ? 'too many' : 'offline';
  } catch {
    return 'offline';
  }
}

export type EmailChange = 'changed' | 'wrong code' | 'too many attempts' | 'offline';

/** Changes the address of the signed-in account with the code from the email to the new address. */
export async function changeEmail(
  fetch: Fetch,
  apiUrl: string,
  token: string,
  newEmail: string,
  code: string,
): Promise<EmailChange> {
  try {
    const response = await post(
      fetch,
      apiUrl,
      '/api/auth/email-otp/change-email',
      { newEmail, otp: code },
      token,
    );
    if (response.status === 200) return 'changed';
    if (response.status === 403) return 'too many attempts';
    return response.status === 400 ? 'wrong code' : 'offline';
  } catch {
    return 'offline';
  }
}

/** Ends the session at the API too, as far as the API can be reached. */
export async function signOutAtApi(fetch: Fetch, apiUrl: string, token: string): Promise<void> {
  try {
    await post(fetch, apiUrl, '/api/auth/sign-out', {}, token);
  } catch {
    // The token is gone from the device anyway; the API ends it after 90 days.
  }
}
