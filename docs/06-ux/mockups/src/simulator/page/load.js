import * as THREE from 'three';
/** Reads a model file: its parts as geometries, with the light that reaches each point. */
export async function load(name) {
  const buf = await (await fetch(new URL(`../models/${name}.bin`, import.meta.url))).arrayBuffer(),
    n = new DataView(buf).getUint32(0, true),
    head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))),
    base = 4 + n;
  for (const p of head.parts) {
    const g = new THREE.BufferGeometry(),
      ib = new THREE.InterleavedBuffer(new Int8Array(buf, base + p.na, p.n * 4), 4);
    g.setAttribute(
      'position',
      new THREE.BufferAttribute(new Float32Array(buf, base + p.p, p.n * 3), 3),
    );
    g.setAttribute('normal', new THREE.InterleavedBufferAttribute(ib, 3, 0, true));
    g.setAttribute('open', new THREE.InterleavedBufferAttribute(ib, 1, 3, true));
    g.setIndex(
      new THREE.BufferAttribute(
        p.wide ? new Uint32Array(buf, base + p.ix, p.i) : new Uint16Array(buf, base + p.ix, p.i),
        1,
      ),
    );
    p.geometry = g;
  }
  return head;
}
export async function seams() {
  const t = new THREE.DataTexture(
    new Uint8Array(
      await (await fetch(new URL('../models/car-seams.raw', import.meta.url))).arrayBuffer(),
    ),
    1024,
    1024,
    THREE.RedFormat,
  );
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}
