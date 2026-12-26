// The numbers and the flat shapes that the places are made of. Nothing here draws, so the rules can run without a picture.
export const clamp = (x, a, b) => (x < a ? a : x > b ? b : x),
  mix = (a, b, t) => a + (b - a) * t,
  ss = (a, b, x) => {
    const t = clamp((x - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  };
/** Numbers that look random and are the same each time. */
export function random(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
// Shapes on the ground: a box round them, and how far a point is from their edge, below zero inside.
export const bar = (x0, y0, x1, y1, w) => {
  const L = Math.hypot(x1 - x0, y1 - y0),
    cx = (x0 + x1) / 2,
    cy = (y0 + y1) / 2,
    ux = (x1 - x0) / L,
    uy = (y1 - y0) / L;
  return {
    box: [Math.min(x0, x1) - w, Math.min(y0, y1) - w, Math.max(x0, x1) + w, Math.max(y0, y1) + w],
    d: (x, y) => {
      const a = Math.abs((x - cx) * ux + (y - cy) * uy) - L / 2,
        b = Math.abs(-(x - cx) * uy + (y - cy) * ux) - w / 2;
      return Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0);
    },
  };
};
export const wedge = (p) => {
  const xs = p.map((q) => q[0]),
    ys = p.map((q) => q[1]);
  let area = 0;
  p.forEach((q, i) => {
    const n = p[(i + 1) % p.length];
    area += q[0] * n[1] - n[0] * q[1];
  });
  const o = area > 0 ? p : [...p].reverse();
  return {
    box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)],
    d: (x, y) => {
      let m = -9;
      for (let i = 0; i < o.length; i++) {
        const a = o[i],
          b = o[(i + 1) % o.length],
          l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        m = Math.max(m, ((b[1] - a[1]) * (x - a[0]) - (b[0] - a[0]) * (y - a[1])) / l);
      }
      return m;
    },
  };
};
export const ringDash = (cx, cy, r, w, a0, a1) => {
  const m = (a0 + a1) / 2,
    h = Math.abs(a1 - a0) / 2;
  return {
    box: [cx - r - w, cy - r - w, cx + r + w, cy + r + w],
    d: (x, y) => {
      const q = Math.hypot(x - cx, y - cy);
      let a = Math.atan2(y - cy, x - cx) - m;
      a -= 2 * Math.PI * Math.round(a / (2 * Math.PI));
      const p = (Math.abs(a) - h) * q,
        s = Math.abs(q - r) - w / 2;
      return Math.hypot(Math.max(p, 0), Math.max(s, 0)) + Math.min(Math.max(p, s), 0);
    },
  };
};
