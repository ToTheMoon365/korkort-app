import * as THREE from 'three';
import { shaded, stuff } from './materials.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z),
  S = (o) => shaded(new THREE.MeshStandardMaterial(o)),
  ax = V(0, 0, 0),
  ay = V(0, 0, 0),
  az = V(0, 0, 0),
  M4 = new THREE.Matrix4();
/** Turns a piece that hangs down so that it reaches from one point to another, with its front towards `ahead`. */
function aim(o, from, to, ahead) {
  o.position.copy(from);
  az.subVectors(from, to).normalize();
  ay.crossVectors(az, ahead).normalize();
  ax.crossVectors(ay, az);
  M4.makeBasis(ax, ay, az);
  o.quaternion.setFromRotationMatrix(M4);
}
/** Where the knee or the elbow is, between two ends, bent towards `pole`. */
function bend(a, c, l1, l2, pole, out) {
  const d = V().subVectors(c, a),
    n = Math.min(d.length(), (l1 + l2) * 0.9995),
    k = (l1 * l1 - l2 * l2 + n * n) / (2 * n),
    h = Math.sqrt(Math.max(l1 * l1 - k * k, 0));
  d.normalize();
  const p = pole.clone().addScaledVector(d, -pole.dot(d)).normalize();
  return out.copy(a).addScaledVector(d, k).addScaledVector(p, h);
}
const SKINS = ['#e0ac8a', '#c68b63', '#8a5a3c', '#f0c5a6'];
export function person(model, o = {}) {
  const g = new THREE.Group(),
    m = model.meta,
    mats = {
      jacket: S({ color: o.jacket || '#d9632b', roughness: 0.78 }),
      trousers: S({ color: o.trousers || '#33415a', roughness: 0.85 }),
      skin: S({ color: o.skin || SKINS[0], roughness: 0.55 }),
      hair: S({ color: o.hair || '#4a3223', roughness: 0.7 }),
      eye: S({ color: '#17120f', roughness: 0.2 }),
      shoe: S({ color: o.shoe || '#e9e6df', roughness: 0.6 }),
      sole: S({ color: '#3a3a3a', roughness: 0.9 }),
      helmet: S({ color: o.helmet || '#e9eef2', roughness: 0.3 }),
      hat: S({ color: o.hat || '#c23b3b', roughness: 0.95 }),
      pack: S({ color: o.pack || '#2f8f83', roughness: 0.7 }),
      vest: S({ color: '#d8f03a', emissive: '#90a81c', emissiveIntensity: 0.25, roughness: 0.6 }),
    };
  const make = (piece) => {
    const q = new THREE.Group();
    for (const p of model.parts)
      if (p.piece === piece) {
        const mesh = new THREE.Mesh(p.geometry, mats[p.material]);
        mesh.castShadow = p.material !== 'eye';
        mesh.receiveShadow = true;
        q.add(mesh);
      }
    return q;
  };
  const torso = make('torso'),
    head = make('head');
  g.add(torso);
  torso.add(head);
  head.position.z = m.neck;
  const limbs = [1, -1].map((s) => {
    const q = {
      s,
      thigh: make('thigh'),
      shin: make('shin'),
      foot: make('foot'),
      upper: make('upper'),
      fore: make('fore'),
    };
    for (const k of ['thigh', 'shin', 'foot', 'upper', 'fore']) g.add(q[k]);
    return q;
  });
  const knee = V(),
    elbow = V(),
    hip = V(),
    sh = V();
  /** Sets the body: the lean of the back, and where the feet and the hands are. */
  g.pose = ({
    hips,
    lean = 0,
    look = 0,
    nod = 0,
    turn = 0,
    feet,
    hands,
    feetPitch = [0, 0],
    elbows = V(-0.5, 0, -1),
  }) => {
    torso.position.copy(hips);
    torso.rotation.set(0, lean, turn, 'ZYX');
    head.rotation.set(0, nod - lean * 0.75, look, 'ZYX');
    torso.updateMatrix();
    limbs.forEach((l, i) => {
      hip.set(hips.x, hips.y + l.s * m.hip, hips.z);
      bend(hip, feet[i], m.thigh, m.shin, V(1, l.s * 0.08, 0.2), knee);
      aim(l.thigh, hip, knee, V(1, 0, 0.001));
      aim(l.shin, knee, feet[i], V(1, 0, 0.001));
      l.foot.position.copy(feet[i]);
      l.foot.rotation.set(0, feetPitch[i], 0);
      sh.set(m.shoulder[0], l.s * m.shoulder[1], m.shoulder[2]).applyMatrix4(torso.matrix);
      bend(sh, hands[i], m.upper, m.fore, V(elbows.x, l.s * (elbows.w ?? 0.75), elbows.z), elbow);
      aim(l.upper, sh, elbow, V(1, 0, 0.2));
      aim(l.fore, elbow, hands[i], V(1, 0, 0.4));
    });
  };
  /** One step of a walk, from how far the person has walked. */
  g.walk = (dist, o2 = {}) => {
    const k = m.k,
      stride = (o2.stride || 1.36) * k,
      f = (dist / stride) % 1,
      legs = m.thigh + m.shin,
      up = legs + 0.052 * k,
      feet = [],
      pitch = [],
      hands = [],
      still = o2.still ? 1 : 0;
    for (const [i, s] of [
      [0, 1],
      [1, -1],
    ]) {
      const q = (f + i * 0.5 + 1) % 1,
        half = stride * 0.26 * (1 - still);
      let x,
        z = 0.075 * k,
        p = 0;
      if (q < 0.6) {
        const t = q / 0.6;
        x = half * (1 - 2 * t);
        p = t < 0.15 ? -0.28 * (1 - t / 0.15) : t > 0.68 ? ((t - 0.68) / 0.32) ** 1.4 * 0.75 : 0;
        z += t > 0.68 ? ((t - 0.68) / 0.32) ** 1.5 * 0.075 * k : 0;
      } else {
        const t = (q - 0.6) / 0.4,
          e = t * t * (3 - 2 * t);
        x = -half + 2 * half * e;
        z += (0.075 * (1 - e) + 0.055 * Math.sin(Math.PI * t)) * k;
        p = 0.75 * (1 - e) - 0.28 * e;
      }
      if (still) {
        x = 0.03 * s;
        z = 0.075 * k;
        p = 0;
      }
      feet.push(V(x, s * m.hip * 0.8, z));
      pitch.push(p);
      const w = Math.sin(2 * Math.PI * (f + i * 0.5 + 0.03)) * (1 - still);
      hands.push(
        V(
          (0.26 * w + 0.03) * k,
          s * 0.225 * k,
          up + (m.shoulder[2] - 0.53 * k) + Math.abs(w) * 0.045 * k,
        ),
      );
    }
    const bob = still ? -0.004 : -0.022 - 0.016 * Math.cos(4 * Math.PI * f);
    g.pose({
      hips: V(0, 0, up + bob * k),
      lean: still ? 0 : 0.045,
      feet,
      hands,
      feetPitch: pitch,
      turn: 0.06 * Math.sin(2 * Math.PI * f) * (1 - still),
      look: o2.look || 0,
      nod: o2.nod || 0,
      elbows: Object.assign(V(-0.9, 0, -0.3), { w: 0.3 }),
    });
  };
  return g;
}
let spokes = null;
function spokeTexture() {
  if (spokes) return spokes;
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const x = c.getContext('2d');
  x.translate(256, 256);
  x.lineCap = 'round';
  for (let i = 0; i < 28; i++) {
    const a = (2 * Math.PI * i) / 28,
      b = a + (i % 2 ? 0.55 : -0.55);
    x.strokeStyle = '#eef1f4';
    x.lineWidth = 2.1;
    x.beginPath();
    x.moveTo(Math.cos(b) * 13, Math.sin(b) * 13);
    x.lineTo(Math.cos(a) * 250, Math.sin(a) * 250);
    x.stroke();
  }
  spokes = new THREE.CanvasTexture(c);
  spokes.colorSpace = THREE.SRGBColorSpace;
  spokes.anisotropy = 8;
  return spokes;
}
/** A cyclist, whose legs follow the pedals. */
export function cyclist(bike, rider, o = {}) {
  const g = new THREE.Group(),
    lean = new THREE.Group();
  g.add(lean);
  const m = bike.meta,
    frame = S({
      color: o.frame || '#1f9d86',
      roughness: 0.3,
      metalness: 0.2,
      side: THREE.DoubleSide,
    }),
    own = {
      frame,
      grip: S({ color: '#1b1c1e', roughness: 0.9 }),
      saddle: S({ color: '#3b2a20', roughness: 0.6 }),
      lampwhite: new THREE.MeshStandardMaterial({
        color: '#ffffff',
        emissive: '#fff4d8',
        emissiveIntensity: 0.6,
      }),
      lampred: new THREE.MeshStandardMaterial({
        color: '#c01818',
        emissive: '#ff2015',
        emissiveIntensity: 0.5,
      }),
      tyre: new THREE.MeshStandardMaterial({
        color: '#1a1a1b',
        roughness: 0.9,
        side: THREE.DoubleSide,
      }),
      alloy: new THREE.MeshStandardMaterial({
        color: '#c7ccd1',
        roughness: 0.3,
        metalness: 0.9,
        side: THREE.DoubleSide,
      }),
    };
  const wheels = m.wheels.map(([x]) => {
      const w = new THREE.Group();
      w.position.set(x, 0, m.hubs);
      lean.add(w);
      const d = new THREE.Mesh(
        new THREE.CircleGeometry(0.318, 40),
        new THREE.MeshStandardMaterial({
          map: spokeTexture(),
          transparent: true,
          side: THREE.DoubleSide,
          roughness: 0.4,
          metalness: 0.6,
          depthWrite: false,
        }),
      );
      d.rotation.x = Math.PI / 2;
      w.add(d);
      return w;
    }),
    crank = new THREE.Group();
  crank.position.set(m.crank[0], 0, m.crank[1]);
  lean.add(crank);
  for (const p of bike.parts)
    for (const at of p.wheel ? wheels : p.crank ? [crank] : [lean]) {
      const mesh = new THREE.Mesh(p.geometry, own[p.material] || stuff[p.material]);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      at.add(mesh);
    }
  const pedals = [1, -1].map((s) => {
      const q = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.02), own.grip);
      q.castShadow = true;
      lean.add(q);
      return { q, s };
    }),
    body = person(rider, o);
  lean.add(body);
  const who = rider.meta;
  /** From how far the bicycle has come, and whether the rider pedals or has a foot on the ground. */
  g.ride = (dist, { stand = 0, look = 0 } = {}) => {
    const spin = dist / 0.364;
    wheels.forEach((w) => (w.rotation.y = spin));
    const a = stand > 0.5 ? -0.5 : spin * 0.42;
    crank.rotation.y = a;
    const feet = pedals.map(({ q, s }) => {
      const x = m.crank[0] + Math.cos(a) * m.crank[2] * s,
        z = m.crank[1] - Math.sin(a) * m.crank[2] * s;
      q.position.set(x, s * 0.105, z);
      return V(x - 0.045, s * 0.11, z + 0.085);
    });
    if (stand) {
      feet[1].lerp(V(-0.02, -0.3, 0.075), stand);
    }
    lean.rotation.x = stand * 0.07;
    const bob = Math.sin(a * 2) * 0.004 * (1 - stand);
    body.pose({
      hips: V(-0.265 + stand * 0.03, 0, 1.075 + bob - stand * 0.02),
      lean: 0.36,
      look,
      nod: 0.05,
      feet,
      feetPitch: [0.05, stand ? 0 : 0.05],
      hands: [V(0.225, 0.268, 1.082), V(0.225, -0.268, 1.082)],
      elbows: V(-0.3, 0, -1),
    });
  };
  g.ride(0);
  g.lamps = own;
  return g;
}
