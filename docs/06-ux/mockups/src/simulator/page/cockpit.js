import * as THREE from 'three';
import { clamp } from './flat.js';
import { noiseMap } from './ground.js';
import { NIGHT } from './town.js';
/** Things in the cabin: they sit in the shade of the roof, and the light comes in through the windows. */
const inside = (m, look = '') => {
  m.onBeforeCompile = (s) => {
    s.uniforms.noiseTex = { value: noiseMap() };
    s.uniforms.dark_ = NIGHT;
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nattribute float open; varying float vOpen; varying vec3 vObj;',
      )
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvOpen = open; vObj = position;',
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying float vOpen; varying vec3 vObj; uniform sampler2D noiseTex; uniform float dark_;',
      )
      .replace('#include <color_fragment>', `#include <color_fragment>\n${look}`)
      .replace(
        '#include <aomap_fragment>',
        'float od = clamp(vOpen, 0.0, 1.0), lit = smoothstep(0.55, 1.05, vObj.x + vObj.z * 0.25); od = mix(0.10, 1.0, od); float grey = dot(reflectedLight.indirectDiffuse, vec3(0.3, 0.59, 0.11)); reflectedLight.indirectDiffuse = mix(vec3(grey) * vec3(1.03, 1.0, 0.96), reflectedLight.indirectDiffuse, 0.25) * od * mix(1.25, 1.75, lit); reflectedLight.directDiffuse *= od * mix(0.16, 0.5, lit); reflectedLight.directSpecular *= 0.25; reflectedLight.indirectSpecular *= od * 0.55; if (dark_ > 0.0) { vec3 g1 = vObj - vec3(0.50, 0.36, 1.0), g2 = vObj - vec3(0.44, -0.04, 1.02); reflectedLight.directDiffuse += dark_ * material.diffuseColor * vec3(0.62, 0.80, 1.0) * (0.022 + 0.010 / (0.03 + dot(g1, g1)) + 0.012 / (0.03 + dot(g2, g2))) * 0.9; }',
      );
  };
  m.customProgramCacheKey = () => 'inside' + look;
  return m;
};
const S = (o) => new THREE.MeshStandardMaterial(o),
  GRAIN =
    'vec4 gr = texture2D(noiseTex, vObj.yx * 7.0 + vObj.z * 5.0); diffuseColor.rgb *= 0.78 + 0.44 * gr.a;';
const WOOD =
  'float ry = vObj.y * 0.35, rz = vObj.z * 6.0 + vObj.x * 2.0; vec4 w1 = texture2D(noiseTex, vec2(ry, rz)), w2 = texture2D(noiseTex, vec2(ry * 3.0, rz * 4.0)); diffuseColor.rgb *= 0.72 + 0.5 * w1.r * (0.75 + 0.5 * w2.a);';
export class Cockpit {
  constructor(model) {
    const g = (this.g = new THREE.Group()),
      t = (w, h) => {
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        const x = new THREE.CanvasTexture(c);
        x.colorSpace = THREE.SRGBColorSpace;
        x.anisotropy = 4;
        return { c, x: c.getContext('2d'), t: x };
      };
    this.gauge = t(672, 202);
    this.map = t(568, 328);
    this.back = new THREE.WebGLRenderTarget(512, 124, { samples: 2, type: THREE.HalfFloatType });
    this.back.texture.colorSpace = THREE.LinearSRGBColorSpace;
    this.meta = model.meta;
    const glowing = (q) => new THREE.MeshBasicMaterial({ map: q.t, toneMapped: false }),
      mats = {
        top: inside(S({ color: '#4a4f55', roughness: 0.92 }), GRAIN),
        low: inside(S({ color: '#b3ada1', roughness: 0.9 }), GRAIN),
        wood: inside(S({ color: '#d8b483', roughness: 0.5 }), WOOD),
        dark: inside(S({ color: '#101214', roughness: 0.45 })),
        chrome: inside(S({ color: '#b9bec3', metalness: 0.85, roughness: 0.3 })),
        lining: inside(S({ color: '#d9d6ce', roughness: 0.95 }), GRAIN),
        door: inside(S({ color: '#5d6166', roughness: 0.9 }), GRAIN),
        seat: inside(S({ color: '#6d7278', roughness: 0.95 }), GRAIN),
        leather: inside(S({ color: '#1d1f22', roughness: 0.62 }), GRAIN),
        spoke: inside(S({ color: '#3b3f44', roughness: 0.4, metalness: 0.4 })),
        skin: inside(S({ color: '#d9a07c', roughness: 0.6 })),
        sleeve: inside(S({ color: '#3c6382', roughness: 0.95 }), GRAIN),
        map: glowing(this.map),
        gauge: glowing(this.gauge),
        rearview: new THREE.MeshBasicMaterial({ map: this.back.texture }),
      };
    const turn = (this.turn = new THREE.Group()),
      tilt = new THREE.Group();
    tilt.position.set(...model.meta.wheel);
    tilt.rotation.y = -model.meta.tilt;
    tilt.add(turn);
    g.add(tilt);
    this.hands = [1, -1].map((s) => {
      const h = new THREE.Group();
      tilt.add(h);
      return { s, h };
    });
    for (const p of model.parts) {
      if (/map|gauge|rearview/.test(p.material))
        p.geometry.setAttribute(
          'uv',
          new THREE.Float32BufferAttribute(
            p.material === 'rearview' ? [1, 0, 0, 0, 0, 1, 1, 1] : [0, 0, 1, 0, 1, 1, 0, 1],
            2,
          ),
        );
      const q = new THREE.Mesh(p.geometry, mats[p.material]);
      (p.turn ? turn : p.hand ? this.hands.find((h) => h.s === p.hand).h : g).add(q);
    }
    this.cam = new THREE.PerspectiveCamera(17, 512 / 124, 0.3, 1500);
    this.cam.up.set(0, 0, 1);
    this.mats = mats;
    this.n = 0;
  }
  /** The map of the place as it shows on the screen, drawn once. */
  place(plan) {
    const N = 480,
      c = document.createElement('canvas');
    c.width = c.height = N;
    const x = c.getContext('2d'),
      d = x.createImageData(N, N);
    for (let j = 0; j < N; j++)
      for (let i = 0; i < N; i++) {
        const e = plan.road(((i + 0.5) / N - 0.5) * 120, (0.5 - (j + 0.5) / N) * 120),
          k = 4 * (j * N + i),
          a = clamp(0.5 - e / 0.3, 0, 1),
          b = clamp(0.5 - (Math.abs(e) - 0.35) / 0.3, 0, 1),
          m = (u, v, w) => u + (v - u) * a + (w - (u + (v - u) * a)) * b * 0.6;
        d.data[k] = m(38, 92, 126);
        d.data[k + 1] = m(46, 100, 134);
        d.data[k + 2] = m(54, 112, 146);
        d.data[k + 3] = 255;
      }
    x.putImageData(d, 0, 0);
    this.base = c;
    this.last = null;
  }
  /** Draws what the screens show: the speed, the limit, the blinkers, and the way on the map. */
  screens({ speed = 0, blink = 0, limit = 40, x = 0, y = 0, a = 0, way = null, s = 0, next = '' }) {
    const G = this.gauge.x,
      key = `${Math.round(speed)}|${blink}|${limit}`;
    if (key !== this.last) {
      this.last = key;
      G.fillStyle = '#0a0d10';
      G.fillRect(0, 0, 672, 202);
      G.fillStyle = '#f4f7f9';
      G.textAlign = 'center';
      G.textBaseline = 'middle';
      G.font = '700 128px Rubik, Arial, sans-serif';
      G.fillText(String(Math.round(speed)), 336, 92);
      G.font = '500 30px Rubik, Arial, sans-serif';
      G.fillStyle = '#9aa7b2';
      G.fillText('km/h', 336, 172);
      for (const [q, X] of [
        [-1, 176],
        [1, 496],
      ]) {
        G.fillStyle = blink === q ? '#37d67a' : '#1b2329';
        G.beginPath();
        G.moveTo(X + q * 34, 90);
        G.lineTo(X, 58);
        G.lineTo(X, 77);
        G.lineTo(X - q * 30, 77);
        G.lineTo(X - q * 30, 103);
        G.lineTo(X, 103);
        G.lineTo(X, 122);
        G.fill();
      }
      if (limit) {
        G.beginPath();
        G.arc(600, 92, 44, 0, 7);
        G.fillStyle = '#c8202a';
        G.fill();
        G.beginPath();
        G.arc(600, 92, 34, 0, 7);
        G.fillStyle = '#f7d21c';
        G.fill();
        G.fillStyle = '#111';
        G.font = '700 40px Rubik, Arial, sans-serif';
        G.fillText(String(limit), 600, 95);
      }
      G.fillStyle = '#9aa7b2';
      G.font = '600 44px Rubik, Arial, sans-serif';
      G.fillText('D', 72, 92);
      this.gauge.t.needsUpdate = true;
    }
    if (this.n++ % 3 === 0 && this.base) {
      const M = this.map.x,
        k = 6.4;
      M.setTransform(1, 0, 0, 1, 0, 0);
      M.fillStyle = '#262e36';
      M.fillRect(0, 0, 568, 328);
      M.save();
      M.translate(284, 226);
      M.rotate(a - Math.PI / 2);
      M.scale(k, k);
      M.translate(-x, y);
      M.imageSmoothingQuality = 'high';
      M.drawImage(this.base, -60, -60, 120, 120);
      if (way) {
        M.lineJoin = M.lineCap = 'round';
        for (const [c, w] of [
          ['#0c2b45', 2.5],
          ['#4db3ff', 1.7],
        ]) {
          M.strokeStyle = c;
          M.lineWidth = w;
          M.beginPath();
          for (let i = Math.max(0, Math.floor(s / way.step)); i < way.p.length; i += 4)
            M.lineTo(way.p[i][0], -way.p[i][1]);
          M.stroke();
        }
      }
      M.restore();
      M.fillStyle = '#fff';
      M.beginPath();
      M.moveTo(284, 200);
      M.lineTo(304, 246);
      M.lineTo(284, 236);
      M.lineTo(264, 246);
      M.fill();
      if (next) {
        M.fillStyle = 'rgba(10,14,18,.82)';
        M.fillRect(0, 0, 568, 62);
        M.fillStyle = '#fff';
        M.font = '600 30px Rubik, Arial, sans-serif';
        M.textBaseline = 'middle';
        M.textAlign = 'left';
        M.fillText(next, 22, 33);
      }
      this.map.t.needsUpdate = true;
    }
  }
  /** Turns the wheel, with the hands on it. */
  steer(k) {
    this.turn.rotation.x = k;
    this.hands.forEach(({ h }) => {
      h.rotation.x = clamp(k, -0.95, 0.95);
    });
  }
  mirror(r, scene, car) {
    const p = this.cam,
      q = (x, y, z) => car.localToWorld(new THREE.Vector3(x, y, z));
    p.position.copy(q(-1.9, 0, 1.32));
    p.lookAt(q(-12, 0, 1.0));
    const vis = [this.g.visible, car.visible],
      tone = r.toneMapping;
    this.g.visible = false;
    car.visible = false;
    r.toneMapping = THREE.NoToneMapping;
    r.setRenderTarget(this.back);
    r.render(scene, p);
    r.setRenderTarget(null);
    r.toneMapping = tone;
    [this.g.visible, car.visible] = vis;
  }
}
