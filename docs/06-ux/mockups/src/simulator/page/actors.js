// Those who take part, drawn where the traffic says that they are.
import * as THREE from 'three';
import { mix } from './flat.js';
import { paint, stuff, vehicle } from './materials.js';
import { cyclist, person } from './people.js';
import { busBoard } from './signs.js';
import { poseOf } from './traffic.js';

const LIGHTS = {
  car: { front: [2.12, 0.73, 0.69], back: [-2.24, 0.66, 0.93], side: [0.76, 1.14, 1.07] },
  bus: { front: [5.9, 1.05, 0.74], back: [-6.02, 1.1, 1.1], side: [4.0, 1.33, 1.0] },
  truck: { front: [4.32, 1.02, 0.74], back: [-4.38, 1.02, 0.62], side: [3.9, 1.32, 1.0] },
};
LIGHTS.taxi = LIGHTS.car;
const linear = (hex) => new THREE.Color(hex).toArray(),
  AMBER = linear('#ff9a1f'),
  RED = linear('#ff1c12'),
  WHITE = linear('#fff3d6');
/** The colours of the cars. Only yours is blue. */
const COATS = {
  you: '#5a97cf',
  taxi: '#f0b61a',
  white: '#dfe2e4',
  red: '#b3281e',
  green: '#4f7a5b',
  dark: '#33383f',
  silver: '#a9b0b6',
  sand: '#c9b48a',
  brown: '#5e4334',
};
/** The place of the driver in each kind. */
const SEAT = { car: [-0.13, 0.36, 0.43], bus: [4.62, 0.6, 1.02], truck: [2.98, 0.62, 1.42] };
/** Closer than this to the camera a car is drawn with every detail, and farther than FAR not at all. */
const NEAR = 24,
  FAR = 150;

/** The lamps that shine: the indicators, the brake lights and the head lamps of everyone, drawn at once. */
class Glow {
  constructor(most = 160) {
    const g = new THREE.BufferGeometry(),
      room = (name, size) => {
        const a = new THREE.BufferAttribute(new Float32Array(most * size), size);
        g.setAttribute(name, a.setUsage(THREE.DynamicDrawUsage));
        return a;
      };
    this.at = room('position', 3);
    this.wide = room('wide', 1);
    this.tint = room('tint', 4);
    const high = { value: 1 },
      material = new THREE.ShaderMaterial({
        uniforms: { high },
        vertexShader: `attribute float wide; attribute vec4 tint; varying vec4 vTint; uniform float high;
void main() { vTint = tint; vec4 p = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * p; gl_PointSize = wide * high * 0.5 * projectionMatrix[1][1] / max(-p.z, 0.05); }`,
        fragmentShader: `varying vec4 vTint;
float soft(float a, float b, float x) { return clamp((x - a) / (b - a), 0.0, 1.0); }
void main() { float d = length(gl_PointCoord - 0.5) * 2.0, a = d < 0.22 ? mix(1.0, 0.75, d / 0.22) : d < 0.5 ? mix(0.75, 0.2, soft(0.22, 0.5, d)) : mix(0.2, 0.0, soft(0.5, 1.0, d)); gl_FragColor = vec4(vTint.rgb, a * vTint.a);
#include <colorspace_fragment>
}`,
        blending: THREE.AdditiveBlending,
        transparent: true,
        depthWrite: false,
      });
    this.o = new THREE.Points(g, material);
    this.o.frustumCulled = false;
    this.o.renderOrder = 8;
    // The mirror draws a smaller picture than the screen, and the dots follow its height.
    this.o.onBeforeRender = (r) => {
      high.value = r.getRenderTarget()?.height ?? r.domElement.height;
      material.uniformsNeedUpdate = true;
    };
    this.most = most;
    this.n = 0;
  }
  put(x, y, z, wide, colour, strength) {
    if (this.n >= this.most) return;
    this.at.setXYZ(this.n, x, y, z);
    this.wide.setX(this.n, wide);
    this.tint.setXYZW(this.n, ...colour, strength);
    this.n++;
  }
  /** Shows those that were put there since the last time. */
  done() {
    this.o.geometry.setDrawRange(0, this.n);
    this.o.visible = this.n > 0;
    for (const a of [this.at, this.wide, this.tint]) a.needsUpdate = true;
    this.n = 0;
  }
}

const TURN = new THREE.Matrix4().makeRotationZ(Math.PI),
  A = new THREE.Matrix4(),
  B = new THREE.Matrix4(),
  C = new THREE.Matrix4();
/** Ordinary cars, drawn together: each part of the model once for all of them. */
class Cars {
  constructor(model, most, driver) {
    const room = (n, size) =>
      new THREE.InstancedBufferAttribute(new Float32Array(n * size), size).setUsage(
        THREE.DynamicDrawUsage,
      );
    this.wheels = model.meta.wheels;
    this.radius = model.meta.radius;
    this.most = most;
    this.at = room(most, 16);
    this.wheelAt = room(most * 4, 16);
    this.seatAt = room(most, 16);
    this.tint = room(most, 3);
    this.g = new THREE.Group();
    this.sets = [];
    const body = paint('#ffffff');
    const add = (geometry, material, where, each, painted, name) => {
      const mesh = new THREE.InstancedMesh(geometry, material, 1);
      mesh.instanceMatrix = where;
      if (painted) mesh.instanceColor = this.tint;
      mesh.frustumCulled = false;
      mesh.userData.shared = true;
      mesh.castShadow = name === 'caster';
      mesh.receiveShadow = true;
      if (/glass|lens/.test(name)) mesh.renderOrder = 5;
      this.sets.push([mesh, each]);
      this.g.add(mesh);
    };
    for (const p of model.parts) {
      const painted = p.material === 'paint' || p.material === 'second';
      add(
        p.geometry,
        painted ? body : stuff[p.material] || stuff.gloss,
        p.wheel ? this.wheelAt : this.at,
        p.wheel ? 4 : 1,
        painted,
        p.material,
      );
    }
    for (const p of driver?.parts || [])
      add(p.geometry, stuff[p.material], this.seatAt, 1, false, '');
    this.n = 0;
  }
  /** Puts a car at a pose: how far it has come turns its wheels. */
  put({ x, y, a, steer }, s, colour) {
    if (this.n >= this.most) return;
    A.makeRotationZ(a)
      .setPosition(x, y, 0)
      .toArray(this.at.array, this.n * 16);
    B.makeTranslation(...SEAT.car)
      .premultiply(A)
      .toArray(this.seatAt.array, this.n * 16);
    colour.toArray(this.tint.array, this.n * 3);
    this.wheels.forEach(([wx, wy], k) => {
      B.makeRotationZ(wx > 0 ? steer : 0).setPosition(wx, wy, this.radius);
      if (wy < 0) B.multiply(TURN);
      B.multiply(C.makeRotationY((s / this.radius) * (wy < 0 ? -1 : 1)))
        .premultiply(A)
        .toArray(this.wheelAt.array, (this.n * 4 + k) * 16);
    });
    this.n++;
  }
  done() {
    for (const [mesh, each] of this.sets) mesh.count = this.n * each;
    this.g.visible = this.n > 0;
    for (const a of [this.at, this.wheelAt, this.seatAt, this.tint]) a.needsUpdate = true;
    this.n = 0;
  }
}

const roofSign = () => {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 80;
  const x = c.getContext('2d');
  x.fillStyle = '#f7f5ec';
  x.fillRect(0, 0, 256, 80);
  x.fillStyle = '#16181b';
  x.font = '700 58px Arial, sans-serif';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillText('TAXI', 128, 43);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const face = new THREE.MeshStandardMaterial({
      map: t,
      emissive: '#ffffff',
      emissiveMap: t,
      emissiveIntensity: 0.25,
      roughness: 0.4,
    }),
    plain = new THREE.MeshStandardMaterial({ color: '#f0eee4', roughness: 0.4 }),
    g = new THREE.Group(),
    b = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.52, 0.15), plain);
  b.castShadow = true;
  g.add(b);
  for (const s of [1, -1]) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.14), face);
    p.quaternion.setFromRotationMatrix(
      new THREE.Matrix4().makeBasis(
        new THREE.Vector3(0, s, 0),
        new THREE.Vector3(0, 0, 1),
        new THREE.Vector3(s, 0, 0),
      ),
    );
    p.position.x = s * 0.0665;
    g.add(p);
  }
  g.position.set(-0.15, 0, 1.555);
  return g;
};
const beachBall = () => {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 32;
  const x = c.getContext('2d');
  for (let i = 0; i < 6; i++) {
    x.fillStyle = i % 2 ? '#f5f3ee' : '#d2362b';
    x.fillRect((i * 64) / 6, 0, 11, 32);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const b = new THREE.Mesh(
      new THREE.SphereGeometry(0.13, 20, 14),
      new THREE.MeshStandardMaterial({ map: t, roughness: 0.45 }),
    ),
    o = new THREE.Group();
  b.castShadow = true;
  o.add(b);
  o.userData.ball = b;
  return o;
};
const PEOPLE = {
  adult: ['adult', { jacket: '#3f6f8f', trousers: '#2a2d35', hair: '#6b4326' }],
  man: ['man', { jacket: '#4b5d3a', trousers: '#3b3f46', skin: '#8a5a3c', hair: '#1c1512' }],
  child: ['child', { jacket: '#d8a52a', hat: '#b8433b' }],
  woman: ['adult', { jacket: '#a8443a', trousers: '#33363d', hair: '#2a1a12', skin: '#c68b63' }],
};
/** Between two places, with the short way round between the two directions. */
const half = (a, b, k) => ({
  x: mix(a.x, b.x, k),
  y: mix(a.y, b.y, k),
  a: a.a + Math.atan2(Math.sin(b.a - a.a), Math.cos(b.a - a.a)) * k,
  steer: mix(a.steer, b.steer, k),
});
/** Whether a car is one of those that are drawn together. */
const plain = (u) => u.id !== 'you' && (u.kind === 'car' || u.kind === 'taxi');

export class Actors {
  constructor(world, M, most = 28) {
    this.w = world;
    this.M = M;
    this.g = new THREE.Group();
    world.here.add(this.g);
    this.near = new Cars(M.car, most, M.driver);
    this.far = new Cars(M['car-far'], most);
    this.glow = new Glow();
    this.g.add(this.near.g, this.far.g, this.glow.o);
    this.kept = {};
    this.list = [];
  }
  /** Says who takes part from now on. Those who were drawn before are kept for the next time. */
  cast(users) {
    for (const { o } of this.list) o.removeFromParent();
    const met = {};
    this.list = users.map((u) => {
      const key = `${u.id === 'you' ? 'you' : u.kind} ${plain(u) ? '' : u.look || ''}`,
        n = (met[key] = (met[key] || 0) + 1),
        o = (this.kept[key + n] ||= this.make(u));
      this.g.add(o);
      return {
        u,
        o,
        coat: plain(u) && new THREE.Color(COATS[u.kind === 'taxi' ? 'taxi' : u.look || u.id]),
      };
    });
    this.by = Object.fromEntries(this.list.map((a) => [a.u.id, a]));
  }
  make(u) {
    const M = this.M,
      look = u.look || u.id;
    let o;
    if (plain(u)) {
      o = new THREE.Group();
      if (u.kind === 'taxi') o.add(roofSign());
    } else if (u.kind === 'walk') {
      const [model, clothes] = PEOPLE[look] || PEOPLE.adult;
      o = person(M[model], clothes);
    } else if (u.kind === 'ball') o = beachBall();
    else if (u.kind === 'bike')
      o = cyclist(M.bike, M.rider, { jacket: '#e2682c', trousers: '#33415a' });
    else {
      o =
        u.kind === 'bus'
          ? vehicle(M.bus, '#f1efe8', {
              second: '#2f7f79',
              board: busBoard(u.sign || '4  Centrum'),
            })
          : u.kind === 'truck'
            ? vehicle(M.truck, '#c4502f', { second: '#c4502f' })
            : vehicle(M.car, COATS.you);
      const driver = new THREE.Group();
      for (const p of M.driver.parts) driver.add(new THREE.Mesh(p.geometry, stuff[p.material]));
      driver.position.set(...SEAT[u.kind]);
      o.add(driver);
      o.userData.driver = driver;
    }
    o.traverse((q) => {
      if (q.isMesh) q.userData.shared = true;
    });
    return o;
  }
  /** Shows everyone at a moment between two that were written down. The clock is for what blinks. */
  show(from, to, k, clock, night = 0) {
    const beams = [],
      on = (clock * 1.45) % 1 < 0.52,
      eye = this.w.cam.position;
    this.list.forEach(({ u, o, coat }, i) => {
      const a = from[i],
        b = to[i] || a,
        s = mix(a.s, b.s, k),
        v = mix(a.v, b.v, k);
      o.visible = !a.gone && (a.on || (u.kind !== 'walk' && u.kind !== 'ball'));
      if (!o.visible) return;
      // The learner in a lesson chooses the way, so where the car was is written down.
      const p = a.p ? half(a.p, b.p || a.p, k) : poseOf(u, s);
      o.userData.at = { ...p, v, s, acc: mix(a.acc, b.acc, k), blink: a.blink };
      if (u.kind === 'walk') {
        const land = this.w.plan.road(p.x, p.y),
          z = land > 0.05 ? 0.12 : 0;
        o.userData.z = mix(o.userData.z ?? z, z, 0.25);
        o.position.set(p.x, p.y, o.userData.z);
        o.rotation.z = p.a;
        o.walk(s, {
          still: v < 0.12,
          look: a.look || 0,
          nod: u.nod || 0,
          stride: u.look === 'child' ? 1.15 : 1.36,
        });
        return;
      }
      if (u.kind === 'ball') {
        o.position.set(p.x, p.y, 0.13 + Math.abs(Math.sin(s * 1.5)) * 0.16 * Math.exp(-s * 0.16));
        o.rotation.z = p.a;
        o.userData.ball.rotation.y = s / 0.13;
        return;
      }
      o.position.set(p.x, p.y, 0);
      o.rotation.set(0, 0, p.a);
      if (u.kind === 'bike') {
        o.ride(s, { stand: v < 0.25 ? 1 - v / 0.25 : 0, look: 0 });
        return;
      }
      if (coat) {
        const away = Math.hypot(p.x - eye.x, p.y - eye.y, eye.z);
        o.visible = Math.hypot(p.x, p.y) < FAR;
        if (!o.visible) return;
        (away < NEAR ? this.near : this.far).put(p, s, coat);
      } else {
        const slow = u.kind === 'car' ? 1 : 0.71;
        for (const w of o.userData.wheels) {
          w.rotation.y = (s / 0.34) * w.userData.side * slow;
          w.userData.steer.rotation.z =
            (w.userData.side < 0 ? Math.PI : 0) + (w.userData.front ? p.steer : 0);
        }
      }
      if (u.parked) return;
      const L = LIGHTS[u.kind],
        c = Math.cos(p.a),
        n = Math.sin(p.a),
        lamp = ([x, y, z], side, wide, colour, strength) =>
          this.glow.put(
            p.x + x * c - y * side * n,
            p.y + x * n + y * side * c,
            z,
            wide,
            colour,
            strength,
          ),
        brakes = o.userData.at.acc < -0.55 || v < 0.06;
      // A blinker of 1 is the one on the right side.
      if (a.blink && on) {
        lamp(L.front, -a.blink, 0.62, AMBER, 1);
        lamp(L.back, -a.blink, 0.68, AMBER, 1);
        lamp(L.side, -a.blink, 0.34, AMBER, 1);
      }
      for (const side of [1, -1]) {
        if (brakes || night) lamp(L.back, side, 0.62, RED, brakes ? 0.95 : 0.34 * night);
        const flash = o.userData.flash > clock ? 1 : 0;
        if (night || flash)
          lamp(L.front, side, 0.9 + 0.5 * flash, WHITE, Math.max(flash, 0.8 * night));
      }
      if (night) beams.push([p.x + c * L.front[0], p.y + n * L.front[0], 0.68, 1, p.a, u.id]);
    });
    this.near.done();
    this.far.done();
    this.glow.done();
    if (night) {
      // The head lamps that matter most are yours, and those of the cars nearest to you.
      const me = this.by.you?.o.position || eye,
        far = ([x, y, , , , id]) => (id === 'you' ? -1 : Math.hypot(x - me.x, y - me.y));
      this.w.shine(beams.sort((p, q) => far(p) - far(q)));
    }
  }
}
