// The second factor of staff accounts (SWR-API-088, ADR-012): time-based
// one-time codes from an authenticator app (RFC 6238), with HMAC-SHA1, six
// digits and steps of 30 seconds, as the common authenticator apps make
// them. The database keeps each secret sealed with a key from the service's
// secret, so that a copy of the database alone does not give the codes.
import {
  createCipheriv,
  createDecipheriv,
  createHmac,
  hkdfSync,
  randomBytes,
  timingSafeEqual,
} from 'node:crypto';

const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

/** The length of a step in milliseconds. */
const stepMs = 30_000;

/** A code is valid in its own step and in the steps before and after it, for clocks that differ. */
const allowedDrift = 1;

/** Bytes in base32 without padding (RFC 4648), as authenticator apps take a secret. */
export function base32Of(bytes: Uint8Array): string {
  let bits = 0;
  let value = 0;
  let text = '';
  for (const byte of bytes) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      text += alphabet.charAt((value >>> (bits - 5)) & 31);
      bits -= 5;
    }
  }
  if (bits > 0) text += alphabet.charAt((value << (5 - bits)) & 31);
  return text;
}

/** A new secret of 160 bits, the length that RFC 4226 recommends. */
export function newAuthenticatorSecret(): Buffer {
  return randomBytes(20);
}

/** The step of 30 seconds that holds the time. */
export function stepOf(time: Date): number {
  return Math.floor(time.getTime() / stepMs);
}

/** The code of a step (RFC 6238 with HMAC-SHA1 and six digits). */
export function codeOf(secret: Uint8Array, step: number): string {
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(step));
  const digest = createHmac('sha1', secret).update(counter).digest();
  const offset = digest.readUInt8(digest.length - 1) & 0x0f;
  const binary = digest.readUInt32BE(offset) & 0x7fffffff;
  return String(binary % 1_000_000).padStart(6, '0');
}

/**
 * The step whose code the person typed, or undefined when the code is
 * wrong. A step at or before `lastStep`, whose code was used already, never
 * matches, so that a code works only once (RFC 6238, section 5.2).
 */
export function matchingStep(
  secret: Uint8Array,
  code: string,
  now: Date,
  lastStep: number | null,
): number | undefined {
  const typed = Buffer.from(code.replaceAll(/\s/g, ''));
  const current = stepOf(now);
  for (let step = current - allowedDrift; step <= current + allowedDrift; step++) {
    if (lastStep !== null && step <= lastStep) continue;
    const expected = Buffer.from(codeOf(secret, step));
    if (typed.length === expected.length && timingSafeEqual(typed, expected)) return step;
  }
  return undefined;
}

/** The address that sets up an authenticator app, which a QR code can also show. */
export function setupUri(secret: Uint8Array, email: string): string {
  const label = encodeURIComponent(`Kortklar:${email}`);
  return `otpauth://totp/${label}?secret=${base32Of(secret)}&issuer=Kortklar&algorithm=SHA1&digits=6&period=30`;
}

/** The key that seals the secrets, derived from the service's secret. */
function sealingKey(serviceSecret: string): Buffer {
  return Buffer.from(hkdfSync('sha256', serviceSecret, '', 'kortklar staff authenticator', 32));
}

/** A secret sealed with AES-256-GCM, as text for the database. */
export function seal(secret: Uint8Array, serviceSecret: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', sealingKey(serviceSecret), iv);
  const sealed = Buffer.concat([cipher.update(secret), cipher.final()]);
  return [iv, cipher.getAuthTag(), sealed].map((part) => part.toString('base64url')).join('.');
}

/** The secret in a sealed text, or undefined when another key sealed it or it was changed. */
export function unseal(text: string, serviceSecret: string): Buffer | undefined {
  const [iv, tag, sealed] = text.split('.').map((part) => Buffer.from(part, 'base64url'));
  if (iv === undefined || tag === undefined || sealed === undefined) return undefined;
  try {
    const decipher = createDecipheriv('aes-256-gcm', sealingKey(serviceSecret), iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(sealed), decipher.final()]);
  } catch {
    return undefined;
  }
}
