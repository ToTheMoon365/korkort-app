// What stands in a town, from the outlines and lines of a map: houses, bus shelters and walls.
import * as THREE from 'three';
import { Build, brick, lampMetal, metal, paneMaterial, plaster, stone, white } from './town.js';

const middle = (shape) => [0, 1].map((k) => shape.reduce((sum, p) => sum + p[k], 0) / shape.length),
  sides = (shape) =>
    shape.map((p, i) => {
      const q = shape[(i + 1) % shape.length];
      return {
        at: [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2],
        long: Math.hypot(q[0] - p[0], q[1] - p[1]),
        turn: Math.atan2(q[1] - p[1], q[0] - p[0]),
      };
    }),
  WALLS = {
    school: () => brick('#a8583f'),
    apartments: () => plaster('#dcc79d'),
    yes: () => brick('#8f6a55'),
  };
let roof = null;
/** A house from its outline: walls with windows on every floor and a flat roof. The page cannot see the far sides, so they have no windows. */
export function block({ shape, floors, kind }, i = 0) {
  const b = new Build(),
    wall = (WALLS[kind] || WALLS.yes)(),
    pane = paneMaterial(),
    high = 3.1,
    foot = 0.4,
    top = foot + floors * high + 0.45,
    area = shape.reduce((sum, p, k) => {
      const q = shape[(k + 1) % shape.length];
      return sum + p[0] * q[1] - q[0] * p[1];
    }, 0),
    points = area > 0 ? shape : [...shape].reverse();
  roof ||= plaster('#55585a');
  sides(points).forEach(({ at, long, turn }, k) => {
    const x = long / 2,
      out = [Math.sin(turn), -Math.cos(turn)],
      seen = -(out[0] * at[0] + out[1] * at[1]) > -4;
    b.at(at[0], at[1], 0, turn);
    b.quad(stone, [-x, -0.04, -0.1], [x, -0.04, -0.1], [x, -0.04, foot], [-x, -0.04, foot]);
    b.quad(wall, [-x, 0, foot], [x, 0, foot], [x, 0, top], [-x, 0, top]);
    b.box(metal, -x - 0.08, -0.1, top, x + 0.08, 0.25, top + 0.14);
    if (!seen || long < 3) return;
    const many = Math.max(1, Math.floor((long - 0.8) / 2.7)),
      step = long / many;
    for (let n = 0; n < many; n++) {
      const c = -x + (n + 0.5) * step,
        away = Math.hypot(at[0] + Math.cos(turn) * c, at[1] + Math.sin(turn) * c);
      if (away > 150) continue;
      for (let f = 0; f < floors; f++) {
        const z = foot + f * high + 1.75,
          u = ((n * 7 + f * 3 + k + i) % 2) * 0.5;
        b.box(white, c - 0.72, -0.045, z - 0.84, c + 0.72, 0, z + 0.84, away < 55 ? 'n' : 'nudew');
        for (const s of [-0.325, 0.325])
          b.quad(
            pane,
            [c + s - 0.28, -0.05, z - 0.74],
            [c + s + 0.28, -0.05, z - 0.74],
            [c + s + 0.28, -0.05, z + 0.74],
            [c + s - 0.28, -0.05, z + 0.74],
            [u + 0.13 + s * 0.35, 0.03, u + 0.35 + s * 0.35, 0.97],
          );
        if (away < 55) b.box(metal, c - 0.78, -0.11, z - 0.9, c + 0.78, 0, z - 0.85, 'n');
      }
    }
  });
  b.at(0, 0, 0);
  const flat = points.map(([x, y]) => new THREE.Vector2(x, y));
  for (const t of THREE.ShapeUtils.triangulateShape(flat, []))
    b.tri(
      roof,
      ...t.map((q) => [flat[q].x, flat[q].y, top + 0.08]),
      t.map((q) => [flat[q].x, flat[q].y]),
    );
  return b.group();
}
let glass = null;
/** A shelter at a bus stop, open to the road. */
export function shelter(shape, road) {
  const [x, y] = middle(shape),
    S = sides(shape),
    long = S.reduce((p, q) => (q.long > p.long ? q : p)),
    deep = Math.min(...S.map((s) => s.long)),
    L = long.long / 2,
    D = deep / 2,
    ahead = (a) => road(x + Math.sin(a) * 3, y - Math.cos(a) * 3),
    turn = ahead(long.turn) < ahead(long.turn + Math.PI) ? long.turn : long.turn + Math.PI,
    b = new Build().at(x, y, 0.12, turn);
  glass ||= new THREE.MeshStandardMaterial({
    color: '#a9c0c8',
    transparent: true,
    opacity: 0.3,
    roughness: 0.06,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  b.box(lampMetal, -L - 0.15, -D - 0.25, 2.35, L + 0.15, D + 0.1, 2.47);
  for (const [px, py] of [
    [-L, D],
    [L, D],
    [-L, -D],
    [L, -D],
    [0, D],
  ])
    b.box(lampMetal, px - 0.035, py - 0.035, 0, px + 0.035, py + 0.035, 2.36, 'ud');
  b.quad(glass, [-L, D, 0.15], [L, D, 0.15], [L, D, 2.2], [-L, D, 2.2]);
  for (const s of [-L, L])
    b.quad(glass, [s, D, 0.15], [s, -D * 0.4, 0.15], [s, -D * 0.4, 2.2], [s, D, 2.2]);
  b.box(white, -L * 0.7, D - 0.5, 0.42, L * 0.7, D - 0.14, 0.47);
  return b.group();
}
/** A wall of stone along a line. */
export function wall(points, high = 1.0) {
  const b = new Build(),
    grey = brick('#8b877e');
  for (let k = 1; k < points.length; k++) {
    const [ax, ay] = points[k - 1],
      [bx, by] = points[k];
    b.at(ax, ay, 0.1, Math.atan2(by - ay, bx - ax));
    b.box(grey, 0, -0.2, 0, Math.hypot(bx - ax, by - ay), 0.2, high, 'd');
    b.box(stone, 0, -0.26, high, Math.hypot(bx - ax, by - ay), 0.26, high + 0.08, 'd');
  }
  return b.group();
}
/** Whether a point is inside an outline, or closer to it than so many metres. */
export const within = (shape, x, y, room = 0) => {
  let inside = false,
    near = 1e9;
  shape.forEach(([ax, ay], i) => {
    const [bx, by] = shape[(i + 1) % shape.length];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside;
    const ux = bx - ax,
      uy = by - ay,
      t = Math.min(1, Math.max(0, ((x - ax) * ux + (y - ay) * uy) / (ux * ux + uy * uy || 1)));
    near = Math.min(near, Math.hypot(x - ax - ux * t, y - ay - uy * t));
  });
  return inside || near < room;
};
