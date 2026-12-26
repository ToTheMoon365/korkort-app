import * as THREE from 'three';
import { shine } from './lamps.js';
import { Falling } from './weather.js';
import { clamp, mix, random } from './flat.js';
import { TIME, WEATHER, groundMap, groundMaterial, kerbs, stoneMaterial } from './ground.js';
import { SUN, forest, grass, hedge, horizon } from './green.js';
import {
  NIGHT,
  fence,
  flag,
  house,
  lamp,
  lampHead,
  lightWindows,
  railing,
  school,
} from './town.js';
import { block, shelter, wall, within } from './city.js';
import { signPost } from './signs.js';
import { LIGHT, environment, skyDome } from './sky.js';

export class World {
  constructor(canvas, { ratio = devicePixelRatio, shadow = 4096, light = 'day' } = {}) {
    const r = (this.r = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
    }));
    r.setPixelRatio(ratio);
    r.shadowMap.enabled = true;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    const s = (this.s = new THREE.Scene());
    this.cam = new THREE.PerspectiveCamera(30, 1, 0.12, 900);
    this.cam.up.set(0, 0, 1);
    this.dome = null;
    const sun = (this.sun = new THREE.DirectionalLight('#fff', 1));
    sun.castShadow = true;
    sun.shadow.mapSize.set(shadow, shadow);
    sun.shadow.bias = -0.00035;
    sun.shadow.normalBias = 0.03;
    sun.shadow.radius = 2.2;
    s.add(sun, sun.target);
    this.falling = new Falling();
    s.add(this.falling.rain, this.falling.snow);
    this.light(light);
    this.focus(0, 0, 30);
  }
  light(name) {
    const l = (this.L = LIGHT[name]);
    if (this.dome) this.s.remove(this.dome);
    this.dome = skyDome(l);
    this.dome.scale.setScalar(700);
    this.dome.renderOrder = -5;
    this.s.add(this.dome);
    this.s.environment = environment(this.r, l);
    this.s.environmentIntensity = l.env;
    this.s.fog = new THREE.Fog(l.haze, l.fog?.[0] ?? 55, l.fog?.[1] ?? 330);
    this.sun.color.copy(l.sunColour);
    this.sun.intensity = l.sunPower;
    this.r.toneMappingExposure = l.exposure;
    SUN.dir.value.copy(l.sun);
    SUN.colour.value.copy(l.sunColour).multiplyScalar(l.sunPower / 3.6);
    NIGHT.value = l.night || 0;
    lightWindows(l.night || 0);
    lampHead.emissiveIntensity = this.plan?.unlit ? 0 : 7 * (l.night || 0);
    this.shine();
    if (this.at) this.focus(...this.at);
  }
  /** Lights the street lamps near the middle, and the head lamps of the cars. */
  shine(beams = []) {
    const white = WEATHER.snow.value > 0;
    shine(
      this.L.night || 0,
      this.plan?.unlit ? [] : (this.lamps || []).map((q) => [...q, white ? 0.5 : 1]),
      white ? beams.map(([x, y, z, k, a]) => [x, y, z, k * 0.55, a]) : beams,
      this.at || [0, 0],
    );
  }
  /** Dry, rain, snow or fog, for the light that the scene has. */
  weather(kind, light = 'day') {
    this.kind = kind;
    const dark = light === 'night' || light === 'dusk';
    this.light(
      dark
        ? light
        : kind === 'rain'
          ? 'grey'
          : kind === 'snow'
            ? 'white'
            : kind === 'fog'
              ? 'white'
              : light,
    );
    WEATHER.wet.value = kind === 'rain' ? 1 : 0;
    WEATHER.rain.value = kind === 'rain' ? 1 : 0;
    WEATHER.snow.value = kind === 'snow' ? 1 : 0;
    this.falling.rain.visible = kind === 'rain';
    this.falling.snow.visible = kind === 'snow';
    this.falling.tint.value.set(light === 'night' ? '#5f6c80' : '#d6dee7');
    const f = this.s.fog;
    if (kind === 'fog') {
      f.near = 4;
      f.far = 62;
    } else if (kind !== 'dry' && dark) f.far *= 0.7;
    this.air = [f.near, f.far];
  }
  /**
   * From above one looks down through a thin layer of fog, rain or snow, and the eye gets used to the
   * dark. So the higher the camera is, the clearer the scene, and everyone on it can be seen.
   */
  thin() {
    const { cam, L, kind, at, air } = this,
      f = this.s.fog,
      up = clamp((cam.position.z - 4) / 22, 0, 1);
    this.r.toneMappingExposure = L.exposure * (1 + (L.above || 0) * up);
    if (!air || !at) return;
    const far = Math.hypot(cam.position.x - at[0], cam.position.y - at[1], cam.position.z);
    const fog = kind === 'fog';
    f.near = mix(air[0], Math.max(air[0], far * (fog ? 0.6 : 0.72)), up);
    f.far = mix(air[1], Math.max(air[1], far * (fog ? 1.95 : 5)), up);
  }
  focus(x, y, reach) {
    this.at = [x, y, reach];
    const c = this.sun.shadow.camera;
    Object.assign(c, { left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far: 160 });
    c.updateProjectionMatrix();
    this.sun.target.position.set(x, y, 0);
    this.sun.position.copy(this.L.sun).multiplyScalar(80).add(this.sun.target.position);
  }
  size(w, h) {
    this.r.setSize(w, h, false);
    this.cam.aspect = w / h;
    this.cam.updateProjectionMatrix();
  }
  place(plan) {
    this.plan = plan;
    const map = groundMap(plan),
      grid = () => {
        const at = [
            -450,
            -260,
            -150,
            -95,
            ...Array.from({ length: 37 }, (_, i) => -63 + i * 3.5),
            95,
            150,
            260,
            450,
          ],
          n = at.length,
          P = [],
          N = [],
          I = [];
        for (const y of at)
          for (const x of at) {
            P.push(x, y, 0);
            N.push(0, 0, 1);
          }
        for (let j = 0; j < n - 1; j++)
          for (let i = 0; i < n - 1; i++) {
            const a = j * n + i;
            I.push(a, a + 1, a + n, a + 1, a + n + 1, a + n);
          }
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
        g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
        g.setIndex(I);
        return g;
      },
      big = grid(),
      road = new THREE.Mesh(big, groundMaterial(map, false)),
      land = new THREE.Mesh(big, groundMaterial(map, true));
    land.position.z = 0.12;
    road.receiveShadow = land.receiveShadow = true;
    const kerb = new THREE.Mesh(kerbs(plan), stoneMaterial());
    kerb.receiveShadow = kerb.castShadow = true;
    const g = (this.here = new THREE.Group());
    this.s.add(g);
    g.add(road, land, kerb);
    const far = [],
      r = random(21);
    for (let i = 0; i < 130; i++) {
      const a = r() * 6.283,
        q = 60 + r() * 80,
        x = Math.cos(a) * q,
        y = Math.sin(a) * q;
      if (plan.road(clamp(x, -59, 59), clamp(y, -59, 59)) < 7) continue;
      if (plan.map?.buildings.some((b) => within(b.shape, x, y, 6))) continue;
      const k = r();
      far.push({
        kind: k < 0.5 ? 'spruce' : k < 0.78 ? 'birch' : 'broad',
        seed: 1 + (i % 2),
        x,
        y,
        s: 0.85 + r() * 0.5,
        turn: r() * 6,
      });
    }
    g.add(forest(far, { far: true }), horizon());
  }
  /** Takes the place away, with what was drawn for it alone. */
  clear() {
    if (this.here) {
      this.s.remove(this.here);
      this.here.traverse((o) => {
        if (o.geometry && !o.userData.shared) o.geometry.dispose();
      });
    }
    this.here = null;
    this.lamps = [];
  }
  /** Houses, gardens, trees, lamps and signs round the place. */
  async village() {
    const g = this.here,
      plan = this.plan,
      // The gardens round a crossing may be turned a quarter or more, and look like those of another one.
      quarters = plan.turned || 0,
      [c, s] = [
        [1, 0],
        [0, 1],
        [-1, 0],
        [0, -1],
      ][quarters],
      spin = ([x, y]) => [x * c - y * s, x * s + y * c],
      round = (points) => points.map(spin),
      put = (o, x, y, turn = 0) => {
        o.position.set(...spin([x, y]), 0.1);
        o.rotation.z = turn + (quarters * Math.PI) / 2;
        g.add(o);
        return o;
      },
      lamps = (list) => {
        for (const [x, y, t] of list) {
          const l = lamp(...spin([x, y]), t + (quarters * Math.PI) / 2);
          this.lamps.push(l.userData.light);
          g.add(l);
        }
      },
      trees = (T) =>
        g.add(
          forest(
            T.map(([kind, seed, x, y, k]) => {
              const [u, v] = spin([x, y]);
              return { kind, seed, x: u, y: v, s: k };
            }),
          ),
        ),
      tufts = (along, n) =>
        g.add(
          grass(n, (q) => {
            const [a, b] = round(along[Math.floor(q() * along.length)]),
              t = q(),
              o = (q() - 0.5) * (q() < 0.5 ? 0.35 : 1.3),
              L = Math.hypot(b[0] - a[0], b[1] - a[1]);
            return [
              a[0] + (b[0] - a[0]) * t - ((b[1] - a[1]) / L) * o,
              a[1] + (b[1] - a[1]) * t + ((b[0] - a[0]) / L) * o,
            ];
          }),
        );
    this.lamps = [];
    if (plan.kind === 'crossing') {
      put(house({ colour: '#8c2b20', roof: '#3b3735', seed: 1 }), 17.2, 17.8, 0.0);
      put(house({ colour: '#d9a441', roof: '#8a3f2c', seed: 2, w: 8.6 }), -18.2, 17.4, 0.06);
      put(house({ colour: '#e9e4d6', roof: '#43403f', seed: 3 }), 38, 18.5, 0);
      put(house({ colour: '#7f281e', roof: '#7c3a2a', seed: 4 }), -39, 18, 0);
      put(house({ colour: '#5b7684', roof: '#3b3735', seed: 5 }), 15.5, 41, Math.PI / 2);
      put(house({ colour: '#8c2b20', roof: '#8a3f2c', seed: 6 }), -16.5, 43, -Math.PI / 2);
      put(house({ colour: '#cfc7b2', roof: '#7c3a2a', seed: 7 }), 21, -21, Math.PI);
      put(house({ colour: '#8c2b20', roof: '#3b3735', seed: 8 }), -23, -23, Math.PI);
      g.add(
        fence(
          round([
            [7.0, 26],
            [7.0, 11.2],
            [9.4, 7.6],
            [30, 7.6],
          ]),
        ),
        flag(...spin([9.6, 11.2]), 8.6),
        hedge(
          round([
            [-6.6, 30],
            [-6.6, 12.2],
          ]),
          { seed: 1 },
        ),
        hedge(
          round([
            [-12.4, 6.7],
            [-32, 6.7],
          ]),
          { seed: 2 },
        ),
        hedge(
          round([
            [6.6, -30],
            [6.6, -12.6],
          ]),
          { seed: 3 },
        ),
        hedge(
          round([
            [12.6, -6.7],
            [34, -6.7],
          ]),
          { seed: 4 },
        ),
        hedge(
          round([
            [-12.6, -6.7],
            [-30, -6.7],
          ]),
          { seed: 5, high: 0.85 },
        ),
        hedge(
          round([
            [-6.6, -12.6],
            [-6.6, -30],
          ]),
          { seed: 6, high: 0.85 },
        ),
      );
      trees([
        ['birch', 1, 10.6, 25, 1],
        ['birch', 2, 27, 12, 0.95],
        ['broad', 1, -10.2, 11.4, 0.92],
        ['broad', 2, -27.5, 13, 1.05],
        ['bush', 1, 11.8, 12.9, 1],
        ['bush', 2, 21.6, 12.6, 1.1],
        ['bush', 3, -13.2, 12.6, 0.9],
        ['bush', 1, -21.5, 12.4, 1.1],
        ['broad', 2, 13.5, -14, 0.9],
        ['spruce', 1, 26, 27, 1],
        ['spruce', 2, 9.8, 33, 0.9],
        ['spruce', 1, -10, 34, 1.05],
        ['birch', 2, -27, 27, 1.1],
        ['broad', 1, 34, -14, 1],
        ['birch', 1, -14.5, -13.5, 0.8],
        ['broad', 1, -33, -13, 1],
        ['spruce', 2, 31, 34, 1.1],
        ['birch', 1, 46, 11, 1],
        ['broad', 2, -48, 12, 1.1],
        ['broad', 1, 9.6, 48, 1],
        ['birch', 2, -10, 50, 1],
      ]);
      lamps([
        [6.0, 13.5, Math.PI],
        [-6.0, -13.5, 0],
        [-15, 6.0, -Math.PI / 2],
        [15, -6.0, Math.PI / 2],
        [6.0, 42, Math.PI],
        [42, -6.0, Math.PI / 2],
        [-6.0, -42, 0],
        [-42, 6.0, -Math.PI / 2],
      ]);
      tufts(
        [
          [
            [7.0, 26],
            [7.0, 11.2],
          ],
          [
            [7.0, 11.2],
            [9.4, 7.6],
          ],
          [
            [9.4, 7.6],
            [30, 7.6],
          ],
          [
            [-6.6, 30],
            [-6.6, 12.2],
          ],
          [
            [-12.4, 6.7],
            [-32, 6.7],
          ],
          [
            [6.6, -30],
            [6.6, -12.6],
          ],
          [
            [12.6, -6.7],
            [34, -6.7],
          ],
          [
            [-12.6, -6.7],
            [-30, -6.7],
          ],
          [
            [-6.6, -12.6],
            [-6.6, -30],
          ],
        ],
        2600,
      );
      await Promise.all(
        Object.entries(plan.signs).map(async ([road, sign]) => {
          const { at, turn } = plan.post(road),
            o = await signPost([[sign, sign === 'b4-1' ? 0.75 : 0.9]]);
          o.position.set(...at, 0.1);
          o.rotation.z = turn;
          g.add(o);
        }),
      );
    } else if (plan.kind === 'street') {
      put(school(), 21.5, 3, -Math.PI / 2);
      put(flag(0, 0, 8.4), 10.6, -12.2);
      g.add(
        railing([
          [8.6, 34],
          [8.6, 3.6],
        ]),
        railing([
          [8.6, -1.6],
          [8.6, -13.4],
        ]),
        hedge(
          [
            [-6.5, 40],
            [-6.5, 7],
          ],
          { seed: 1 },
        ),
        hedge(
          [
            [-6.5, 2],
            [-6.5, -40],
          ],
          { seed: 2 },
        ),
        fence([
          [8.6, -22],
          [8.6, -44],
        ]),
      );
      put(house({ colour: '#e9e4d6', roof: '#43403f', seed: 3 }), -17, 14, Math.PI / 2);
      put(house({ colour: '#8c2b20', roof: '#3b3735', seed: 1 }), -17.5, -8, Math.PI / 2);
      put(house({ colour: '#d9a441', roof: '#8a3f2c', seed: 2 }), -17, -30, Math.PI / 2);
      put(house({ colour: '#5b7684', roof: '#3b3735', seed: 5 }), 18.5, -33, -Math.PI / 2);
      put(house({ colour: '#8c2b20', roof: '#7c3a2a', seed: 4 }), 18.5, 44, -Math.PI / 2);
      trees([
        ['birch', 1, 11.4, 13.4, 0.9],
        ['birch', 2, 11.6, 25, 1],
        ['broad', 1, 11.2, -8.6, 0.72],
        ['broad', 2, -9.6, 4.6, 0.8],
        ['broad', 1, -10, 26, 1],
        ['birch', 1, -9.8, -19, 0.9],
        ['spruce', 1, -26, -18, 1],
        ['spruce', 2, -27, 4, 1.1],
        ['birch', 2, 12, -22, 0.9],
        ['broad', 2, 27, -23, 1],
        ['spruce', 1, 34, -12, 1],
        ['spruce', 2, 38, 18, 1.1],
        ['broad', 1, 13, 36, 0.9],
        ['bush', 1, -10.6, 9, 1],
        ['bush', 2, -10.4, -13, 1],
        ['bush', 3, 12.8, -28, 1],
        ['birch', 1, -10, 42, 1],
        ['broad', 2, -11, -42, 1],
      ]);
      lamps([
        [-5.4, -12, 0],
        [-5.4, 14, 0],
        [-5.4, -38, 0],
        [-5.4, 40, 0],
        [7.9, 27, Math.PI],
        [7.9, -27, Math.PI],
      ]);
      const post = async (list, x, y, turn) => put(await signPost(list), x, y, turn);
      await Promise.all([
        post(
          [
            ['a15-1', 0.8],
            ['c31-3', 0.6],
          ],
          4.1,
          -27.5,
          Math.PI / 2,
        ),
        post(
          [
            ['a15-1', 0.8],
            ['c31-3', 0.6],
          ],
          -4.1,
          33,
          -Math.PI / 2,
        ),
      ]);
      tufts(
        [
          [
            [8.6, 34],
            [8.6, 3.6],
          ],
          [
            [8.6, -1.6],
            [8.6, -13.4],
          ],
          [
            [-6.5, 40],
            [-6.5, 7],
          ],
          [
            [-6.5, 2],
            [-6.5, -40],
          ],
          [
            [8.6, -22],
            [8.6, -44],
          ],
        ],
        1500,
      );
    } else {
      const R = plan.outer,
        I = plan.island,
        T = plan.map ? await this.town(put, lamps) : this.suburb(put);
      for (const [kind, seed, a, d, k] of [
        ['birch', 1, 1.1, 0.24, 0.72],
        ['birch', 2, 3.4, 0.3, 0.62],
        ['broad', 1, 5.2, 0.28, 0.5],
        ['bush', 1, 0.3, 0.62, 0.8],
        ['bush', 2, 2.2, 0.6, 0.72],
        ['bush', 3, 4.3, 0.62, 0.85],
        ['bush', 1, 5.9, 0.66, 0.66],
        ['bush', 2, 3.2, 0.7, 0.6],
      ])
        T.push([kind, seed, Math.cos(a) * I * d, Math.sin(a) * I * d, k]);
      trees(T);
      g.add(
        grass(
          700,
          (w) => {
            const a = w() * 6.283,
              d = Math.sqrt(w()) * (I - 0.3);
            return [Math.cos(a) * d, Math.sin(a) * d];
          },
          9,
        ),
      );
      for (const arm of plan.arms) {
        const P = (d, v) => arm.P(d, v),
          w = plan.hw(arm, R + 1);
        const post = async (list, d, v, back = 0) => {
          const [x, y] = P(d, v);
          put(await signPost(list), x, y, arm.angleAt(d) + Math.PI + back);
        };
        await Promise.all([
          post(
            [
              ['b1-1', 0.8],
              ['d3-1', 0.6],
            ],
            R + 1.6,
            plan.hw(arm, R + 2) + 1.25,
          ),
          post([['b3-1', 0.6]], arm.zebraAt[1] + 0.35, plan.hw(arm, R + 9) + 0.75),
          post([['b3-1', 0.6]], arm.zebraAt[0] - 0.35, -plan.hw(arm, R + 5) - 0.85, Math.PI),
          ...(plan.lanes > 1
            ? [
                post(
                  [
                    ['b1-1', 0.8],
                    ['d3-1', 0.6],
                  ],
                  R + 1.9,
                  0,
                ),
              ]
            : []),
        ]);
        const a = arm.a + 0.42,
          x = Math.cos(a) * (I - 0.35),
          y = Math.sin(a) * (I - 0.35);
        put(await signPost([['x1', 1.5, true]], { low: 0.55 }), x, y, a + Math.PI - 0.25);
        lamps([
          [...P(R + 11.5, w + 4.9), arm.a - Math.PI / 2],
          [...P(R + 24, -plan.hw(arm, R + 24) - 1.0), arm.a + Math.PI / 2],
          [...P(R + 38, plan.hw(arm, R + 38) + 1.0), arm.a - Math.PI / 2],
        ]);
      }
    }
  }
  /** Houses and gardens round a roundabout that is on no map. Gives the trees. */
  suburb(put) {
    const { plan } = this,
      R = plan.outer,
      q = R + 13,
      r = random(4),
      H = [
        ['#8c2b20', '#3b3735'],
        ['#e9e4d6', '#43403f'],
        ['#d9a441', '#8a3f2c'],
        ['#5b7684', '#3b3735'],
      ];
    [45, 135, 225, 315].forEach((d, i) => {
      const a = (d * Math.PI) / 180,
        x = Math.cos(a) * q * 1.12,
        y = Math.sin(a) * q * 1.12;
      put(house({ colour: H[i][0], roof: H[i][1], seed: i + 1 }), x, y, y > 0 ? 0 : Math.PI);
    });
    const T = [],
      clear = (x, y, m) => plan.road(x, y) > m;
    for (let k = 0; k < 420 && T.length < 34; k++) {
      const a = r() * 6.283,
        d = R + 8.5 + r() * 26,
        x = Math.cos(a) * d,
        y = Math.sin(a) * d;
      if (
        !clear(x, y, 5.6) ||
        [45, 135, 225, 315].some(
          (w) =>
            Math.hypot(
              x - Math.cos((w * Math.PI) / 180) * q * 1.12,
              y - Math.sin((w * Math.PI) / 180) * q * 1.12,
            ) < 7.6,
        ) ||
        T.some((t) => Math.hypot(t[2] - x, t[3] - y) < 4.4)
      )
        continue;
      const e = r();
      T.push([
        e < 0.3 ? 'birch' : e < 0.62 ? 'broad' : e < 0.84 ? 'spruce' : 'bush',
        1 + Math.floor(r() * 2),
        x,
        y,
        0.85 + r() * 0.3,
      ]);
    }
    return T;
  }
  /** What the map has round a roundabout: houses, bus stops, walls and lamps. Gives the trees. */
  async town(put, lamps) {
    const { here: g, plan } = this,
      { map } = plan,
      r = random(9),
      slope = (x, y) => {
        const e = 0.3,
          dx = plan.road(x + e, y) - plan.road(x - e, y),
          dy = plan.road(x, y + e) - plan.road(x, y - e),
          L = Math.hypot(dx, dy) || 1;
        return [dx / L, dy / L];
      },
      // The map gives a road its middle and not always its width, so what would stand on it moves out.
      beside = ([x, y], room) => {
        for (let k = 0; k < 60 && plan.road(x, y) < room; k++) {
          const [dx, dy] = slope(x, y);
          x += dx * 0.15;
          y += dy * 0.15;
        }
        return [x, y];
      };
    map.buildings.forEach((b, i) => g.add(block(b, i)));
    map.shelters.forEach((s) => g.add(shelter(s, plan.road)));
    map.walls.forEach((line) => g.add(wall(line)));
    map.fences.forEach((line) => g.add(railing(line, 1.05)));
    lamps(
      map.lamps.map((p) => {
        const [x, y] = beside(p, 0.7),
          [dx, dy] = slope(x, y);
        return [x, y, Math.atan2(-dy, -dx)];
      }),
    );
    // The sign of a bus stop stands where the front of the bus stops.
    for (const line of map.platforms) {
      const m = [0, 1].map((k) => (line[0][k] + line.at(-1)[k]) / 2),
        arm = plan.arms.reduce((p, q) =>
          Math.abs(q.local(...m)[1]) < Math.abs(p.local(...m)[1]) ? q : p,
        ),
        out = arm.local(...m)[1] < 0,
        [front] = [line[0], line.at(-1)].sort(
          (p, q) => (arm.local(...q)[0] - arm.local(...p)[0]) * (out ? 1 : -1),
        ),
        [x, y] = beside(front, 0.6);
      put(
        await signPost([['e22-1', 0.6]], { low: 2.3 }),
        x,
        y,
        arm.angleAt(arm.local(x, y)[0]) + (out ? Math.PI * 2 : Math.PI),
      );
    }
    return map.trees.map((p) => [
      r() < 0.7 ? 'broad' : 'birch',
      1 + Math.floor(r() * 2),
      ...beside(p, 1.2),
      0.85 + r() * 0.35,
    ]);
  }
  look(eye, at, fov) {
    this.cam.position.set(...eye);
    this.cam.fov = fov;
    this.cam.updateProjectionMatrix();
    this.cam.lookAt(...at);
  }
  draw(t = 0) {
    TIME.value = t;
    this.dome.position.copy(this.cam.position);
    this.falling.eye.value.copy(this.cam.position);
    this.falling.px.value = this.r.domElement.height;
    this.thin();
    this.r.render(this.s, this.cam);
  }
}
export { LIGHT, WEATHER };
