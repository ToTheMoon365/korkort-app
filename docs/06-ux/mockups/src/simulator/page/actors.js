// Those who take part, drawn where the traffic says that they are.
import * as THREE from 'three';
import { mix } from './flat.js';
import { paint, vehicle, stuff } from './materials.js';
import { cyclist, person } from './people.js';
import { busBoard } from './signs.js';
import { poseOf } from './traffic.js';
let glowTex = null;
const glow = () => {
  if (glowTex) return glowTex;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const x = c.getContext('2d'),
    g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.22, 'rgba(255,255,255,.75)');
  g.addColorStop(0.5, 'rgba(255,255,255,.2)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 64, 64);
  glowTex = new THREE.CanvasTexture(c);
  return glowTex;
};
const spark = (colour, size) => {
  const s = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glow(),
      color: colour,
      blending: THREE.AdditiveBlending,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
      opacity: 0,
    }),
  );
  s.scale.setScalar(size);
  s.renderOrder = 8;
  return s;
};
const LIGHTS = {
  car: { front: [2.12, 0.73, 0.69], back: [-2.24, 0.66, 0.93], side: [0.76, 1.14, 1.07] },
  bus: { front: [5.9, 1.05, 0.74], back: [-6.02, 1.1, 1.1], side: [4.0, 1.33, 1.0] },
  truck: { front: [4.32, 1.02, 0.74], back: [-4.38, 1.02, 0.62], side: [3.9, 1.32, 1.0] },
};
LIGHTS.taxi = LIGHTS.car;
const COATS = {
  you: '#5a97cf',
  yellow: '#f0b61a',
  white: '#dfe2e4',
  red: '#b3281e',
  green: '#4f7a5b',
  dark: '#33383f',
  silver: '#a9b0b6',
  sand: '#c9b48a',
};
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
/** Cars that stand parked. They never move, so each part of the model is drawn once for all of them. */
const parkedCars = (model, users) => {
  const g = new THREE.Group(),
    body = paint('#ffffff'),
    m = new THREE.Matrix4(),
    spots = users.map((u) => {
      const p = poseOf(u);
      return new THREE.Matrix4().makeRotationZ(p.a).setPosition(p.x, p.y, 0);
    });
  for (const part of model.parts) {
    const own = part.wheel
        ? model.meta.wheels
            .filter(([, , deep]) => part.deep === undefined || !!part.deep === !!deep)
            .map(([x, y]) =>
              new THREE.Matrix4()
                .makeRotationZ(y < 0 ? Math.PI : 0)
                .setPosition(x, y, model.meta.radius),
            )
        : [new THREE.Matrix4()],
      painted = part.material === 'paint' || part.material === 'second',
      mesh = new THREE.InstancedMesh(
        part.geometry,
        painted ? body : stuff[part.material] || stuff.gloss,
        spots.length * own.length,
      );
    spots.forEach((spot, i) =>
      own.forEach((q, k) => {
        mesh.setMatrixAt(i * own.length + k, m.multiplyMatrices(spot, q));
        if (painted) mesh.setColorAt(i * own.length + k, new THREE.Color(COATS[users[i].look]));
      }),
    );
    mesh.userData.shared = true;
    mesh.castShadow = part.material === 'caster';
    mesh.receiveShadow = true;
    if (/glass|lens/.test(part.material)) mesh.renderOrder = 5;
    g.add(mesh);
  }
  return g;
};
export class Actors {
  constructor(world, M, users) {
    this.w = world;
    this.g = new THREE.Group();
    world.here.add(this.g);
    const still = users.filter((u) => u.parked);
    if (still.length) this.g.add(parkedCars(M.car, still));
    this.list = users.map((u) => {
      let o;
      const look = u.look || u.id;
      if (u.parked) o = new THREE.Group();
      else if (u.kind === 'walk') {
        const K = {
          adult: ['adult', { jacket: '#3f6f8f', trousers: '#2a2d35', hair: '#6b4326' }],
          man: [
            'man',
            { jacket: '#4b5d3a', trousers: '#3b3f46', skin: '#8a5a3c', hair: '#1c1512' },
          ],
          child: ['child', { jacket: '#d8a52a', hat: '#b8433b' }],
          woman: [
            'adult',
            { jacket: '#a8443a', trousers: '#33363d', hair: '#2a1a12', skin: '#c68b63' },
          ],
        }[look] || ['adult', {}];
        o = person(M[K[0]], K[1]);
      } else if (u.kind === 'ball') {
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
        );
        b.castShadow = true;
        o = new THREE.Group();
        o.add(b);
        o.userData.ball = b;
      } else if (u.kind === 'bike')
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
              : vehicle(M.car, COATS[u.kind === 'taxi' ? 'yellow' : look] || '#8a949c');
        if (u.kind === 'taxi') o.add(roofSign());
        const drive = new THREE.Group();
        if (M.driver) {
          for (const p of M.driver.parts) {
            const m = new THREE.Mesh(p.geometry, stuff[p.material]);
            m.userData.shared = true;
            drive.add(m);
          }
          drive.position.set(
            ...(u.kind === 'bus'
              ? [4.62, 0.6, 1.02]
              : u.kind === 'truck'
                ? [2.98, 0.62, 1.42]
                : [-0.13, 0.36, 0.43]),
          );
          o.add(drive);
        }
        o.userData.driver = drive;
        const L = LIGHTS[u.kind],
          at = (p, s, c, k) => {
            const q = spark(c, k);
            q.position.set(p[0], p[1] * s, p[2]);
            o.add(q);
            return q;
          };
        o.userData.blink = [1, -1].map((s) => [
          at(L.front, s, '#ff9a1f', 0.62),
          at(L.back, s, '#ff9a1f', 0.68),
          at(L.side, s, '#ff9a1f', 0.34),
        ]);
        o.userData.brake = [1, -1].map((s) => at(L.back, s, '#ff1c12', 0.62));
        o.userData.head = [1, -1].map((s) => at(L.front, s, '#fff3d6', 0.9));
      }
      o.traverse((q) => {
        if (q.isMesh) q.userData.shared = true;
      });
      this.g.add(o);
      return { u, o, z: 0 };
    });
    this.by = Object.fromEntries(this.list.map((a) => [a.u.id, a]));
  }
  /** Shows everyone at a moment between two that were written down. The clock is for what blinks. */
  show(A, B, k, clock, night = 0) {
    const beams = [];
    this.list.forEach(({ u, o }, i) => {
      if (u.parked) return;
      const a = A[i],
        b = B[i] || a,
        s = mix(a.s, b.s, k),
        v = mix(a.v, b.v, k);
      o.visible = !a.gone && (a.on || (u.kind !== 'walk' && u.kind !== 'ball'));
      if (!o.visible) return;
      const p = poseOf(u, s);
      o.userData.at = { ...p, v, s, acc: mix(a.acc, b.acc, k), blink: a.blink };
      if (u.kind === 'walk') {
        const land = this.w.plan.road(p.x, p.y),
          z = land > 0.05 ? 0.12 : 0;
        o.userData.z = mix(o.userData.z ?? z, z, 0.25);
        o.position.set(p.x, p.y, o.userData.z);
        o.rotation.z = p.a;
        const still = v < 0.12;
        o.walk(s, {
          still,
          look: a.look || 0,
          nod: u.nod || 0,
          stride: u.look === 'child' ? 1.15 : 1.36,
        });
        return;
      }
      if (u.kind === 'ball') {
        const e = s / 0.13;
        o.position.set(p.x, p.y, 0.13 + Math.abs(Math.sin(s * 1.5)) * 0.16 * Math.exp(-s * 0.16));
        o.rotation.z = p.a;
        o.userData.ball.rotation.y = e;
        return;
      }
      if (u.kind === 'bike') {
        o.position.set(p.x, p.y, 0);
        o.rotation.z = p.a;
        const stand = v < 0.25 ? 1 - v / 0.25 : 0;
        o.ride(s, { stand, look: 0 });
        o.rotation.x = 0;
        return;
      }
      const q = o.userData;
      o.position.set(p.x, p.y, 0);
      o.rotation.set(0, 0, p.a);
      q.wheels.forEach((w) => {
        w.rotation.y =
          (s / 0.34) * w.userData.side * (u.kind === 'bus' || u.kind === 'truck' ? 0.71 : 1);
        w.userData.steer.rotation.z =
          (w.userData.side < 0 ? Math.PI : 0) + (w.userData.front ? p.steer : 0);
      });
      const on = (clock * 1.45) % 1 < 0.52 ? 1 : 0;
      q.blink.forEach((set, j) => {
        const lit = a.blink === (j ? 1 : -1) ? on : 0;
        set.forEach((x) => {
          x.material.opacity = lit * 1;
          x.visible = lit > 0;
        });
      });
      const brake = o.userData.at.acc < -0.55 || v < 0.06 ? 1 : 0;
      q.brake.forEach((x) => {
        x.material.opacity = brake ? 0.95 : 0.34 * night;
        x.visible = brake > 0 || night > 0;
      });
      q.head.forEach((x) => {
        x.material.opacity = 0.8 * night;
        x.visible = night > 0;
      });
      if (night > 0) {
        const L = LIGHTS[u.kind].front;
        beams.push([p.x + Math.cos(p.a) * L[0], p.y + Math.sin(p.a) * L[0], 0.68, 1, p.a]);
      }
    });
    if (night > 0) this.w.shine(beams);
  }
}
