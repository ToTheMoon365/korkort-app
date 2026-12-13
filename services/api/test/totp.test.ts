import { describe, expect, it } from 'vitest';

import {
  base32Of,
  codeOf,
  matchingStep,
  newAuthenticatorSecret,
  seal,
  setupUri,
  stepOf,
  unseal,
} from '../src/totp.ts';

// The secret of the test vectors with HMAC-SHA1 in RFC 6238, appendix B.
const secret = Buffer.from('12345678901234567890');
const serviceSecret = 'x'.repeat(40);

describe('codes from an authenticator app (SWR-API-088)', () => {
  it('makes the codes of the test vectors in RFC 6238, in their last six digits', () => {
    for (const [seconds, code] of [
      [59, '287082'],
      [1111111109, '081804'],
      [1111111111, '050471'],
      [1234567890, '005924'],
      [2000000000, '279037'],
      [20000000000, '353130'],
    ] as const) {
      expect(codeOf(secret, stepOf(new Date(seconds * 1000)))).toBe(code);
    }
  });

  it('writes a secret in base32 as RFC 4648 does, without padding', () => {
    const vectors = ['', 'MY', 'MZXQ', 'MZXW6', 'MZXW6YQ', 'MZXW6YTB', 'MZXW6YTBOI'];
    vectors.forEach((text, length) => {
      expect(base32Of(Buffer.from('foobar'.slice(0, length)))).toBe(text);
    });
    expect(base32Of(newAuthenticatorSecret())).toMatch(/^[A-Z2-7]{32}$/);
  });

  it('accepts the code of the step before, the step and the step after, once each', () => {
    const now = new Date(1111111111 * 1000);
    const step = stepOf(now);
    expect(matchingStep(secret, codeOf(secret, step), now, null)).toBe(step);
    expect(matchingStep(secret, codeOf(secret, step - 1), now, null)).toBe(step - 1);
    expect(matchingStep(secret, codeOf(secret, step + 1), now, null)).toBe(step + 1);
    expect(matchingStep(secret, '050 471', now, null)).toBe(step);

    expect(matchingStep(secret, codeOf(secret, step - 2), now, null)).toBeUndefined();
    expect(matchingStep(secret, codeOf(secret, step + 2), now, null)).toBeUndefined();
    expect(matchingStep(secret, codeOf(secret, step), now, step)).toBeUndefined();
    expect(matchingStep(secret, codeOf(secret, step - 1), now, step - 1)).toBeUndefined();
    expect(matchingStep(secret, codeOf(secret, step + 1), now, step)).toBe(step + 1);
    expect(matchingStep(secret, '05047', now, null)).toBeUndefined();
    expect(matchingStep(Buffer.from('another secret'), '050471', now, null)).toBeUndefined();
  });

  it('gives the address that sets up the app', () => {
    expect(setupUri(Buffer.from('foobar'), 'owner@example.org')).toBe(
      'otpauth://totp/Kortklar%3Aowner%40example.org?secret=MZXW6YTBOI&issuer=Kortklar&algorithm=SHA1&digits=6&period=30',
    );
  });
});

describe('the sealed secrets of the authenticator apps (ADR-012)', () => {
  it('opens a sealed secret only with the same service secret and only when it is unchanged', () => {
    const sealed = seal(secret, serviceSecret);
    expect(unseal(sealed, serviceSecret)).toEqual(secret);
    expect(sealed).not.toContain(base32Of(secret));
    expect(sealed).not.toContain(secret.toString('base64url'));
    expect(seal(secret, serviceSecret)).not.toBe(sealed);

    expect(unseal(sealed, 'y'.repeat(40))).toBeUndefined();
    const [iv, tag, data] = sealed.split('.');
    const changed = Buffer.from(data ?? '', 'base64url');
    changed[0] = (changed[0] ?? 0) ^ 1;
    expect(
      unseal([iv, tag, changed.toString('base64url')].join('.'), serviceSecret),
    ).toBeUndefined();
    expect(unseal('not sealed', serviceSecret)).toBeUndefined();
  });
});
