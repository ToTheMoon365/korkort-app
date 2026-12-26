import * as THREE from 'three';
import { clamp, mix, random } from './flat.js';
import { TIME, WEATHER, noiseMap } from './ground.js';
export const SUN = {
  dir: { value: new THREE.Vector3(0, 0, 1) },
  colour: { value: new THREE.Color('#fff') },
};
// ---------------------------------------------------------------- the leaves, drawn by hand in code: four tiles in one picture
let atlas = null;
function leaves() {
  if (atlas) return atlas;
  const T = 512,
    c = document.createElement('canvas');
  c.width = c.height = 2 * T;
  const x = c.getContext('2d', { willReadFrequently: true }),
    r = random(11);
  const leaf = (px, py, a, L, W, hue, sat, light, serrate) => {
    x.save();
    x.translate(px, py);
    x.rotate(a);
    x.beginPath();
    x.moveTo(0, 0);
    const n = 7;
    if (serrate) {
      for (let i = 1; i <= n; i++) {
        const t = i / n,
          w = W * Math.sin(Math.PI * Math.pow(t, 0.72)) * (1 - 0.15 * t);
        x.lineTo(L * t - L * 0.02, -w);
        x.lineTo(L * t, -w * 0.9);
      }
      for (let i = n - 1; i >= 0; i--) {
        const t = i / n,
          w = W * Math.sin(Math.PI * Math.pow(t, 0.72)) * (1 - 0.15 * t);
        x.lineTo(L * t, w * 0.9);
        x.lineTo(L * t - L * 0.02, w);
      }
    } else {
      x.bezierCurveTo(L * 0.18, -W * 1.25, L * 0.72, -W * 1.05, L, 0);
      x.bezierCurveTo(L * 0.72, W * 1.05, L * 0.18, W * 1.25, 0, 0);
    }
    x.closePath();
    const g = x.createLinearGradient(0, -W, 0, W);
    g.addColorStop(0, `hsl(${hue},${sat}%,${light + 6}%)`);
    g.addColorStop(0.5, `hsl(${hue - 4},${sat}%,${light}%)`);
    g.addColorStop(1, `hsl(${hue + 3},${sat}%,${light - 6}%)`);
    x.fillStyle = g;
    x.fill();
    x.strokeStyle = `hsla(${hue - 14},${sat - 6}%,${light + 16}%,.7)`;
    x.lineWidth = Math.max(1, W * 0.07);
    x.beginPath();
    x.moveTo(0, 0);
    x.lineTo(L * 0.94, 0);
    x.stroke();
    x.restore();
  };
  const tile = (i, j, f) => {
    x.save();
    x.beginPath();
    x.rect(i * T + 2, j * T + 2, T - 4, T - 4);
    x.clip();
    x.translate(i * T + T / 2, j * T + T / 2);
    f();
    x.restore();
  };
  tile(0, 0, () => {
    for (let i = 0; i < 9; i++) {
      const a = (2 * Math.PI * i) / 9 + r();
      x.strokeStyle = 'hsl(35,28%,24%)';
      x.lineWidth = 4;
      x.beginPath();
      x.moveTo(0, 0);
      x.quadraticCurveTo(
        Math.cos(a) * 90,
        Math.sin(a) * 90,
        Math.cos(a + 0.3) * 190,
        Math.sin(a + 0.3) * 190,
      );
      x.stroke();
    }
    for (let i = 0; i < 118; i++) {
      const a = r() * 6.283,
        q = 205 * Math.sqrt(r()),
        l = 46 + r() * 26;
      leaf(
        Math.cos(a) * q,
        Math.sin(a) * q,
        a + (r() - 0.5) * 1.8,
        l,
        l * 0.36,
        84 + r() * 22,
        38 + r() * 14,
        22 + r() * 17 + q * 0.02,
        true,
      );
    }
  });
  tile(1, 0, () => {
    for (let i = 0; i < 7; i++) {
      const u = (i - 3) * 62 + (r() - 0.5) * 30;
      let px = u * 0.35,
        py = -236;
      x.strokeStyle = 'hsl(20,20%,26%)';
      x.lineWidth = 2.4;
      for (let k = 0; k < 15; k++) {
        const nx = px + (u - px) * 0.14 + (r() - 0.5) * 9,
          ny = py + 30;
        x.beginPath();
        x.moveTo(px, py);
        x.lineTo(nx, ny);
        x.stroke();
        px = nx;
        py = ny;
        for (const s of [-1, 1])
          if (r() < 0.86) {
            const l = 27 + r() * 15;
            leaf(
              px,
              py,
              Math.PI / 2 + s * (0.5 + r() * 0.8),
              l,
              l * 0.36,
              74 + r() * 20,
              44 + r() * 14,
              29 + r() * 18,
              true,
            );
          }
      }
    }
  });
  tile(0, 1, () => {
    const twig = (x0, y0, a, L, w) => {
      const n = Math.round(L / 3.1);
      for (let i = 0; i < n; i++) {
        const t = i / n,
          px = x0 + Math.cos(a) * L * t,
          py = y0 + Math.sin(a) * L * t;
        for (const s of [-1, 1]) {
          const b = a + s * (0.75 + 0.35 * r()),
            l = w * (1 - 0.45 * t) * (0.75 + 0.5 * r());
          x.strokeStyle = `hsl(${118 + r() * 34},${24 + r() * 16}%,${13 + r() * 17}%)`;
          x.lineWidth = 2.2;
          x.beginPath();
          x.moveTo(px, py);
          x.lineTo(px + Math.cos(b) * l, py + Math.sin(b) * l);
          x.stroke();
        }
      }
      x.strokeStyle = 'hsl(24,30%,20%)';
      x.lineWidth = 3;
      x.beginPath();
      x.moveTo(x0, y0);
      x.lineTo(x0 + Math.cos(a) * L * 0.9, y0 + Math.sin(a) * L * 0.9);
      x.stroke();
    };
    for (let k = 0; k < 12; k++) {
      const t = k / 12,
        X = -236 + 440 * t;
      for (const s of [-1, 1])
        twig(X, 0, s * (0.95 - 0.25 * t), (205 - 145 * t) * (0.85 + 0.25 * r()), 19);
    }
    twig(-250, 0, 0, 490, 21);
  });
  tile(1, 1, () => {
    for (let i = 0; i < 74; i++) {
      const u = (r() - 0.5) * 330,
        h = 190 + r() * 270,
        b = (r() - 0.5) * 150,
        w = 4 + r() * 4.5;
      x.fillStyle = `hsl(${72 + r() * 34},${36 + r() * 20}%,${23 + r() * 24}%)`;
      x.beginPath();
      x.moveTo(u - w, 250);
      x.quadraticCurveTo(u - w + b * 0.25, 250 - h * 0.6, u + b, 250 - h);
      x.quadraticCurveTo(u + w + b * 0.25, 250 - h * 0.6, u + w, 250);
      x.fill();
    }
  });
  const d = x.getImageData(0, 0, 2 * T, 2 * T),
    q = d.data,
    avg = [
      [0.2, 0.27, 0.11],
      [0.3, 0.38, 0.14],
      [0.1, 0.16, 0.11],
      [0.27, 0.36, 0.13],
    ];
  for (let j = 0; j < 2 * T; j++)
    for (let i = 0; i < 2 * T; i++) {
      const k = 4 * (j * 2 * T + i);
      if (q[k + 3] < 200) {
        const a = avg[(i >= T ? 1 : 0) + (j >= T ? 2 : 0)],
          w = q[k + 3] / 255;
        for (let e = 0; e < 3; e++) q[k + e] = q[k + e] * w + 255 * a[e] * (1 - w);
      }
    }
  atlas = new THREE.DataTexture(new Uint8Array(q.buffer), 2 * T, 2 * T, THREE.RGBAFormat);
  atlas.colorSpace = THREE.SRGBColorSpace;
  atlas.minFilter = THREE.LinearMipmapLinearFilter;
  atlas.magFilter = THREE.LinearFilter;
  atlas.generateMipmaps = true;
  atlas.anisotropy = 4;
  atlas.needsUpdate = true;
  return atlas;
}
const UV = { broad: [0, 0], birch: [0.5, 0], spruce: [0, 0.5], grass: [0.5, 0.5] };
let leafMat = null;
export function leafMaterial() {
  if (leafMat) return leafMat;
  const m = new THREE.MeshStandardMaterial({
    map: leaves(),
    alphaTest: 0.45,
    alphaToCoverage: true,
    side: THREE.DoubleSide,
    roughness: 0.78,
    vertexColors: true,
  });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, {
      clock: TIME,
      snow: WEATHER.snow,
      wet: WEATHER.wet,
      sunDir: SUN.dir,
      sunCol: SUN.colour,
      noiseTex: { value: noiseMap() },
    });
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nattribute float open; attribute float sway; varying float vOpen; varying vec3 vUp; varying vec3 vW; uniform float clock;',
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
vOpen = open; vec3 seat = vec3(0.0);
#ifdef USE_INSTANCING
seat = instanceMatrix[3].xyz;
#endif
float g1 = sin(clock * 1.3 + seat.x * 0.7 + seat.y + position.z * 0.5) + 0.5 * sin(clock * 3.1 + position.x * 2.0 + seat.y); transformed.xy += vec2(0.9, 0.5) * g1 * 0.022 * sway; transformed.z += 0.012 * sway * sin(clock * 4.3 + position.x * 5.0 + position.y * 3.0);`,
      )
      .replace(
        '#include <worldpos_vertex>',
        '#include <worldpos_vertex>\nvUp = normalize(normalMatrix * vec3(0.0, 0.0, 1.0)); vW = (modelMatrix * vec4(transformed, 1.0)).xyz;',
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying float vOpen; varying vec3 vUp; varying vec3 vW; uniform float snow, wet; uniform vec3 sunDir, sunCol; uniform sampler2D noiseTex;',
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
vec2 mu = vMapUv * 1024.0; float mip = max(0.0, 0.5 * log2(max(dot(dFdx(mu), dFdx(mu)), dot(dFdy(mu), dFdy(mu))))); diffuseColor.a *= 1.0 + mip * 0.28; diffuseColor.rgb *= mix(1.0, 0.72, wet);`,
      )
      .replace(
        '#include <normal_fragment_begin>',
        'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal; float faceDirection = 1.0; { float up = dot(normal, normalize(vUp)); float sn = smoothstep(0.62 - snow * 0.6, 0.95 - snow * 0.45, up * 0.6 + 0.5 * vOpen) * snow; sn *= mix(0.35, 0.92, clamp(vOpen, 0.0, 1.0)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.80, 0.85, 0.92), sn); }',
      )
      .replace(
        '#include <aomap_fragment>',
        `float od = clamp(vOpen, 0.0, 1.0); reflectedLight.indirectDiffuse *= od; reflectedLight.indirectSpecular *= 0.0; reflectedLight.directSpecular *= 0.0; reflectedLight.directDiffuse *= mix(0.35, 1.0, od);
vec3 toEye = normalize(vViewPosition), sv = normalize((viewMatrix * vec4(sunDir, 0.0)).xyz); float back = pow(max(dot(-toEye, sv), 0.0), 2.0); reflectedLight.directDiffuse += diffuseColor.rgb * sunCol * vec3(1.05, 1.1, 0.45) * (0.10 + 0.5 * back) * od * od;`,
      );
  };
  leafMat = m;
  return m;
}
let barkMats = {};
export function barkMaterial(kind) {
  if (barkMats[kind]) return barkMats[kind];
  const birch = kind === 'birch',
    m = new THREE.MeshStandardMaterial({
      color: birch ? '#dcd8cf' : kind === 'spruce' ? '#5a4436' : '#5f5347',
      roughness: 0.92,
    });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { noiseTex: { value: noiseMap() } });
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vO;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvO = position;');
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec3 vO; uniform sampler2D noiseTex;',
      )
      .replace(
        '#include <color_fragment>',
        birch
          ? 'float an = atan(vO.y, vO.x); vec4 q = texture2D(noiseTex, vec2(an * 0.12, vO.z * 0.9)), w = texture2D(noiseTex, vec2(an * 0.05, vO.z * 0.21)); float mk = smoothstep(0.60, 0.66, q.r) * smoothstep(0.42, 0.6, w.r) + smoothstep(0.7, 0.0, vO.z) * smoothstep(0.35, 0.6, q.a); diffuseColor.rgb = mix(diffuseColor.rgb * (0.86 + 0.2 * w.r), vec3(0.045, 0.04, 0.036), clamp(mk, 0.0, 1.0));'
          : 'float an = atan(vO.y, vO.x); vec4 q = texture2D(noiseTex, vec2(an * 0.5, vO.z * 0.16)); diffuseColor.rgb *= 0.55 + 0.9 * q.a * q.r * 1.6;',
      );
  };
  m.customProgramCacheKey = () => 'bark' + birch;
  barkMats[kind] = m;
  return m;
}

class Mesh {
  constructor() {
    this.P = [];
    this.N = [];
    this.U = [];
    this.C = [];
    this.O = [];
    this.S = [];
    this.I = [];
  }
  /** A card with leaves: its middle, its two directions, the way out that lights it, how open it is, its tint and how it sways. */
  card(c, u, v, n, open, tint, tile, sway = 1) {
    const b = this.P.length / 3,
      [s, t] = UV[tile],
      e = 0.004;
    for (const [i, j] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      this.P.push(c.x + u.x * i + v.x * j, c.y + u.y * i + v.y * j, c.z + u.z * i + v.z * j);
      this.N.push(n.x, n.y, n.z);
      this.U.push(s + (i < 0 ? e : 0.5 - e), t + (j < 0 ? 0.5 - e : e));
      this.C.push(...tint);
      this.O.push(open);
      this.S.push(sway);
    }
    this.I.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  leaf() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.U, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.C, 3));
    g.setAttribute('open', new THREE.Float32BufferAttribute(this.O, 1));
    g.setAttribute('sway', new THREE.Float32BufferAttribute(this.S, 1));
    g.setIndex(this.I);
    return g;
  }
  tube(pts, r0, r1, seg = 7) {
    const n = pts.length,
      U = new THREE.Vector3(),
      V = new THREE.Vector3(),
      T = new THREE.Vector3(),
      b = this.P.length / 3;
    for (let i = 0; i < n; i++) {
      T.subVectors(pts[Math.min(n - 1, i + 1)], pts[Math.max(0, i - 1)]).normalize();
      if (!i)
        U.crossVectors(
          T,
          Math.abs(T.z) < 0.9 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(1, 0, 0),
        ).normalize();
      else U.addScaledVector(T, -U.dot(T)).normalize();
      V.crossVectors(T, U);
      const R = mix(r0, r1, i / (n - 1)) * (i ? 1 : 1.25);
      for (let j = 0; j <= seg; j++) {
        const a = (2 * Math.PI * j) / seg,
          c = Math.cos(a),
          s = Math.sin(a),
          q = [U.x * c + V.x * s, U.y * c + V.y * s, U.z * c + V.z * s];
        this.P.push(pts[i].x + q[0] * R, pts[i].y + q[1] * R, pts[i].z + q[2] * R);
        this.N.push(...q);
      }
    }
    for (let i = 0; i < n - 1; i++)
      for (let j = 0; j < seg; j++) {
        const a = b + i * (seg + 1) + j,
          c = a + seg + 1;
        this.I.push(a, a + 1, c, a + 1, c + 1, c);
      }
  }
  wood() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3));
    g.setIndex(this.I);
    return g;
  }
}
const W = (x, y, z) => new THREE.Vector3(x, y, z);
/** One tree of its own from a seed: its wood and its leaves. */
export function tree(kind, seed, far = false) {
  const r = random(seed * 7919 + 13),
    wood = new Mesh(),
    leaf = new Mesh(),
    rnd = (a, b) => a + (b - a) * r(),
    up = W(0, 0, 1),
    u = W(),
    v = W();
  if (kind === 'spruce') {
    const H = rnd(9.5, 12.5);
    wood.tube([W(0, 0, -0.1), W(0.02, 0.01, H * 0.5), W(0, 0, H)], 0.17, 0.02, 7);
    const rows = far ? 19 : 34;
    for (let k = 0; k < rows; k++) {
      const t = k / (rows - 1),
        z = 0.7 + (H - 0.95) * t ** 0.92,
        L = (2.35 * (1 - t) ** 0.86 + 0.16) * rnd(0.86, 1.1),
        n = Math.round(mix(far ? 8 : 11, far ? 4 : 5, t)),
        o = r() * 6.28;
      for (let i = 0; i < n; i++) {
        const a = o + (2 * Math.PI * i) / n + rnd(-0.2, 0.2),
          out = W(Math.cos(a), Math.sin(a), 0),
          l = L * rnd(0.84, 1.12),
          droop = mix(-0.34, 0.12, t) + rnd(-0.07, 0.07),
          dir = W(out.x, out.y, droop).normalize(),
          side = W(-out.y, out.x, 0),
          c = dir
            .clone()
            .multiplyScalar(l / 2)
            .add(W(0, 0, z)),
          nn = W(out.x * 0.75, out.y * 0.75, 0.72).normalize(),
          g = rnd(0.82, 1.2),
          tint = [1.12 * g, 1.24 * g, 1.1 * g];
        leaf.card(
          c,
          dir.clone().multiplyScalar(l / 2),
          side.clone().multiplyScalar(l * 0.36),
          nn,
          mix(0.42, 1, clamp(t * 0.6 + 0.35, 0, 1)),
          tint,
          'spruce',
          0.5,
        );
        const w = side
          .clone()
          .multiplyScalar(0.45)
          .add(W(0, 0, -0.9))
          .normalize();
        leaf.card(
          c.clone().add(W(0, 0, -l * 0.1)),
          dir.clone().multiplyScalar(l / 2.1),
          w.multiplyScalar(l * 0.26),
          W(out.x, out.y, 0.1).normalize(),
          0.45,
          tint.map((q) => q * 0.8),
          'spruce',
          0.6,
        );
      }
    }
    leaf.card(W(0, 0, H - 0.05), W(0, 0, 0.42), W(0.16, 0, 0), up, 1, [1, 1.1, 1], 'spruce', 0.6);
    return { wood: wood.wood(), leaves: leaf.leaf() };
  }
  const birch = kind === 'birch',
    bush = kind === 'bush',
    H = bush ? rnd(1.0, 1.6) : birch ? rnd(8.5, 11) : rnd(7.2, 9.2),
    base = bush ? 0.1 : birch ? H * 0.24 : H * 0.27,
    cr = bush ? rnd(0.8, 1.15) : birch ? rnd(1.9, 2.4) : rnd(2.5, 3.1),
    mid = (H + base) / 2,
    half = (H - base) / 2,
    bendX = rnd(-0.35, 0.35),
    bendY = rnd(-0.35, 0.35),
    at = (t) => W(bendX * t * t, bendY * t * t, H * 0.94 * t);
  if (!bush)
    wood.tube(
      [W(0, 0, -0.1), at(0.15), at(0.35), at(0.6), at(0.8), at(1)],
      birch ? 0.14 : 0.19,
      0.025,
      9,
    );
  const clumps = bush ? 7 : birch ? 15 : 17;
  for (let k = 0; k < clumps; k++) {
    const f = (k + 0.5) / clumps,
      el = Math.asin(clamp(1 - 2 * f, -1, 1)),
      a = k * 2.39996 + rnd(-0.4, 0.4),
      q = k ? rnd(0.52, 0.74) : 0.1,
      shape = birch ? Math.max(0.35, 1 - 0.55 * Math.max(0, Math.sin(el))) : 1,
      c = W(
        Math.cos(a) * Math.cos(el) * cr * q * shape + bendX * 0.5,
        Math.sin(a) * Math.cos(el) * cr * q * shape + bendY * 0.5,
        mid + Math.sin(el) * half * (0.74 + 0.1 * r()),
      ),
      R = (bush ? 0.5 : birch ? 0.86 : 1.16) * rnd(0.82, 1.18);
    if (!bush) {
      const s = at(clamp((c.z / H) * 0.72 - 0.02, 0.18, 0.9)),
        m = s
          .clone()
          .lerp(c, 0.55)
          .add(W(0, 0, -0.12));
      wood.tube([s, m, c], birch ? 0.045 : 0.075, 0.014, 5);
    }
    const n = Math.round((bush ? 26 : birch ? 40 : 44) * (far ? 0.42 : 1)),
      g0 = rnd(0.86, 1.14);
    for (let i = 0; i < n; i++) {
      const e = Math.acos(1 - (2 * (i + 0.5)) / n),
        b = i * 2.39996 + k,
        o = W(Math.sin(e) * Math.cos(b), Math.sin(e) * Math.sin(b), Math.cos(e)),
        p = c.clone().addScaledVector(o, R * rnd(0.62, 1.02)),
        from = W(p.x - bendX * 0.5, p.y - bendY * 0.5, (p.z - mid) * (cr / half) * 0.9),
        n1 = from
          .clone()
          .normalize()
          .lerp(o, 0.55)
          .add(W(0, 0, 0.18))
          .normalize(),
        depth = clamp(from.length() / (cr * 1.05), 0, 1),
        s = (bush ? 0.3 : birch ? 0.52 : 0.56) * (far ? 1.42 : 1) * rnd(0.8, 1.25),
        open = clamp(0.16 + 0.74 * depth ** 2.2 + 0.24 * o.z, 0.1, 1),
        g = g0 * rnd(0.86, 1.14),
        tint = birch ? [1.08 * g, 1.1 * g, 0.86 * g] : [g, g, 0.92 * g];
      if (birch) {
        const a2 = r() * 6.28;
        u.set(Math.cos(a2), Math.sin(a2), rnd(-0.1, 0.1)).normalize();
        v.set(rnd(-0.25, 0.25), rnd(-0.25, 0.25), 1).normalize();
        leaf.card(
          p.clone().add(W(0, 0, -0.12)),
          u.clone().multiplyScalar(s * 0.92),
          v.clone().multiplyScalar(s * 1.12),
          n1,
          open,
          tint,
          'birch',
          1.4,
        );
      } else {
        const f1 = o
          .clone()
          .lerp(W(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)), 0.42)
          .normalize();
        u.crossVectors(f1, Math.abs(f1.z) < 0.9 ? up : W(1, 0, 0)).normalize();
        v.crossVectors(f1, u);
        const a2 = r() * 6.28,
          cu = u.clone().multiplyScalar(Math.cos(a2)).addScaledVector(v, Math.sin(a2)),
          cv = v.clone().multiplyScalar(Math.cos(a2)).addScaledVector(u, -Math.sin(a2));
        leaf.card(
          p,
          cu.multiplyScalar(s),
          cv.multiplyScalar(s),
          n1,
          open,
          tint,
          'broad',
          bush ? 0.4 : 1,
        );
      }
    }
  }
  return { wood: wood.P.length ? wood.wood() : null, leaves: leaf.leaf() };
}
/** A clipped hedge along a line of points. */
export function hedge(points, { high = 1.15, thick = 0.85, seed = 3 } = {}) {
  const leaf = new Mesh(),
    r = random(seed),
    core = new THREE.Group(),
    up = W(0, 0, 1);
  for (let k = 0; k < points.length - 1; k++) {
    const a = W(...points[k], 0),
      b = W(...points[k + 1], 0),
      d = b.clone().sub(a),
      L = d.length();
    d.normalize();
    const side = W(-d.y, d.x, 0);
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(L + thick * 0.72, thick * 0.72, high * 0.9),
      new THREE.MeshStandardMaterial({ color: '#1d2a12', roughness: 1 }),
    );
    box.position
      .copy(a)
      .lerp(b, 0.5)
      .setZ(high * 0.45);
    box.rotation.z = Math.atan2(d.y, d.x);
    box.castShadow = box.receiveShadow = true;
    core.add(box);
    const faces = [
      [side, W(0, 0, 1), high],
      [side.clone().negate(), W(0, 0, 1), high],
      [up, side, thick],
    ];
    if (!k) faces.push([d.clone().negate(), side, 0]);
    if (k === points.length - 2) faces.push([d.clone(), side, 0]);
    for (const [n, w, size] of faces) {
      const end = !size,
        len = end ? thick : L + 0.2,
        tall = end ? high : size,
        m = Math.round(len * tall * 17);
      for (let i = 0; i < m; i++) {
        const s = r(),
          t = r(),
          p = end
            ? a
                .clone()
                .addScaledVector(d, n.dot(d) > 0 ? L + thick * 0.42 : -thick * 0.42)
                .addScaledVector(side, (s - 0.5) * thick)
                .setZ(t * high)
            : a.clone().addScaledVector(d, s * (L + 0.2) - 0.1);
        if (!end) {
          if (n === up) p.addScaledVector(side, (t - 0.5) * thick).setZ(high * 0.97);
          else p.addScaledVector(n, thick * 0.46).setZ(0.06 + t * (high - 0.08));
        }
        p.x += (r() - 0.5) * 0.05;
        p.y += (r() - 0.5) * 0.05;
        p.z += (r() - 0.5) * 0.05;
        const f = n
            .clone()
            .add(W((r() - 0.5) * 0.9, (r() - 0.5) * 0.9, (r() - 0.5) * 0.9))
            .normalize(),
          u = W()
            .crossVectors(f, Math.abs(f.z) < 0.9 ? up : W(1, 0, 0))
            .normalize(),
          v = W().crossVectors(f, u),
          q = r() * 6.28,
          z = 0.2 + r() * 0.1,
          g = 0.78 + r() * 0.4;
        leaf.card(
          p,
          u
            .clone()
            .multiplyScalar(Math.cos(q) * z)
            .addScaledVector(v, Math.sin(q) * z),
          v
            .clone()
            .multiplyScalar(Math.cos(q) * z)
            .addScaledVector(u, -Math.sin(q) * z),
          n
            .clone()
            .add(W(0, 0, 0.25))
            .normalize(),
          clamp(0.35 + 0.6 * (p.z / high), 0, 1),
          [0.9 * g, g, 0.8 * g],
          'broad',
          0.25,
        );
      }
    }
  }
  const g = new THREE.Group(),
    m = new THREE.Mesh(leaf.leaf(), leafMaterial());
  m.receiveShadow = true;
  g.add(core, m);
  return g;
}
/** Tufts of grass where the function says so. */
export function grass(count, place, seed = 5) {
  const r = random(seed),
    leaf = new Mesh();
  for (let i = 0; i < count; i++) {
    const p = place(r);
    if (!p) continue;
    const a = r() * 3.14,
      s = 0.1 + r() * 0.12,
      h = 0.055 + r() * 0.085,
      g = 0.72 + r() * 0.42;
    for (const b of [a, a + 1.57])
      leaf.card(
        W(p[0], p[1], (p[2] ?? 0.12) + h * 0.9),
        W(Math.cos(b) * s, Math.sin(b) * s, 0),
        W(0, 0, h),
        W(0.0, 0, 1),
        0.86,
        [g, g, 0.8 * g],
        'grass',
        0.35,
      );
  }
  const m = new THREE.Mesh(leaf.leaf(), leafMaterial());
  m.receiveShadow = true;
  return m;
}
/** The edge of the forest far away, as one ring with a drawn picture. */
let woods = null;
export function horizon(radius = 170, high = 17) {
  if (!woods) {
    const W = 2048,
      H = 256,
      c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const x = c.getContext('2d'),
      r = random(31),
      top = (u) =>
        0.5 +
        0.2 * Math.sin(u * 6.283 * 3 + 1) +
        0.14 * Math.sin(u * 6.283 * 7) +
        0.1 * Math.sin(u * 6.283 * 17 + 2);
    for (const [k, light, n] of [
      [1, 31, 190],
      [0.8, 24, 230],
      [0.58, 18, 260],
    ])
      for (let i = 0; i < n; i++) {
        const u = (i + r()) / n,
          px = u * W,
          h = H * k * (0.5 + 0.42 * top(u)) * (0.72 + 0.32 * r());
        for (const o of px < 60 ? [0, W] : px > W - 60 ? [0, -W] : [0]) {
          if (r() < 0.62) {
            x.fillStyle = `hsl(${128 + r() * 24},${20 + r() * 12}%,${light * (0.62 + 0.3 * r())}%)`;
            const w = h * 0.17;
            x.beginPath();
            x.moveTo(px + o, H - h);
            for (let j = 1; j <= 9; j++) {
              const t = j / 9;
              x.lineTo(px + o + w * t * (j % 2 ? 1.12 : 0.8), H - h + h * t);
            }
            for (let j = 9; j >= 1; j--) {
              const t = j / 9;
              x.lineTo(px + o - w * t * (j % 2 ? 1.12 : 0.8), H - h + h * t);
            }
            x.fill();
          } else {
            x.fillStyle = `hsl(${84 + r() * 26},${28 + r() * 14}%,${light * (0.95 + 0.4 * r())}%)`;
            for (let j = 0; j < 11; j++) {
              x.beginPath();
              x.arc(
                px + o + (r() - 0.5) * h * 0.42,
                H - h * (0.28 + 0.5 * r()),
                h * (0.11 + 0.07 * r()),
                0,
                7,
              );
              x.fill();
            }
            x.fillRect(px + o - h * 0.12, H - h * 0.32, h * 0.24, h * 0.32);
          }
        }
      }
    x.fillStyle = 'hsl(110,24%,11%)';
    x.fillRect(0, H - 14, W, 14);
    woods = new THREE.CanvasTexture(c);
    woods.colorSpace = THREE.SRGBColorSpace;
    woods.wrapS = THREE.RepeatWrapping;
    woods.repeat.x = 3;
    woods.anisotropy = 4;
  }
  const g = new THREE.CylinderGeometry(radius, radius, high, 72, 1, true);
  g.rotateX(Math.PI / 2);
  const N = g.attributes.normal;
  for (let i = 0; i < N.count; i++) N.setXYZ(i, 0, 0, 1);
  const m = new THREE.MeshStandardMaterial({
    map: woods,
    alphaTest: 0.4,
    side: THREE.BackSide,
    roughness: 1,
  });
  m.onBeforeCompile = (s) => {
    s.uniforms.snow = WEATHER.snow;
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float snow;')
      .replace(
        '#include <map_fragment>',
        '#include <map_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.62, 0.68, 0.75), snow * 0.55);',
      )
      .replace(
        '#include <normal_fragment_begin>',
        'float faceDirection = 1.0; vec3 normal = normalize((viewMatrix * vec4(0.0, 0.0, 1.0, 0.0)).xyz); vec3 nonPerturbedNormal = normal;',
      );
  };
  const o = new THREE.Mesh(g, m);
  o.position.z = high / 2 - 0.4;
  return o;
}
/** The same trees at many places, in few drawings. */
export function forest(list, { far = false } = {}) {
  const g = new THREE.Group(),
    by = new Map();
  for (const t of list) {
    const k = `${t.kind}:${t.seed}`;
    if (!by.has(k)) by.set(k, []);
    by.get(k).push(t);
  }
  const o = new THREE.Object3D();
  for (const [k, ts] of by) {
    const [kind, seed] = k.split(':'),
      T = tree(kind, Number(seed), far);
    for (const [geo, mat, cast] of [
      [T.wood, barkMaterial(kind), !far],
      [T.leaves, leafMaterial(), !far],
    ]) {
      if (!geo) continue;
      const m = new THREE.InstancedMesh(geo, mat, ts.length);
      ts.forEach((t, i) => {
        o.position.set(t.x, t.y, t.z ?? 0.1);
        o.rotation.set(0, 0, t.turn ?? t.x * 3.7 + t.y);
        o.scale.setScalar(t.s ?? 1);
        o.updateMatrix();
        m.setMatrixAt(i, o.matrix);
      });
      m.castShadow = cast;
      m.receiveShadow = true;
      m.computeBoundingSphere();
      g.add(m);
    }
  }
  return g;
}
