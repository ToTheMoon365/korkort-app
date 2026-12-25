// The car as it looks some way off: the same car with far fewer triangles, made from its finished model.
import { readFileSync } from 'node:fs';
import { DIR, Model, simplifier } from './model.mjs';
const GONE = new Set(['beam', 'lens', 'glow', 'mirror']),
  COARSE = { paint: 0.007, glass: 0.007, tyre: 0.006, alloy: 0.008, caster: 0.03 };
const file = readFileSync(`${DIR}/car.bin`),
  n = file.readUInt32LE(0),
  head = JSON.parse(file.subarray(4, 4 + n).toString()),
  at = 4 + n,
  m = new Model('car-far');
const slice = (Kind, from, count) =>
  new Kind(
    file.buffer.slice(
      file.byteOffset + from,
      file.byteOffset + from + count * Kind.BYTES_PER_ELEMENT,
    ),
  );
for (const part of head.parts) {
  if (GONE.has(part.material)) continue;
  const P = slice(Float32Array, at + part.p, part.n * 3),
    packed = slice(Int8Array, at + part.na, part.n * 4),
    I = Uint32Array.from(slice(part.wide ? Uint32Array : Uint16Array, at + part.ix, part.i)),
    N = new Float32Array(part.n * 3).map((_, i) => packed[Math.floor(i / 3) * 4 + (i % 3)] / 127),
    [ids] = simplifier.simplifyWithAttributes(
      I,
      P,
      3,
      N,
      3,
      [0.02, 0.02, 0.02],
      null,
      0,
      COARSE[part.material] ?? 0.014,
      ['ErrorAbsolute', 'Prune'],
    ),
    used = [...new Set(ids)],
    where = new Map(used.map((id, i) => [id, i])),
    pick = (from, size) => used.flatMap((id) => [...from.subarray(id * size, id * size + size)]);
  if (!ids.length) continue;
  m.add(
    part.material,
    pick(P, 3),
    pick(N, 3),
    [...ids].map((id) => where.get(id)),
    used.map((id) => packed[id * 4 + 3] / 127),
    part.wheel && { wheel: 1 },
  );
}
m.save(DIR, head.meta);
