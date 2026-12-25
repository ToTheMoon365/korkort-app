import * as THREE from 'three';
import { random } from './flat.js';
import { TIME, WEATHER, noiseMap } from './ground.js';
export const NIGHT = { value: 0 };
const patch = (m, key, colour, extra = '') => {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, {
      noiseTex: { value: noiseMap() },
      snow: WEATHER.snow,
      wet: WEATHER.wet,
    });
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec2 vM; varying vec3 vWN; varying vec3 vWP;',
      )
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvM = uv; vWN = normalize(mat3(modelMatrix) * normal); vWP = (modelMatrix * vec4(position, 1.0)).xyz;',
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec2 vM; varying vec3 vWN; varying vec3 vWP; uniform sampler2D noiseTex; uniform float snow, wet; vec2 tilt = vec2(0.0);',
      )
      .replace(
        '#include <color_fragment>',
        `${colour}
{ float sn = smoothstep(0.35, 0.75, vWN.z) * smoothstep(0.15, 0.6, snow); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.9, 0.96), sn); tilt *= 1.0 - 0.8 * sn; diffuseColor.rgb *= mix(1.0, 0.78, wet * (1.0 - sn)); }`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `{ vec3 wn = normalize(vWN), tu = normalize(abs(wn.z) > 0.95 ? vec3(1.0, 0.0, 0.0) : cross(vec3(0.0, 0.0, 1.0), wn)), tv = cross(wn, tu); wn = normalize(wn + tu * tilt.x + tv * tilt.y); normal = normalize((viewMatrix * vec4(wn, 0.0)).xyz); } ${extra}`,
      );
  };
  m.customProgramCacheKey = () => key;
  return m;
};
const std = (o) => new THREE.MeshStandardMaterial(o);
/** Wooden boards that stand, with a narrow board over each joint. */
export const boards = (colour) =>
  patch(
    std({ color: colour, roughness: 0.86 }),
    'boards',
    `float k = vM.x / 0.19, f = fract(k), aw = fwidth(k), id = floor(k); vec4 q = texture2D(noiseTex, vec2(vM.x * 0.9, vM.y * 0.06)), q2 = texture2D(noiseTex, vec2(id * 0.173, vM.y * 0.021)); float e1 = smoothstep(0.0, 0.02 + aw, abs(f - 0.36)), e2 = smoothstep(0.0, 0.02 + aw, abs(f - 0.64)), fade = clamp(1.4 - aw * 5.0, 0.0, 1.0); diffuseColor.rgb *= (0.84 + 0.22 * q.a) * (0.9 + 0.2 * q2.r) * mix(1.0, 0.42 + 0.58 * min(e1, e2), fade); tilt.x = fade * 0.55 * ((1.0 - smoothstep(0.0, 0.05, abs(f - 0.34))) * -1.0 + (1.0 - smoothstep(0.0, 0.05, abs(f - 0.66)))); diffuseColor.rgb *= mix(0.72, 1.0, smoothstep(0.0, 0.7, vM.y));`,
  );
/** Curved roof tiles in rows. */
export const tiles = (colour) =>
  patch(
    std({ color: colour, roughness: 0.78 }),
    'tiles',
    `float ku = vM.x / 0.235, kv = vM.y / 0.34, aw = max(fwidth(ku), fwidth(kv)), fade = clamp(1.5 - aw * 3.0, 0.0, 1.0), fu = fract(ku), fv = fract(kv); vec4 q = texture2D(noiseTex, vec2(floor(ku) * 0.137, floor(kv) * 0.211)), q2 = texture2D(noiseTex, vM * 0.31), q3 = texture2D(noiseTex, vM * 0.05); float wave = sin(fu * 6.2832); diffuseColor.rgb *= (0.78 + 0.34 * q.r) * (0.86 + 0.24 * q2.a) * mix(1.0, 0.80 + 0.2 * wave, fade) * mix(1.0, smoothstep(0.0, 0.16, fv) * 0.5 + 0.5, fade); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.16, 0.18, 0.12), smoothstep(0.6, 0.8, q3.r) * 0.35); tilt = fade * vec2(-cos(fu * 6.2832) * 0.6, fv < 0.12 ? -0.35 : 0.1);`,
  );
export const plaster = (colour) =>
  patch(
    std({ color: colour, roughness: 0.92 }),
    'plaster',
    `vec4 q = texture2D(noiseTex, vM * 0.7), q2 = texture2D(noiseTex, vM * 0.05), q3 = texture2D(noiseTex, vec2(vM.x * 0.4, vM.y * 0.02)); diffuseColor.rgb *= (0.9 + 0.14 * q.a) * (0.92 + 0.16 * q2.r) * (0.95 + 0.1 * q3.r) * mix(0.75, 1.0, smoothstep(0.0, 0.9, vM.y)); tilt = (q.gb - 0.5) * 0.25;`,
  );
export const brick = (colour) =>
  patch(
    std({ color: colour, roughness: 0.9 }),
    'brick',
    `float row = vM.y / 0.075, r0 = floor(row), ku = vM.x / 0.25 + mod(r0, 2.0) * 0.5, aw = max(fwidth(row), fwidth(ku)), fade = clamp(1.4 - aw * 2.6, 0.0, 1.0); vec2 f = vec2(fract(ku), fract(row)); vec4 q = texture2D(noiseTex, vec2(floor(ku) * 0.071, r0 * 0.113)); float mortar = 1.0 - smoothstep(0.03, 0.06 + aw, min(f.x, 1.0 - f.x) * 3.0) * smoothstep(0.05, 0.12 + aw, min(f.y, 1.0 - f.y)); diffuseColor.rgb *= 0.72 + 0.5 * q.r; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.42, 0.40, 0.37), mortar * fade * 0.8);`,
  );
let roomTex = null;
function room() {
  if (roomTex) return roomTex;
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const x = c.getContext('2d');
  for (let k = 0; k < 2; k++) {
    x.save();
    x.translate(k * 256, 0);
    const g = x.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, '#6b5a44');
    g.addColorStop(0.7, '#8c7252');
    g.addColorStop(1, '#4e3f2e');
    x.fillStyle = g;
    x.fillRect(0, 0, 256, 256);
    x.fillStyle = 'rgba(255,226,170,.9)';
    if (k) {
      x.beginPath();
      x.moveTo(108, 70);
      x.lineTo(148, 70);
      x.lineTo(166, 112);
      x.lineTo(90, 112);
      x.fill();
      x.fillStyle = '#3d3022';
      x.fillRect(126, 0, 3, 70);
    } else {
      x.fillStyle = '#31281e';
      x.fillRect(150, 120, 80, 100);
      x.fillStyle = '#58714a';
      for (let i = 0; i < 26; i++) {
        x.beginPath();
        x.ellipse(70 + Math.sin(i * 7) * 32, 200 - (i % 9) * 11, 5, 15, i, 0, 7);
        x.fill();
      }
      x.fillStyle = '#e4ded2';
      x.fillRect(52, 205, 38, 34);
    }
    for (const s of [0, 1]) {
      const w = 46,
        g2 = x.createLinearGradient(s ? 256 - w : 0, 0, s ? 256 : w, 0);
      for (let i = 0; i <= 8; i++) g2.addColorStop(i / 8, i % 2 ? '#d9d3c6' : '#f6f2ea');
      x.fillStyle = g2;
      x.beginPath();
      x.moveTo(s ? 256 : 0, 0);
      x.lineTo(s ? 256 - w - 14 : w + 14, 0);
      x.quadraticCurveTo(s ? 256 - w : w, 130, s ? 256 - w + 14 : w - 14, 256);
      x.lineTo(s ? 256 : 0, 256);
      x.fill();
    }
    x.restore();
  }
  roomTex = new THREE.CanvasTexture(c);
  roomTex.colorSpace = THREE.SRGBColorSpace;
  roomTex.anisotropy = 4;
  return roomTex;
}
const windowMats = [];
export function paneMaterial() {
  const m = new THREE.MeshPhysicalMaterial({
    map: room(),
    color: '#59616a',
    emissiveMap: room(),
    emissive: '#ffb35c',
    emissiveIntensity: 0,
    roughness: 0.08,
    clearcoat: 1,
    clearcoatRoughness: 0.02,
  });
  windowMats.push(m);
  return m;
}
export function lightWindows(k) {
  windowMats.forEach((m) => {
    m.emissiveIntensity = 1.5 * k;
    m.color.set(k > 0.5 ? '#2a2c30' : '#59616a');
  });
}
export const white = std({ color: '#eceae4', roughness: 0.62 }),
  metal = std({ color: '#5c6166', roughness: 0.45, metalness: 0.7 }),
  lampMetal = std({ color: '#3d4247', roughness: 0.5, metalness: 0.55 }),
  stone = plaster('#9a9890');

/** Flat pieces gathered by material, with their size in metres on them. */
export class Build {
  constructor() {
    this.by = new Map();
    this.M = new THREE.Matrix4();
  }
  part(mat) {
    if (!this.by.has(mat)) this.by.set(mat, { P: [], N: [], U: [], I: [] });
    return this.by.get(mat);
  }
  quad(mat, a, b, c, d, uv) {
    const g = this.part(mat),
      k = g.P.length / 3,
      V = (q) => new THREE.Vector3(...q),
      A = V(a),
      B = V(b),
      D = V(d),
      u = B.clone().sub(A),
      v = D.clone().sub(A),
      n = u.clone().cross(v).normalize(),
      lu = u.length(),
      lv = v.length(),
      o = uv || [0, 0, lu, lv];
    for (const [p, s, t] of [
      [a, o[0], o[1]],
      [b, o[2], o[1]],
      [c, o[2], o[3]],
      [d, o[0], o[3]],
    ]) {
      const w = V(p).applyMatrix4(this.M);
      g.P.push(w.x, w.y, w.z);
      const m = n.clone().transformDirection(this.M);
      g.N.push(m.x, m.y, m.z);
      g.U.push(s, t);
    }
    g.I.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  tri(mat, a, b, c, uv) {
    const g = this.part(mat),
      k = g.P.length / 3,
      V = (q) => new THREE.Vector3(...q),
      n = V(b)
        .sub(V(a))
        .cross(V(c).sub(V(a)))
        .transformDirection(this.M);
    [a, b, c].forEach((p, i) => {
      const w = V(p).applyMatrix4(this.M);
      g.P.push(w.x, w.y, w.z);
      g.N.push(n.x, n.y, n.z);
      g.U.push(...uv[i]);
    });
    g.I.push(k, k + 1, k + 2);
  }
  box(mat, x0, y0, z0, x1, y1, z1, no = '') {
    const q = (f, ...p) => {
      if (!no.includes(f)) this.quad(mat, ...p);
    };
    q('u', [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]);
    q('d', [x0, y1, z0], [x1, y1, z0], [x1, y0, z0], [x0, y0, z0]);
    q('s', [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]);
    q('n', [x1, y1, z0], [x0, y1, z0], [x0, y1, z1], [x1, y1, z1]);
    q('e', [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]);
    q('w', [x0, y1, z0], [x0, y0, z0], [x0, y0, z1], [x0, y1, z1]);
  }
  tube(mat, pts, r, seg = 10) {
    const c = new THREE.CatmullRomCurve3(
        pts.map((p) => new THREE.Vector3(...p)),
        false,
        'centripetal',
      ),
      t = new THREE.TubeGeometry(c, Math.max(1, (pts.length - 1) * 6), r, seg, false).applyMatrix4(
        this.M,
      ),
      g = this.part(mat),
      k = g.P.length / 3;
    g.P.push(...t.attributes.position.array);
    g.N.push(...t.attributes.normal.array);
    g.U.push(...t.attributes.uv.array);
    for (const i of t.index.array) g.I.push(i + k);
  }
  at(x, y, z, turn = 0) {
    this.M.makeRotationZ(turn).setPosition(x, y, z);
    return this;
  }
  group(o = {}) {
    const G = new THREE.Group();
    for (const [mat, g] of this.by) {
      const b = new THREE.BufferGeometry();
      b.setAttribute('position', new THREE.Float32BufferAttribute(g.P, 3));
      b.setAttribute('normal', new THREE.Float32BufferAttribute(g.N, 3));
      b.setAttribute('uv', new THREE.Float32BufferAttribute(g.U, 2));
      b.setIndex(g.I);
      const m = new THREE.Mesh(b, mat);
      m.castShadow = o.cast !== false;
      m.receiveShadow = true;
      G.add(m);
    }
    return G;
  }
}
/** A window on a wall that faces -y: its middle at x and z, on the plane y. */
function win(b, pane, x, y, z, w, h, k = 0, bars = 1) {
  const t = 0.09,
    u = (k % 2) * 0.5;
  b.quad(
    pane,
    [x - w / 2, y - 0.012, z - h / 2],
    [x + w / 2, y - 0.012, z - h / 2],
    [x + w / 2, y - 0.012, z + h / 2],
    [x - w / 2, y - 0.012, z + h / 2],
    [u + 0.01, 0.02, u + 0.49, 0.98],
  );
  for (const [x0, x1, z0, z1, d] of [
    [-w / 2 - t, w / 2 + t, h / 2, h / 2 + t + 0.02, 0.055],
    [-w / 2 - t - 0.03, w / 2 + t + 0.03, -h / 2 - t * 0.8, -h / 2, 0.085],
    [-w / 2 - t, -w / 2, -h / 2, h / 2, 0.05],
    [w / 2, w / 2 + t, -h / 2, h / 2, 0.05],
  ])
    b.box(white, x + x0, y - d, z + z0, x + x1, y + 0.02, z + z1, 'n');
  if (bars) {
    b.box(white, x - 0.022, y - 0.034, z - h / 2, x + 0.022, y, z + h / 2, 'nud');
    b.box(
      white,
      x - w / 2,
      y - 0.03,
      z + h * 0.16 - 0.018,
      x + w / 2,
      y,
      z + h * 0.16 + 0.018,
      'n',
    );
  }
}
/** A wooden house of a storey and a half. The front faces -y. */
export function house({
  w = 9.2,
  d = 7.2,
  wall = 3.0,
  pitch = 0.74,
  colour = '#8f2a1f',
  roof = '#3a3634',
  seed = 1,
} = {}) {
  const b = new Build(),
    W = boards(colour),
    T = tiles(roof),
    pane = paneMaterial(),
    r = random(seed),
    x = w / 2,
    y = d / 2,
    f = 0.38,
    top = f + wall,
    rise = y * Math.tan(pitch),
    side = (turn, ww, dd) => {
      b.at(0, 0, 0, turn);
      return [ww / 2, dd / 2];
    };
  b.box(stone, -x - 0.05, -y - 0.05, -0.1, x + 0.05, y + 0.05, f, 'd');
  for (const s of [0, Math.PI]) {
    side(s);
    b.quad(W, [-x, -y, f], [x, -y, f], [x, -y, top], [-x, -y, top]);
  }
  for (const s of [Math.PI / 2, -Math.PI / 2]) {
    side(s);
    b.quad(W, [-y, -x, f], [y, -x, f], [y, -x, top], [-y, -x, top]);
    b.tri(
      W,
      [-y, -x, top],
      [y, -x, top],
      [0, -x, top + rise],
      [
        [0, wall],
        [2 * y, wall],
        [y, wall + rise],
      ],
    );
    const o = 0.13;
    b.box(white, -y - 0.03, -x - 0.035, f, -y + o, -x + 0.02, top, 'n');
    b.box(white, y - o, -x - 0.035, f, y + 0.03, -x + 0.02, top, 'n');
    win(b, pane, -y * 0.45, -x, f + 1.55, 1.05, 1.25, 1);
    win(b, pane, y * 0.45, -x, f + 1.55, 1.05, 1.25, 0);
    win(b, pane, 0, -x, top + rise * 0.36, 0.95, 1.05, 1);
  }
  for (const s of [0, Math.PI]) {
    side(s);
    const o = 0.13;
    b.box(white, -x - 0.03, -y - 0.035, f, -x + o, -y + 0.02, top, 'n');
    b.box(white, x - o, -y - 0.035, f, x + 0.03, -y + 0.02, top, 'n');
    b.box(white, -x - 0.4, -y - 0.06, top - 0.16, x + 0.4, -y + 0.02, top + 0.02, 'n');
    const over = 0.5,
      ex = x + 0.42,
      ey = -y - over,
      ez = top - over * Math.tan(pitch) + 0.1,
      rz = top + rise + 0.1,
      L = Math.hypot(y + over, rz - ez);
    b.quad(T, [-ex, ey, ez], [ex, ey, ez], [ex, 0, rz], [-ex, 0, rz], [0, 0, 2 * ex, L]);
    b.quad(
      white,
      [-ex, 0, rz - 0.14],
      [ex, 0, rz - 0.14],
      [ex, ey, ez - 0.14],
      [-ex, ey, ez - 0.14],
    );
    b.quad(white, [-ex, ey, ez - 0.16], [ex, ey, ez - 0.16], [ex, ey, ez], [-ex, ey, ez]);
    for (const q of [-1, 1]) {
      const g = q * ex,
        h = q * (ex + 0.035);
      const A = [
        [h, ey - 0.02, ez - 0.2],
        [h, 0, rz - 0.2],
        [h, 0, rz + 0.035],
        [h, ey - 0.02, ez + 0.035],
      ];
      if (q > 0) b.quad(white, ...A);
      else b.quad(white, A[1], A[0], A[3], A[2]);
      const C = [
        [g, ey, ez + 0.035],
        [h, ey, ez + 0.035],
        [h, 0, rz + 0.035],
        [g, 0, rz + 0.035],
      ];
      if (q > 0) b.quad(white, ...C);
      else b.quad(white, C[1], C[0], C[3], C[2]);
    }
    b.tube(
      metal,
      [
        [-ex, ey - 0.05, ez - 0.04],
        [ex, ey - 0.05, ez - 0.04],
      ],
      0.055,
      8,
    );
    b.tube(
      metal,
      [
        [x + 0.12, ey - 0.04, ez - 0.05],
        [x + 0.1, -y - 0.12, ez - 0.4],
        [x + 0.08, -y - 0.09, 1.2],
        [x + 0.08, -y - 0.09, 0.15],
      ],
      0.035,
      8,
    );
  }
  side(0);
  b.tube(
    T,
    [
      [-x - 0.42, 0, top + rise + 0.1],
      [x + 0.42, 0, top + rise + 0.1],
    ],
    0.1,
    10,
  );
  const cx = -x * 0.42;
  b.box(
    brick('#8b5a46'),
    cx - 0.36,
    -0.3,
    top + rise * 0.5,
    cx + 0.36,
    0.42,
    top + rise + 0.75,
    'd',
  );
  b.box(metal, cx - 0.42, -0.36, top + rise + 0.75, cx + 0.42, 0.48, top + rise + 0.84);
  const dx = 0.2;
  win(b, pane, -x * 0.62, -y, f + 1.55, 1.15, 1.3, 0);
  win(b, pane, x * 0.62, -y, f + 1.55, 1.15, 1.3, 1);
  b.box(white, dx - 0.62, -y - 0.05, f, dx + 0.62, -y + 0.02, f + 2.22, 'n');
  b.box(
    std({ color: r() < 0.5 ? '#2f4a46' : '#28415c', roughness: 0.5 }),
    dx - 0.48,
    -y - 0.075,
    f,
    dx + 0.48,
    -y,
    f + 2.08,
    'n',
  );
  b.quad(
    pane,
    [dx - 0.24, -y - 0.08, f + 1.35],
    [dx + 0.24, -y - 0.08, f + 1.35],
    [dx + 0.24, -y - 0.08, f + 1.88],
    [dx - 0.24, -y - 0.08, f + 1.88],
    [0.02, 0.1, 0.48, 0.9],
  );
  b.box(metal, dx + 0.33, -y - 0.12, f + 0.98, dx + 0.43, -y - 0.075, f + 1.01);
  for (let i = 0; i < 2; i++)
    b.box(
      stone,
      dx - 0.85 - i * 0.12,
      -y - 1.25 - i * 0.32,
      -0.05,
      dx + 0.85 + i * 0.12,
      -y,
      f - i * 0.17,
      'nd',
    );
  for (const s of [-1, 1])
    b.box(white, dx + s * 0.86 - 0.05, -y - 1.2, f, dx + s * 0.86 + 0.05, -y - 1.1, f + 2.35, 'ud');
  const pz = f + 2.35,
    py = -y - 1.4,
    pr = 0.62;
  for (const s of [-1, 1]) {
    const A = [dx + s * 1.1, py, pz],
      B2 = [dx, py, pz + pr],
      C = [dx, -y, pz + pr],
      D = [dx + s * 1.1, -y, pz],
      L = Math.hypot(1.1, pr);
    if (s > 0) b.quad(T, A, D, C, B2, [0, 0, 1.4, L]);
    else b.quad(T, D, A, B2, C, [0, 0, 1.4, L]);
  }
  b.tri(
    W,
    [dx - 1.0, py + 0.04, pz],
    [dx + 1.0, py + 0.04, pz],
    [dx, py + 0.04, pz + pr - 0.05],
    [
      [0, 0],
      [2, 0],
      [1, 0.6],
    ],
  );
  b.box(white, dx - 1.1, py - 0.01, pz - 0.12, dx + 1.1, py + 0.09, pz + 0.02);
  side(Math.PI);
  win(b, pane, -x * 0.6, -y, f + 1.55, 1.15, 1.3, 1);
  win(b, pane, 0, -y, f + 1.55, 1.15, 1.3, 0);
  win(b, pane, x * 0.6, -y, f + 1.55, 1.15, 1.3, 1);
  return b.group();
}
/** A white fence of pickets along points. */
export function fence(points, { high = 0.95, gap = 0.135 } = {}) {
  const s = new THREE.Shape(
      [
        [-0.04, 0],
        [0.04, 0],
        [0.04, high - 0.05],
        [0, high],
        [-0.04, high - 0.05],
      ].map((p) => new THREE.Vector2(...p)),
    ),
    g = new THREE.ExtrudeGeometry(s, { depth: 0.02, bevelEnabled: false });
  g.rotateX(Math.PI / 2);
  const list = [],
    b = new Build();
  for (let k = 0; k < points.length - 1; k++) {
    const [x0, y0] = points[k],
      [x1, y1] = points[k + 1],
      L = Math.hypot(x1 - x0, y1 - y0),
      a = Math.atan2(y1 - y0, x1 - x0),
      n = Math.round(L / gap);
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      list.push([x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, a]);
    }
    b.at(x0, y0, 0, a);
    for (const z of [0.3, 0.72]) b.box(white, 0, 0.0, z - 0.035, L, 0.035, z + 0.035);
    for (let i = 0; i <= Math.round(L / 2.2); i++) {
      const u = (i * L) / Math.round(L / 2.2);
      b.box(white, u - 0.045, -0.01, 0, u + 0.045, 0.08, high + 0.04);
    }
  }
  const m = new THREE.InstancedMesh(g, white, list.length),
    o = new THREE.Object3D();
  list.forEach(([x, y, a], i) => {
    o.position.set(x, y, 0.14);
    o.rotation.set(0, 0, a);
    o.updateMatrix();
    m.setMatrixAt(i, o.matrix);
  });
  m.castShadow = m.receiveShadow = true;
  const G = b.group();
  G.position.z = 0.1;
  const out = new THREE.Group();
  out.add(m, G);
  return out;
}
/** A school of two storeys in brick, with its long side and its entrance towards -y. */
export function school({ w = 30, d = 11, storeys = 2 } = {}) {
  const b = new Build(),
    W = brick('#a8583f'),
    pane = paneMaterial(),
    panel = plaster('#e7e2d5'),
    x = w / 2,
    y = d / 2,
    f = 0.3,
    h = 3.3,
    top = f + storeys * h + 0.35;
  b.at(0, 0, 0);
  b.box(stone, -x - 0.05, -y - 0.05, -0.1, x + 0.05, y + 0.05, f, 'd');
  for (const [t, ww, dd] of [
    [0, x, y],
    [Math.PI, x, y],
    [Math.PI / 2, y, x],
    [-Math.PI / 2, y, x],
  ]) {
    b.at(0, 0, 0, t);
    b.quad(W, [-ww, -dd, f], [ww, -dd, f], [ww, -dd, top], [-ww, -dd, top]);
    b.box(metal, -ww - 0.12, -dd - 0.12, top, ww + 0.12, -dd + 0.25, top + 0.16);
    if (ww === x)
      for (let s = 0; s < storeys; s++) {
        const z = f + s * h + 1.75;
        for (let i = 0; i < 8; i++) {
          const c = -x + 2.2 + i * ((w - 4.4) / 7);
          if (t === 0 && s === 0 && (i === 3 || i === 4)) continue;
          b.box(panel, c - 1.52, -dd - 0.035, z - 1.05, c + 1.52, -dd + 0.02, z - 0.86, 'n');
          win(b, pane, c - 0.72, -dd, z, 1.25, 1.5, i + s, 0);
          win(b, pane, c + 0.72, -dd, z, 1.25, 1.5, i, 0);
        }
      }
    else win(b, pane, 0, -dd, f + 5, 1.6, 1.5, 1, 0);
  }
  b.at(0, 0, 0);
  b.quad(
    plaster('#4c4f52'),
    [-x, -y, top + 0.05],
    [x, -y, top + 0.05],
    [x, y, top + 0.05],
    [-x, y, top + 0.05],
  );
  b.box(panel, -2.3, -y - 0.12, f, 2.3, -y + 0.02, f + 3.2, 'n');
  for (const [a, c, u] of [
    [-1.9, -0.98, 0],
    [-0.92, 0, 1],
    [0.06, 0.98, 0],
    [1.04, 1.9, 1],
  ])
    b.quad(
      pane,
      [a, -y - 0.14, f + 0.08],
      [c, -y - 0.14, f + 0.08],
      [c, -y - 0.14, f + 2.35],
      [a, -y - 0.14, f + 2.35],
      [u * 0.5 + 0.02, 0.05, u * 0.5 + 0.48, 0.95],
    );
  b.box(metal, -2.9, -y - 2.3, f + 2.75, 2.9, -y, f + 2.95);
  for (const s of [-2.7, 2.7])
    b.box(metal, s - 0.05, -y - 2.2, 0, s + 0.05, -y - 2.1, f + 2.75, 'ud');
  b.box(stone, -2.9, -y - 2.2, -0.05, 2.9, -y, f - 0.02, 'nd');
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 96;
  const q = c.getContext('2d');
  q.fillStyle = '#e7e2d5';
  q.fillRect(0, 0, 512, 96);
  q.fillStyle = '#2b3036';
  q.font = '700 64px "Readex Pro", Arial, sans-serif';
  q.textAlign = 'center';
  q.textBaseline = 'middle';
  q.fillText('SKOLAN', 256, 52);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  b.quad(
    std({ map: t, roughness: 0.8 }),
    [-1.5, -y - 0.135, f + 2.5],
    [1.5, -y - 0.135, f + 2.5],
    [1.5, -y - 0.135, f + 3.06],
    [-1.5, -y - 0.135, f + 3.06],
    [0, 0, 1, 1],
  );
  return b.group();
}
/** A low railing of steel along points. */
export function railing(points, high = 0.95) {
  const b = new Build(),
    list = [];
  for (let k = 0; k < points.length - 1; k++) {
    const [x0, y0] = points[k],
      [x1, y1] = points[k + 1],
      L = Math.hypot(x1 - x0, y1 - y0),
      a = Math.atan2(y1 - y0, x1 - x0);
    b.at(x0, y0, 0.1, a);
    for (const z of [0.14, high]) b.box(lampMetal, 0, -0.018, z - 0.018, L, 0.018, z + 0.018);
    for (let i = 0; i <= Math.round(L / 2.4); i++) {
      const u = (i * L) / Math.round(L / 2.4);
      b.box(lampMetal, u - 0.025, -0.025, 0, u + 0.025, 0.025, high + 0.02);
    }
    const n = Math.round(L / 0.12);
    for (let i = 0; i <= n; i++) list.push([x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n]);
  }
  const g = new THREE.CylinderGeometry(0.0075, 0.0075, high - 0.14, 5);
  g.rotateX(Math.PI / 2);
  const m = new THREE.InstancedMesh(g, lampMetal, list.length),
    o = new THREE.Object3D();
  list.forEach(([x, y], i) => {
    o.position.set(x, y, 0.1 + (high + 0.14) / 2);
    o.updateMatrix();
    m.setMatrixAt(i, o.matrix);
  });
  m.castShadow = true;
  const out = b.group();
  out.add(m);
  return out;
}
export const lampHead = std({
  color: '#f3f4f2',
  emissive: '#ffd9a0',
  emissiveIntensity: 0,
  roughness: 0.4,
});
/** A street lamp that leans out over the road along its +x. */
export function lamp(x, y, turn, high = 5.6) {
  const b = new Build().at(x, y, 0, turn);
  b.tube(
    lampMetal,
    [
      [0, 0, 0],
      [0, 0, 0.9],
    ],
    0.085,
    12,
  );
  b.tube(
    lampMetal,
    [
      [0, 0, 0.8],
      [0, 0, high * 0.6],
      [0, 0, high - 0.55],
      [0.12, 0, high - 0.14],
      [0.5, 0, high],
      [1.05, 0, high + 0.03],
    ],
    0.048,
    10,
  );
  b.box(lampMetal, 0.95, -0.13, high - 0.03, 1.62, 0.13, high + 0.075);
  b.box(lampHead, 1.05, -0.1, high - 0.05, 1.55, 0.1, high - 0.028);
  const g = b.group();
  g.userData.light = [x + Math.cos(turn) * 1.3, y + Math.sin(turn) * 1.3, high - 0.06];
  return g;
}
export function flag(x, y, high = 9) {
  const b = new Build().at(x, y, 0);
  b.tube(
    white,
    [
      [0, 0, 0],
      [0, 0, high],
    ],
    0.05,
    10,
  );
  const G = b.group(),
    c = document.createElement('canvas');
  c.width = 320;
  c.height = 200;
  const q = c.getContext('2d');
  q.fillStyle = '#00538f';
  q.fillRect(0, 0, 320, 200);
  q.fillStyle = '#f7c600';
  q.fillRect(100, 0, 40, 200);
  q.fillRect(0, 80, 320, 40);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const g = new THREE.PlaneGeometry(2.4, 1.5, 18, 6);
  g.rotateX(Math.PI / 2);
  g.translate(1.25, 0, 0);
  const m = new THREE.MeshStandardMaterial({ map: t, side: THREE.DoubleSide, roughness: 0.85 });
  m.onBeforeCompile = (s) => {
    s.uniforms.clock = TIME;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float clock;')
      .replace(
        '#include <beginnormal_vertex>',
        'float ph = position.x * 3.1 - clock * 4.6, k = smoothstep(0.0, 1.6, position.x); vec3 objectNormal = normalize(vec3(-cos(ph) * 0.42 * k, -1.0, 0.0));',
      )
      .replace(
        '#include <begin_vertex>',
        'vec3 transformed = position; transformed.y += sin(ph) * 0.14 * k + 0.03 * sin(clock * 2.1 + position.z * 2.0) * k; transformed.z -= 0.09 * position.x * position.x * 0.35;',
      );
  };
  const f = new THREE.Mesh(g, m);
  f.position.set(x, y, high - 0.9);
  f.rotation.z = -0.5;
  f.castShadow = true;
  G.add(f);
  return G;
}
