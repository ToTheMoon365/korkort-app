/**
 * A UUID version 7 (RFC 9562): 48 bits of milliseconds since 1970, then 74
 * random bits. IDs made later sort later, so events keep their order when
 * they are synchronised (ADR-001, principle 3). The caller gives the random
 * bytes, from expo-crypto in the app.
 */
export function uuidV7(now: number, random: Uint8Array): string {
  if (random.length < 10) throw new Error('A UUID version 7 needs 10 random bytes.');
  if (!Number.isInteger(now) || now < 0 || now >= 2 ** 48) {
    throw new Error(`${String(now)} is not a time in milliseconds that fits in 48 bits.`);
  }
  const at = (index: number) => random[index] ?? 0;
  const bytes = new Uint8Array(16);
  let time = now;
  for (let index = 5; index >= 0; index -= 1) {
    bytes[index] = time % 256;
    time = Math.floor(time / 256);
  }
  bytes[6] = 0x70 | (at(0) & 0x0f);
  bytes[7] = at(1);
  bytes[8] = 0x80 | (at(2) & 0x3f);
  for (let index = 9; index < 16; index += 1) bytes[index] = at(index - 6);
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}
