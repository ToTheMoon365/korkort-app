// The way that the car takes now, laid on the road in front of it as on the map of a car. It bends when
// the learner blinks, so that one sees at once what the arrow did.
import * as THREE from 'three';
import { along } from './traffic.js';

const PARTS = 48,
  HALF = 0.72;

export class Course {
  constructor() {
    const shape = new THREE.BufferGeometry(),
      colours = [],
      index = [];
    this.at = new THREE.BufferAttribute(new Float32Array((PARTS + 1) * 6), 3);
    this.at.setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i <= PARTS; i++) {
      const k = i / PARTS,
        seen = Math.min(1, k * 9) * (1 - k) ** 0.9;
      for (let side = 0; side < 2; side++) colours.push(1, 1, 1, seen);
      if (i < PARTS) index.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2);
    }
    shape.setAttribute('position', this.at);
    shape.setAttribute('color', new THREE.Float32BufferAttribute(colours, 4));
    shape.setIndex(index);
    this.o = new THREE.Mesh(
      shape,
      new THREE.MeshBasicMaterial({
        color: '#7fd0ff',
        vertexColors: true,
        transparent: true,
        opacity: 0.78,
        side: THREE.DoubleSide,
        depthWrite: false,
        toneMapped: false,
        fog: false,
      }),
    );
    this.o.frustumCulled = false;
    this.o.renderOrder = 2;
    this.o.userData.shared = true;
    this.o.visible = false;
  }
  /** Lays the way in front of someone who has come s metres, for so many metres. */
  show(user, s, long) {
    this.o.visible = true;
    const from = s + user.size.front + 0.35;
    for (let i = 0; i <= PARTS; i++) {
      const p = along(user, from + (long * i) / PARTS),
        x = -Math.sin(p.a) * HALF,
        y = Math.cos(p.a) * HALF;
      this.at.setXYZ(2 * i, p.x + x, p.y + y, 0.03);
      this.at.setXYZ(2 * i + 1, p.x - x, p.y - y, 0.03);
    }
    this.at.needsUpdate = true;
  }
  hide() {
    this.o.visible = false;
  }
}
