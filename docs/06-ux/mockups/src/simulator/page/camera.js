// The cameras: from above, behind the car, from the driver's seat and in the window of the card on the
// page of the simulator, and the soft moves between them.
import * as THREE from 'three';
import { clamp, mix } from './flat.js';
export const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
export class Camera {
  constructor(world) {
    this.w = world;
    this.view = 'above';
    this.t = 1;
    this.a = 0;
    this.sheet = 0;
    this.close = 0;
    this.from = null;
    this.now = { eye: new THREE.Vector3(), at: new THREE.Vector3(), fov: 45 };
    this.yaw = 0;
    this.turning = 0;
    this.clock = 0;
    // Where the card's window is on the screen, and the picture that it shows.
    this.window = { top: 200, height: 184 };
    this.post = null;
    this.zoom = 1;
    this.up = 0;
    this.pace = 1.5;
    // Whether the view from above goes with the car, when the learner drives.
    this.goes = false;
    this.shift = [0, 0];
    // The part of a street that the view from above has to show: how far to the side, from and to.
    this.stretch = null;
    this.seen = null;
  }
  /** How far the view from above has moved to keep the car in the picture. It starts and stops softly. */
  after(me, R, dt) {
    const [mx, my] = this.w.plan.mid,
      over = (v, room) => {
        const e = Math.abs(v) - room;
        return e > 0 ? (Math.sign(v) * e * e) / (e + 7) : 0;
      },
      to = this.goes ? [over(me.x - mx, R * 0.62), over(me.y - my, R * 1.05)] : [0, 0],
      k = this.t < 1 || !dt ? 1 : Math.min(1, dt * 4);
    this.shift = this.shift.map((v, i) => v + (to[i] - v) * k);
    return [mx + this.shift[0], my + this.shift[1]];
  }
  /**
   * The whole screen shows the world, and a sheet or the card leaves only a part of it to be seen. This
   * is how much taller the screen is than that part, and how far up its middle is from the screen's.
   */
  part(view, H) {
    if (view === 'card') {
      const { top, height } = this.window;
      return [H / height, H / 2 - top - height / 2];
    }
    return [1 / Math.max(1 - this.sheet, 0.3), (this.sheet * H) / 2];
  }
  /** Where each view stands, for the car that is you. */
  shot(view, me, dt) {
    const w = this.w,
      p = w.plan,
      a = me.a,
      c = Math.cos(a),
      s = Math.sin(a),
      q = (x, y, z) => new THREE.Vector3(me.x + x * c - y * s, me.y + x * s + y * c, z),
      W = w.cam.aspect,
      open = 1 - this.sheet;
    if (view === 'card') {
      // As a picture that lives: the camera drifts slowly round the place.
      const { eye, at, fov } = this.post,
        by = Math.sin(this.clock * 0.24) * 0.075,
        dx = eye[0] - at[0],
        dy = eye[1] - at[1];
      return {
        eye: new THREE.Vector3(
          at[0] + dx * Math.cos(by) - dy * Math.sin(by),
          at[1] + dx * Math.sin(by) + dy * Math.cos(by),
          eye[2] + Math.sin(this.clock * 0.17) * 0.5,
        ),
        at: new THREE.Vector3(...at),
        fov,
      };
    }
    if (view === 'above') {
      const tilt = 0.88;
      let mx, my, d;
      if (this.stretch) {
        // What is near takes more of the picture than what is far, so its middle is a third of the way.
        const k = this.seen && this.t === 1 ? Math.min(1, dt * 3) : 1;
        this.seen = this.stretch.map((v, i) => (this.seen ? mix(this.seen[i], v, k) : v));
        const [x, from, to] = this.seen;
        [mx, my, d] = [x, from + (to - from) / 3, Math.max(24, (to - from) * 0.85)];
      } else {
        const R = this.close || p.reach + 6.8,
          half = Math.atan(Math.tan((22 * Math.PI) / 180) * Math.min(1, W / open));
        this.seen = null;
        [mx, my] = this.after(me, R, dt);
        d = (R / Math.tan(half)) * 0.93;
      }
      return {
        eye: new THREE.Vector3(
          mx - 0.17 * d * Math.cos(tilt),
          my - d * Math.cos(tilt),
          d * Math.sin(tilt),
        ),
        at: new THREE.Vector3(mx, my, 0),
        fov: 44,
      };
    }
    if (view === 'behind') {
      const turn = clamp(me.steer * 1.2, -0.5, 0.5),
        v = q(-8.4, -turn * 3.2, 3.7),
        to = q(7.5, turn * 6.5, 0.9);
      return { eye: v, at: to, fov: 50 };
    }
    // The driver's eyes. Who turns the head sees wider, and looks closer to the horizon.
    const turned = Math.min(1, Math.abs(this.yaw) / 0.75),
      yaw = this.yaw + clamp(me.steer * 0.9, -0.42, 0.42) * (1 - turned),
      sway = Math.sin(performance.now() / 900) * 0.0025;
    return {
      eye: q(-0.12 + 0.05 * turned, 0.36 + 0.05 * this.yaw, 1.2 + sway * (me.v > 0.5 ? 1 : 0)),
      at: q(
        -0.12 + 6 * Math.cos(yaw),
        0.36 + 6 * Math.sin(yaw),
        1.2 - 6 * mix(0.135, 0.085, turned),
      ),
      fov: mix(67, 78, turned),
    };
  }
  to(view, pace = 1.5) {
    if (view === this.view) return;
    this.from = {
      eye: this.now.eye.clone(),
      at: this.now.at.clone(),
      fov: this.now.fov,
      zoom: this.zoom,
      up: this.up,
    };
    this.view = view;
    this.pace = pace;
    this.t = 0;
  }
  /** Moves the camera on. The glance is how far the head turns, in the driver's seat. */
  step(dt, me, { glance = 0, cut = false } = {}) {
    this.clock += dt;
    // A head starts and stops softly, so it follows as a spring does.
    for (let left = Math.min(dt, 0.1); left > 0; left -= 1 / 120) {
      const h = Math.min(left, 1 / 120);
      this.turning += ((glance - this.yaw) * 42 - this.turning * 11.5) * h;
      this.yaw += this.turning * h;
    }
    const to = this.shot(this.view, me, dt);
    if (cut) this.t = 1;
    this.t = Math.min(1, this.t + dt / this.pace);
    const k = ease(this.t),
      n = this.now,
      H = this.w.r.domElement.clientHeight,
      B = this.w.r.domElement.clientWidth;
    [this.zoom, this.up] = this.part(this.view, H);
    if (this.t < 1 && this.from) {
      this.zoom = Math.exp(mix(Math.log(this.from.zoom), Math.log(this.zoom), k));
      this.up = mix(this.from.up, this.up, k);
      n.eye.lerpVectors(this.from.eye, to.eye, k);
      n.at.lerpVectors(this.from.at, to.at, k);
      const lift = Math.sin(Math.PI * k) * this.from.eye.distanceTo(to.eye) * 0.06;
      n.eye.z += lift;
      n.fov = mix(this.from.fov, to.fov, k);
    } else {
      const soft = this.view === 'behind' ? Math.min(1, dt * 5) : 1;
      n.eye.lerp(to.eye, soft);
      n.at.lerp(to.at, soft);
      n.fov = to.fov;
    }
    const c = this.w.cam;
    c.position.copy(n.eye);
    c.near = this.view === 'seat' || this.t < 1 ? 0.05 : 0.5;
    c.fov = (2 * Math.atan(Math.tan((n.fov * Math.PI) / 360) * this.zoom) * 180) / Math.PI;
    c.setViewOffset(B, H, 0, this.up, B, H);
    c.updateProjectionMatrix();
    c.lookAt(n.at);
    const dx = n.eye.x - me.x,
      dy = n.eye.y - me.y,
      lx = dx * Math.cos(me.a) + dy * Math.sin(me.a),
      ly = -dx * Math.sin(me.a) + dy * Math.cos(me.a);
    return lx > -2.0 && lx < 1.2 && Math.abs(ly) < 0.86 && n.eye.z > 0.4 && n.eye.z < 1.52;
  }
}
