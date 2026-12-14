// The app's side of the pilot's checkout (SWR-APP-099, ADR-007). The app asks
// the API for a short-lived checkout token for the signed-in account, and
// opens the web checkout in the browser at the address that the API returns,
// with the token in the fragment (D-126). The buyer chooses the package and
// pays on the web, and the access reaches the app with the next sync.
import type { Fetch } from '../account/client';

export type CheckoutRequest = { url: string } | { refused: 'closed' | 'signed out' | 'offline' };

/**
 * Whether an address from the API is the web checkout with a token: https,
 * with the token in the fragment. The app opens no other kind of address.
 */
export function isCheckoutAddress(url: string): boolean {
  return /^https:\/\/[^\s/?#]+[^\s#]*#token=[\w-]+$/i.test(url);
}

/** Asks the API for the web checkout's address with a checkout token for the session. */
export async function requestCheckout(
  fetch: Fetch,
  apiUrl: string,
  sessionToken: string,
): Promise<CheckoutRequest> {
  try {
    const response = await fetch(`${apiUrl.replace(/\/$/, '')}/api/checkout-tokens`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${sessionToken}` },
      body: '{}',
    });
    // The API takes no payments yet, so there is nothing to buy.
    if (response.status === 503) return { refused: 'closed' };
    if (response.status === 401) return { refused: 'signed out' };
    if (response.status !== 201) return { refused: 'offline' };
    const body: unknown = await response.json();
    const url: unknown =
      typeof body === 'object' && body !== null ? Reflect.get(body, 'url') : undefined;
    return typeof url === 'string' && isCheckoutAddress(url) ? { url } : { refused: 'offline' };
  } catch {
    return { refused: 'offline' };
  }
}
