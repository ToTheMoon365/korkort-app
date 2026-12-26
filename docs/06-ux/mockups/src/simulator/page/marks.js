// What is drawn on the road to explain what happened: the way of the one who drives first, the line where
// the other one waits, a ring where they would have met, and the way to a stop.
import * as THREE from 'three';
import { Course } from './course.js';
import { along, poseOf } from './traffic.js';

const flat = (shape, colour, opacity) => {
  const m = new THREE.Mesh(
    shape,
    new THREE.MeshBasicMaterial({
      color: colour,
      transparent: true,
      opacity,
      depthWrite: false,
      toneMapped: false,
      fog: false,
    }),
  );
  m.renderOrder = 2;
  return m;
};

export class Marks {
  constructor(here) {
    this.g = new THREE.Group();
    here.add(this.g);
    this.way = new Course();
    this.way.o.material.color.set('#3f97ff');
    this.way.o.material.opacity = 0.92;
    this.g.add(this.way.o);
    this.once = new THREE.Group();
    this.g.add(this.once);
  }
  clear() {
    this.way.hide();
    this.once.clear();
  }
  /** The rule in the scene: b drives first along the blue way, and a waits at its line. */
  rule(a, b, line) {
    this.clear();
    const from = 70 - line - b.size.front;
    this.way.show(b, from - b.size.front - 0.35, 26);
    const p = along(a, 70 - line + 0.35),
      stop = flat(new THREE.PlaneGeometry(0.42, 2.7), '#ffc13b', 0.96);
    stop.position.set(p.x, p.y, 0.035);
    stop.rotation.z = p.a;
    this.once.add(stop);
    // Where the two would have met.
    const q = poseOf(a),
      r = poseOf(b),
      x = (q.x + Math.cos(q.a) * a.size.front + r.x + Math.cos(r.a) * b.size.front) / 2,
      y = (q.y + Math.sin(q.a) * a.size.front + r.y + Math.sin(r.a) * b.size.front) / 2,
      ring = flat(new THREE.RingGeometry(2.5, 2.86, 48), '#d92d20', 0.95);
    ring.position.set(x, y, 0.05);
    ring.material.depthTest = false;
    ring.renderOrder = 7;
    this.once.add(ring);
    this.ring = ring;
  }
  /** The way to a stop, laid on the road from where the ball came: [metres, colour, wide] one after the other. */
  strips(x, y, list) {
    this.clear();
    let at = y;
    for (const [long, colour, wide = 1.9] of list) {
      if (long < 0.05) continue;
      const m = flat(new THREE.PlaneGeometry(wide, long), colour, 0.62);
      m.position.set(x, at + long / 2, 0.02);
      this.once.add(m);
      at += long;
    }
  }
}
