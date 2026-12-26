// What falls from the sky, round the camera: rain as thin lines and snow as soft flakes.
import * as THREE from 'three';
import { random } from './flat.js';
import { TIME } from './ground.js';
const BOX = [22, 22, 12];
export class Falling {
  constructor() {
    const r = random(9),
      n = 2600,
      P = new Float32Array(n * 6),
      E = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) {
      const p = [r(), r(), r()];
      for (const e of [0, 1]) {
        P.set(p, (2 * i + e) * 3);
        E[2 * i + e] = e;
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(P, 3));
    g.setAttribute('end', new THREE.BufferAttribute(E, 1));
    this.eye = { value: new THREE.Vector3() };
    this.tint = { value: new THREE.Color('#cfd8e2') };
    this.rain = new THREE.LineSegments(
      g,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { clock: TIME, eye: this.eye, tint: this.tint },
        vertexShader: `attribute float end; uniform float clock; uniform vec3 eye; varying float vA; void main() { vec3 b = vec3(${BOX.map((q) => q.toFixed(1)).join(', ')}); float sp = 9.0 + 2.5 * fract(position.x * 91.7); vec3 p = position * b; p.z -= clock * sp; p.x += clock * 1.1; p = mod(p - eye + b * 0.5, b) - b * 0.5 + eye; p.z += end * 0.42; p.x -= end * 0.05; vec4 v = viewMatrix * vec4(p, 1.0); vA = smoothstep(11.0, 3.0, -v.z) * smoothstep(0.4, 1.6, -v.z) * (1.0 - 0.7 * end); gl_Position = projectionMatrix * v; }`,
        fragmentShader:
          'uniform vec3 tint; varying float vA; void main() { gl_FragColor = vec4(tint, vA * 0.5); }',
      }),
    );
    this.rain.frustumCulled = false;
    this.rain.renderOrder = 20;
    const m = 3200,
      Q = new Float32Array(m * 3);
    for (let i = 0; i < m * 3; i++) Q[i] = r();
    const h = new THREE.BufferGeometry();
    h.setAttribute('position', new THREE.BufferAttribute(Q, 3));
    this.snow = new THREE.Points(
      h,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: {
          clock: TIME,
          eye: this.eye,
          tint: { value: new THREE.Color('#ffffff') },
          px: (this.px = { value: 600 }),
        },
        vertexShader: `uniform float clock, px; uniform vec3 eye; varying float vA; void main() { vec3 b = vec3(${BOX.map((q) => q.toFixed(1)).join(', ')}); float k = fract(position.y * 53.1), sp = 0.9 + 0.7 * k; vec3 p = position * b; p.z -= clock * sp; p.x += 0.35 * sin(clock * (0.6 + k) + position.z * 40.0) + clock * 0.5; p.y += 0.35 * cos(clock * (0.5 + k) + position.x * 40.0); p = mod(p - eye + b * 0.5, b) - b * 0.5 + eye; vec4 v = viewMatrix * vec4(p, 1.0); vA = smoothstep(11.0, 5.0, -v.z) * smoothstep(0.5, 1.8, -v.z); gl_PointSize = clamp(px * (0.018 + 0.016 * k) / -v.z, 1.0, 26.0); gl_Position = projectionMatrix * v; }`,
        fragmentShader:
          'uniform vec3 tint; varying float vA; void main() { float d = length(gl_PointCoord - 0.5); gl_FragColor = vec4(tint, vA * smoothstep(0.5, 0.15, d) * 0.85); }',
      }),
    );
    this.snow.frustumCulled = false;
    this.snow.renderOrder = 20;
    this.rain.visible = this.snow.visible = false;
  }
}
/** The windscreen in rain or snow: drops that gather until the wiper takes them. Its plane is given by four corners in the car. */
export function windscreen() {
  const P = [
      [0.985, 0.72, 0.985],
      [0.985, -0.72, 0.985],
      [0.17, -0.56, 1.392],
      [0.17, 0.56, 1.392],
    ],
    g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P.flat(), 3));
  g.setAttribute(
    'spot',
    new THREE.Float32BufferAttribute([0.72, 0, -0.72, 0, -0.56, 0.91, 0.56, 0.91], 2),
  );
  g.setIndex([0, 1, 2, 0, 2, 3]);
  const u = {
    clock: TIME,
    much: { value: 0 },
    snowy: { value: 0 },
    glow: { value: 1 },
    wipe: { value: 0 },
  };
  const m = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: u,
      vertexShader:
        'attribute vec2 spot; varying vec2 q; void main() { q = spot; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `varying vec2 q; uniform float clock, much, snowy, glow; float h(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
const float T = 2.6; float since(vec2 p) { float best = 9.0; for (int i = 0; i < 2; i++) { vec2 c = p - vec2(i == 0 ? 0.50 : -0.12, -0.04); float r = length(c), a = atan(c.y, -c.x); if (r < 0.10 || r > 0.63 || a < 0.02 || a > 2.2) continue; float w = a / 2.2, up = w * 0.5, back = 1.0 - w * 0.5, f = fract(clock / T) * 2.4; float g1 = f - up, g2 = f - back; if (g1 < 0.0) g1 += 2.4; if (g2 < 0.0) g2 += 2.4; best = min(best, min(g1, g2) * T / 2.4); } return best; }
void main() { float s = since(q); vec4 c = vec4(0.0); for (int k = 0; k < 2; k++) { float z = (k == 0 ? 46.0 : 27.0) * (snowy > 0.5 ? 1.75 : 1.0); vec2 p = q * z + float(k) * 7.3, i = floor(p), f = fract(p) - 0.5; float a = h(i + 3.1), b = h(i + 9.7), e = h(i + 17.3); f -= (vec2(a, b) - 0.5) * 0.6; float r = (0.12 + 0.22 * e) * (k == 0 ? 0.9 : 1.0), d = length(f * vec2(1.0, 0.86)); float there = step(b, much * (snowy > 0.5 ? clamp(s * (k == 0 ? 0.11 : 0.045), 0.0, s > 8.0 ? 0.5 : 0.3) : clamp(s * (k == 0 ? 0.42 : 0.2), 0.0, s > 8.0 ? 0.62 : 0.7))); float m = smoothstep(r, r * 0.72, d) * there; if (snowy > 0.5) c = max(c, vec4(vec3(0.93, 0.95, 0.98) * glow, m * (0.42 + 0.3 * e))); else { float lit = smoothstep(0.1, -0.9, f.y / r), rim = smoothstep(r * 0.5, r, d); vec3 col = mix(vec3(0.10, 0.12, 0.14), vec3(0.92, 0.95, 0.98), lit) * glow; c = max(c, vec4(col, m * mix(0.26, 0.62, rim))); } } gl_FragColor = c; }`,
    }),
  );
  m.renderOrder = 30;
  m.frustumCulled = false;
  const blades = [0.5, -0.12].map((y) => {
    const g2 = new THREE.Group(),
      arm = new THREE.Mesh(
        new THREE.BoxGeometry(0.012, 0.018, 0.6),
        new THREE.MeshStandardMaterial({ color: '#0c0d0f', roughness: 0.6 }),
      );
    arm.position.z = 0.33;
    g2.add(arm);
    const pivot = new THREE.Group();
    pivot.position.set(1.02, y, 0.955);
    pivot.rotation.y = -1.107;
    pivot.add(g2);
    return { pivot, g2 };
  });
  const all = new THREE.Group();
  all.add(m, ...blades.map((b) => b.pivot));
  return {
    all,
    u,
    move(t) {
      const f = ((t / 2.6) % 1) * 2.4,
        w = f < 0.5 ? f * 2 : f < 1 ? 2 - f * 2 : 0,
        a = 2.2 * w;
      for (const b of blades) b.g2.rotation.x = Math.PI / 2 - a;
    },
  };
}
