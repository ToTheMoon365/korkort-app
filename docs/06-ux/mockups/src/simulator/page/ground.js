import * as THREE from 'three';
import { clamp, mix, random } from './flat.js';
export const TIME = { value: 0 },
  WEATHER = { wet: { value: 0 }, snow: { value: 0 }, rain: { value: 0 } };
export const SPAN = 120,
  PIX = 2048; // the ground's map: metres and points

// ---------------------------------------------------------------- noise that tiles, as one picture
let noise = null;
export function noiseMap() {
  if (noise) return noise;
  const N = 512,
    r = random(7),
    out = new Uint8Array(N * N * 4),
    lattice = (n) => {
      const g = new Float32Array(n * n);
      for (let i = 0; i < n * n; i++) g[i] = r();
      return (x, y) => {
        const u = x * n,
          v = y * n,
          i = Math.floor(u),
          j = Math.floor(v),
          a = u - i,
          b = v - j,
          p = a * a * (3 - 2 * a),
          q = b * b * (3 - 2 * b),
          at = (k, l) => g[(((k % n) + n) % n) + (((l % n) + n) % n) * n];
        return mix(mix(at(i, j), at(i + 1, j), p), mix(at(i, j + 1), at(i + 1, j + 1), p), q);
      };
    };
  const L = [4, 8, 16, 32, 64, 128, 256].map(lattice),
    soft = (x, y) => 0.45 * L[0](x, y) + 0.27 * L[1](x, y) + 0.16 * L[2](x, y) + 0.12 * L[3](x, y),
    fine = (x, y) => 0.35 * L[4](x, y) + 0.35 * L[5](x, y) + 0.3 * L[6](x, y);
  const H = new Float32Array(N * N);
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) H[j * N + i] = fine(i / N, j / N) * 0.6 + r() * 0.4;
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const k = 4 * (j * N + i),
        h = (a, b) => H[((b + N) % N) * N + ((a + N) % N)];
      out[k] = 255 * soft(i / N, j / N);
      out[k + 1] = 255 * clamp(0.5 + (h(i + 1, j) - h(i - 1, j)) * 0.9, 0, 1);
      out[k + 2] = 255 * clamp(0.5 + (h(i, j + 1) - h(i, j - 1)) * 0.9, 0, 1);
      out[k + 3] = 255 * H[j * N + i];
    }
  noise = new THREE.DataTexture(out, N, N, THREE.RGBAFormat);
  noise.wrapS = noise.wrapT = THREE.RepeatWrapping;
  noise.minFilter = THREE.LinearMipmapLinearFilter;
  noise.magFilter = THREE.LinearFilter;
  noise.generateMipmaps = true;
  noise.anisotropy = 8;
  noise.needsUpdate = true;
  return noise;
}

// ---------------------------------------------------------------- the shapes of the paint on the road, as distances

/** Works out the map of the ground: the edge of the road, the paint, the walk and the tracks of the wheels. */
export function groundMap(plan) {
  const n = PIX,
    k = SPAN / n,
    D = new Uint8Array(n * n * 4),
    edge = new Float32Array(n * n),
    paint = new Float32Array(n * n).fill(1);
  const c = 4,
    m = n / c + 2,
    E = new Float32Array(m * m),
    T = new Float32Array(m * m),
    W = new Float32Array(m * m),
    q0 = (i) => ((i - 1) * c + 0.5 * c) * k - SPAN / 2;
  for (let j = 0; j < m; j++)
    for (let i = 0; i < m; i++) {
      const x = q0(i),
        y = q0(j),
        e = plan.road(x, y);
      E[j * m + i] = e;
      if (e < 1) T[j * m + i] = plan.track(x, y);
      if (e > -1) W[j * m + i] = clamp(plan.walk(x, y, e), 0, 1);
    }
  const soft = (F, i, j) => {
    const u = (i + 0.5) / c + 0.5,
      v = (j + 0.5) / c + 0.5,
      a = Math.floor(u),
      b = Math.floor(v),
      s = u - a,
      t = v - b,
      p = b * m + a;
    return (F[p] * (1 - s) + F[p + 1] * s) * (1 - t) + (F[p + m] * (1 - s) + F[p + m + 1] * s) * t;
  };
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) edge[j * n + i] = soft(E, i, j);
  for (const s of plan.paint) {
    const q = 0.3,
      i0 = clamp(Math.floor((s.box[0] - q + SPAN / 2) / k), 0, n - 1),
      i1 = clamp(Math.ceil((s.box[2] + q + SPAN / 2) / k), 0, n - 1),
      j0 = clamp(Math.floor((s.box[1] - q + SPAN / 2) / k), 0, n - 1),
      j1 = clamp(Math.ceil((s.box[3] + q + SPAN / 2) / k), 0, n - 1);
    for (let j = j0; j <= j1; j++)
      for (let i = i0; i <= i1; i++) {
        const v = s.d((i + 0.5) * k - SPAN / 2, (j + 0.5) * k - SPAN / 2);
        if (v < paint[j * n + i]) paint[j * n + i] = v;
      }
  }
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const q = j * n + i,
        x = (i + 0.5) * k - SPAN / 2,
        y = (j + 0.5) * k - SPAN / 2;
      D[4 * q] = clamp(128 + (edge[q] / 3) * 127, 0, 255);
      D[4 * q + 1] = clamp(128 + (paint[q] / 0.25) * 127, 0, 255);
      D[4 * q + 2] = clamp((edge[q] < 0 ? soft(T, i, j) : soft(W, i, j)) * 255, 0, 255);
      D[4 * q + 3] = 255;
    }
  const t = new THREE.DataTexture(D, n, n, THREE.RGBAFormat);
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}
/** The lines where the road ends, with the land on their left. */
export function edges(plan, reach = 46) {
  const h = 0.4,
    n = Math.ceil((2 * reach) / h),
    at = (i) => -reach + i * h,
    F = new Float32Array((n + 1) ** 2);
  for (let j = 0; j <= n; j++)
    for (let i = 0; i <= n; i++) F[j * (n + 1) + i] = plan.road(at(i), at(j));
  const next = new Map(),
    key = (p) => p[2];
  const cross = (i, j, di, dj) => {
    const a = F[j * (n + 1) + i],
      b = F[(j + dj) * (n + 1) + i + di],
      t = a / (a - b);
    return [at(i) + di * h * t, at(j) + dj * h * t, `${i},${j},${di}`];
  };
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const v = [
          F[j * (n + 1) + i],
          F[j * (n + 1) + i + 1],
          F[(j + 1) * (n + 1) + i + 1],
          F[(j + 1) * (n + 1) + i],
        ],
        c = v.reduce((s, q, k) => s + (q < 0 ? 1 << k : 0), 0);
      if (!c || c === 15) continue;
      const E = [
          () => cross(i, j, 1, 0),
          () => cross(i + 1, j, 0, 1),
          () => cross(i, j + 1, 1, 0),
          () => cross(i, j, 0, 1),
        ],
        T = {
          1: [[3, 0]],
          2: [[0, 1]],
          3: [[3, 1]],
          4: [[1, 2]],
          5: [
            [3, 2],
            [1, 0],
          ],
          6: [[0, 2]],
          7: [[3, 2]],
          8: [[2, 3]],
          9: [[2, 0]],
          10: [
            [2, 1],
            [0, 3],
          ],
          11: [[2, 1]],
          12: [[1, 3]],
          13: [[1, 0]],
          14: [[0, 3]],
        }[c];
      for (const [a, b] of T) {
        const p = E[a](),
          q = E[b]();
        next.set(key(p), [p, q]);
      }
    }
  const used = new Set(),
    into = new Set([...next.values()].map(([, q]) => key(q))),
    starts = [...next.keys()].filter((k) => !into.has(k)),
    out = [];
  for (const s of [...starts, ...next.keys()]) {
    if (used.has(s)) continue;
    const line = [];
    let k = s;
    while (next.has(k) && !used.has(k)) {
      used.add(k);
      const [p, q] = next.get(k);
      line.push(p);
      k = key(q);
      if (!next.has(k)) line.push(q);
    }
    if (line.length < 4) continue;
    if (k === s) line.push(line[0]);
    for (const p of line)
      for (let it = 0; it < 2; it++) {
        const e = 0.02,
          [x, y] = p,
          d = plan.road(x, y),
          gx = (plan.road(x + e, y) - plan.road(x - e, y)) / (2 * e),
          gy = (plan.road(x, y + e) - plan.road(x, y - e)) / (2 * e),
          l = gx * gx + gy * gy || 1;
        if (Math.abs(d) < 0.3) {
          p[0] -= (d * gx) / l;
          p[1] -= (d * gy) / l;
        }
      }
    out.push(line);
  }
  return out;
}
/** The kerb: a stone edge with a round corner along those lines. */
export function kerbs(plan, high = 0.12) {
  const P = [],
    N = [],
    I = [],
    U = [];
  const prof = [
    [0, -0.02, -1, 0],
    [0.0, high * 0.8, -1, 0.1],
    [0.012, high * 0.94, -0.75, 0.65],
    [0.035, high + 0.004, -0.15, 1],
    [0.165, high + 0.004, 0, 1],
    [0.165, high - 0.03, 1, 0],
  ];
  for (const line of edges(plan)) {
    let len = 0;
    const base = P.length / 3,
      m = prof.length;
    line.forEach((p, i) => {
      const [x, y] = p,
        e = 0.05;
      let gx = plan.road(x + e, y) - plan.road(x - e, y),
        gy = plan.road(x, y + e) - plan.road(x, y - e);
      const l = Math.hypot(gx, gy) || 1;
      gx /= l;
      gy /= l;
      if (i) len += Math.hypot(x - line[i - 1][0], y - line[i - 1][1]);
      for (const [o, z, a, b] of prof) {
        P.push(x + gx * o, y + gy * o, z);
        N.push(gx * a, gy * a, b);
        U.push(len, o + z);
      }
    });
    for (let i = 0; i < line.length - 1; i++)
      for (let j = 0; j < m - 1; j++) {
        const a = base + i * m + j,
          b = a + m;
        I.push(a, a + 1, b, a + 1, b + 1, b);
      }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setIndex(I);
  return g;
}

const COMMON = `uniform sampler2D groundTex, noiseTex; uniform float wet, snow, rainy, clock; varying vec3 vWorld;
vec4 gmap(vec2 p) { return texture2D(groundTex, p / ${SPAN.toFixed(1)} + 0.5); }
float edgeOf(vec4 m) { return (m.r * 255.0 - 128.0) / 127.0 * 3.0; } float paintOf(vec4 m) { return (m.g * 255.0 - 128.0) / 127.0 * 0.25; }
vec4 nz(vec2 p) { return texture2D(noiseTex, p); }
float ripple(vec2 p, float t) { vec2 c = floor(p), f = fract(p) - 0.5; vec4 r = nz(c * 0.0371 + 0.013); float k = fract(t * 1.3 + r.r * 7.0 + r.a * 3.0), d = length(f - (r.gb - 0.5) * 0.5); return sin((d - k * 0.45) * 60.0) * smoothstep(0.06, 0.0, abs(d - k * 0.45)) * (1.0 - k); }`;
/** The road and the land in one drawing: a point on the ground knows what it is from the map. */
export function groundMaterial(map, land, colours) {
  const m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1 }),
    u = {
      groundTex: { value: map },
      noiseTex: { value: noiseMap() },
      wet: WEATHER.wet,
      snow: WEATHER.snow,
      rainy: WEATHER.rain,
      clock: TIME,
      grassA: { value: new THREE.Color(colours?.grass || '#5f8a35') },
      grassB: { value: new THREE.Color(colours?.dry || '#8f9a4a') },
    };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWorld;')
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvWorld = (modelMatrix * vec4(position, 1.0)).xyz;',
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\n${COMMON}\nuniform vec3 grassA, grassB; float gRough; vec3 gNorm; float gMetal;`,
      )
      .replace(
        '#include <color_fragment>',
        land
          ? `
vec2 p = vWorld.xy; vec4 m = gmap(p); float d = edgeOf(m); if (d < 0.13) discard; vec4 a = nz(p * 0.021), b = nz(p * 0.13), c = nz(p * 0.9), e = nz(p * 3.1); float walk = smoothstep(0.46, 0.54, m.b), aaw = fwidth(m.b);
vec3 grass = mix(grassA, grassB, smoothstep(0.35, 0.75, a.r + (b.r - 0.5) * 0.7)); grass *= 0.62 + 0.75 * (c.a * 0.55 + e.a * 0.45); grass = mix(grass, vec3(0.20, 0.15, 0.09), smoothstep(0.66, 0.8, b.r + (e.a - 0.5) * 0.25) * 0.35);
vec3 path = vec3(0.36, 0.355, 0.345) * (0.8 + 0.28 * e.a + 0.16 * (c.a - 0.5)) * (0.88 + 0.24 * a.r); vec3 col = mix(grass, path, walk); gNorm = normalize(vec3((e.gb - 0.5) * mix(1.1, 0.35, walk) + (c.gb - 0.5) * mix(0.9, 0.1, walk), 1.0)); gRough = mix(0.95, 0.88, walk);
col = mix(col, col * vec3(0.5, 0.52, 0.56), wet * mix(0.4, 0.85, walk)); gRough = mix(gRough, mix(0.8, 0.22 + 0.3 * smoothstep(0.35, 0.6, b.r), walk), wet);
float cover = smoothstep(0.0, 0.35, snow * 1.5 - (e.a * 0.35 + b.r * 0.35) * (1.0 - walk * 0.2)); col = mix(col, vec3(0.86, 0.9, 0.96) * (0.93 + 0.09 * c.a), cover); gNorm = normalize(mix(gNorm, vec3((b.gb - 0.5) * 0.35 + (c.gb - 0.5) * 0.12, 1.0), cover)); gRough = mix(gRough, 0.72, cover); diffuseColor.rgb = col;`
          : `
vec2 p = vWorld.xy; vec4 m = gmap(p); float d = edgeOf(m), pd = paintOf(m), tr = m.b; vec4 a = nz(p * 0.017), b = nz(p * 0.11), c = nz(p * 1.3), e = nz(p * 4.7), g = nz(p * 0.043 + 0.4);
vec4 h = nz(p * 9.7 + 0.3); float old = 0.86 + 0.42 * (a.r - 0.5) + 0.26 * (b.r - 0.5) + 0.12 * (c.r - 0.5), chip = e.a * 0.5 + h.a * 0.5; vec3 col = vec3(0.168, 0.164, 0.157) * old * (0.42 + 1.16 * chip); col += vec3(0.20, 0.19, 0.17) * smoothstep(0.70, 0.86, chip); col *= 1.0 + tr * (0.10 + 0.10 * (b.r - 0.5)); float oil = smoothstep(0.62, 0.8, nz(p * 0.31 + 0.7).r) * (1.0 - tr); col *= 1.0 - 0.16 * oil; col *= mix(1.0, 0.74, smoothstep(0.55, 0.0, -d) * (0.5 + 0.5 * b.r));
vec4 g2 = nz(p * 0.21 + g.rg * 0.4); float crack = (1.0 - smoothstep(0.0, 0.006 + fwidth(g2.r) * 0.8, abs(g2.r - 0.5))) * smoothstep(0.60, 0.72, a.r) ; col *= 1.0 - 0.42 * crack;
gNorm = normalize(vec3((e.gb - 0.5) * 0.62 + (c.gb - 0.5) * 0.22, 1.0)); gRough = 0.93 - 0.08 * tr; float aa = max(fwidth(pd), 0.002), mark = (1.0 - smoothstep(-aa, aa, pd)) * (1.0 - 0.75 * smoothstep(0.55, 0.78, c.a * 0.5 + b.r * 0.62 + tr * 0.06)); col = mix(col, vec3(0.80, 0.80, 0.77) * (0.86 + 0.2 * e.a), mark * 0.94); gRough = mix(gRough, 0.62, mark);
float pool = smoothstep(0.50, 0.60, a.r * 0.55 + b.r * 0.45 + 0.10 * smoothstep(0.9, 0.0, -d) + 0.05 * tr) * wet; col *= mix(vec3(1.0), vec3(0.50, 0.51, 0.54), wet * (1.0 - 0.45 * mark)); gRough = mix(gRough, mix(0.34, 0.035, pool), wet * 0.96); gNorm = normalize(mix(gNorm, vec3(0.0, 0.0, 1.0), max(pool, wet * 0.6))); if (rainy > 0.0) { float r1 = ripple(p * 3.1, clock) + ripple(p * 4.3 + 9.0, clock * 1.2 + 0.4); gNorm = normalize(gNorm + vec3(vec2(dFdx(r1), dFdy(r1)) * 0.0 + r1 * 0.10 * (b.gb - 0.2), 0.0) * rainy * (0.35 + pool)); }
float ruts = smoothstep(0.30, 0.75, tr + (b.r - 0.5) * 0.5), lay = smoothstep(0.05, 0.75, snow * 1.25 - ruts * 0.72 + (c.a - 0.5) * 0.35 + (b.r - 0.5) * 0.45); vec3 sno = mix(vec3(0.60, 0.63, 0.68), vec3(0.86, 0.9, 0.96), smoothstep(0.25, 0.95, lay)) * (0.92 + 0.1 * e.a); col = mix(col * mix(1.0, 0.72, snow), sno, lay); gRough = mix(mix(gRough, 0.42, snow), 0.66, lay); gNorm = normalize(mix(gNorm, vec3((c.gb - 0.5) * 0.5 + (b.gb - 0.5) * 0.4, 1.0), lay)); diffuseColor.rgb = col;`,
      )
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = gRough;')
      .replace(
        '#include <normal_fragment_begin>',
        'float faceDirection = 1.0; vec3 normal = normalize((viewMatrix * vec4(normalize(gNorm), 0.0)).xyz); vec3 nonPerturbedNormal = normalize((viewMatrix * vec4(0.0, 0.0, 1.0, 0.0)).xyz);',
      )
      .replace('#include <normal_fragment_maps>', '');
  };
  m.customProgramCacheKey = () => (land ? 'land' : 'road');
  return m;
}
export function stoneMaterial() {
  const m = new THREE.MeshStandardMaterial({
    color: '#a19e98',
    roughness: 0.85,
    side: THREE.DoubleSide,
  });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, {
      noiseTex: { value: noiseMap() },
      wet: WEATHER.wet,
      snow: WEATHER.snow,
    });
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWorld; varying vec2 vRun;')
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvWorld = (modelMatrix * vec4(position, 1.0)).xyz; vRun = uv;',
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec3 vWorld; varying vec2 vRun; uniform sampler2D noiseTex; uniform float wet, snow;',
      )
      .replace(
        '#include <color_fragment>',
        `vec4 e = texture2D(noiseTex, vWorld.xy * 5.3 + vWorld.z), b = texture2D(noiseTex, vWorld.xy * 0.3); float joint = 1.0 - smoothstep(0.004, 0.012, abs(fract(vRun.x) - 0.5) * 1.0 < 0.02 ? abs(fract(vRun.x) - 0.5) : 1.0); diffuseColor.rgb *= (0.72 + 0.5 * e.a) * (0.85 + 0.3 * b.r) * (1.0 - 0.55 * joint) * mix(0.62, 1.0, smoothstep(0.0, 0.09, vWorld.z)) * mix(1.0, 0.6, wet); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.9, 0.96), smoothstep(0.35, 0.6, snow) * smoothstep(0.08, 0.11, vWorld.z));`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        'float roughnessFactor = mix(roughness, 0.3, wet);',
      );
  };
  return m;
}
