// An isometric crossroads in the brand's colours, drawn from world units.
// x runs to the lower right, y to the lower left, z up. This view mirrors the world, so sides
// are named as seen on screen. Right-hand traffic:
// a vehicle heading +x keeps to y > 0, -x to y < 0, +y to x < 0 and -y to x > 0.
const C30 = Math.cos(Math.PI / 6), K = 40;
const P = (x, y, z = 0) => [(x - y) * C30 * K, ((x + y) * 0.5 - z) * K];
const f = v => v.toFixed(2);
const poly = pts => 'M' + pts.map(([a, b]) => `${f(a)} ${f(b)}`).join(' L') + ' Z';

const THEMES = {
  // Darker asphalt against pale stone, so that the vehicles stand out.
  stone: { base: '#e9e3d6', baseSide: '#d3c9b6', road: '#495366' },
  sage: { base: '#e1e5d3', baseSide: '#c6ccb5', road: '#444d5e' },
};
const COL = {
  ...THEMES[(typeof THEME !== 'undefined' && THEME) || 'stone'], mark: '#ffffff',
  grass: '#cfe3c2', grassSide: '#b3cda4', trunk: '#7a5a40', trunkShade: '#5c4331',
  leafDark: '#2f6543', leaf: ['#93cd8e', '#5e9f66', '#376f48'],
  pole: '#46505e', lamp: '#1e2a3b', red: '#e5484d', amber: '#f5b301', go: '#30b35d', off: '#3a4657',
};

// A pill along x or y, centred at (cx, cy): cap centres at +-a, radius r, at height z.
function pill(axis, a, r, z, cx = 0, cy = 0, n = 18) {
  const pts = [];
  for (let i = 0; i <= n; i++) { const t = -Math.PI / 2 + Math.PI * i / n; pts.push([a + r * Math.cos(t), r * Math.sin(t)]); }
  for (let i = 0; i <= n; i++) { const t = Math.PI / 2 + Math.PI * i / n; pts.push([-a + r * Math.cos(t), r * Math.sin(t)]); }
  return pts.map(([u, v]) => axis === 'x' ? [cx + u, cy + v, z] : [cx + v, cy + u, z]);
}
// A rounded square tile in world units, centred at (cx, cy), half-size s, corner radius r.
function tile(cx, cy, s, r, z, n = 6) {
  const pts = [], c = [[s - r, s - r, 0], [-(s - r), s - r, 1], [-(s - r), -(s - r), 2], [s - r, -(s - r), 3]];
  for (const [ox, oy, q] of c) for (let i = 0; i <= n; i++) { const t = q * Math.PI / 2 + (Math.PI / 2) * i / n; pts.push([cx + ox + r * Math.cos(t), cy + oy + r * Math.sin(t), z]); }
  return pts;
}
// Side walls of a shape extruded up by h, then its top. Walls first, so that a later top covers them.
function walls(pts, h, side) {
  let s = '';
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    s += `<path d="${poly([P(a[0], a[1], a[2]), P(b[0], b[1], b[2]), P(b[0], b[1], a[2] + h), P(a[0], a[1], a[2] + h)])}" fill="${side}" stroke="${side}" stroke-width=".6" stroke-linejoin="round"/>`;
  }
  return s;
}
const topFace = (pts, h, fill) => `<path d="${poly(pts.map(p => P(p[0], p[1], p[2] + h)))}" fill="${fill}"/>`;
const flat = (pts, fill, extra = '') => `<path d="${poly(pts.map(p => P(...p)))}" fill="${fill}" ${extra}/>`;
const rect = (x0, y0, x1, y1, z) => [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]];

// A pole from the ground up, and what stands on it, facing the viewer.
function pole(x, y, z, h) { const [a, b] = P(x, y, z), [c, d] = P(x, y, z + h); return `<path d="M${f(a)} ${f(b)} L${f(c)} ${f(d)}" stroke="${COL.pole}" stroke-width="3.6" stroke-linecap="round"/>`; }
function light(x, y, z, on) {
  const h = 2.15, [cx, cy] = P(x, y, z + h);
  const lamp = (dy, colour, lit) => `<circle cx="${f(cx)}" cy="${f(cy + dy)}" r="5.2" fill="${lit ? colour : COL.off}"/>` +
    (lit ? `<circle cx="${f(cx)}" cy="${f(cy + dy)}" r="11" fill="${colour}" opacity=".22"/>` : '');
  return pole(x, y, z, h) + `<rect x="${f(cx - 8.5)}" y="${f(cy - 21)}" width="17" height="43" rx="6" fill="${COL.lamp}"/>` +
    lamp(-11, COL.red, on === 'red') + lamp(0.5, COL.amber, on === 'amber') + lamp(12, COL.go, on === 'go');
}
function sign(x, y, z, kind) {
  const h = 1.75, [cx, cy] = P(x, y, z + h);
  let face = '';
  if (kind === '50') face = `<circle cx="${f(cx)}" cy="${f(cy)}" r="19" fill="#fff"/><circle cx="${f(cx)}" cy="${f(cy)}" r="15.2" fill="#ffd100" stroke="#d52b1e" stroke-width="4.6"/>
    <text x="${f(cx)}" y="${f(cy + 5.6)}" text-anchor="middle" font-family="Readex" font-weight="600" font-size="15" letter-spacing="-.6" fill="#111418">50</text>`;
  if (kind === 'yield') face = `<path d="M${f(cx - 18)} ${f(cy - 13)} H${f(cx + 18)} L${f(cx)} ${f(cy + 18)} Z" fill="#ffd100" stroke="#d52b1e" stroke-width="4.5" stroke-linejoin="round"/>`;
  if (kind === 'crossing') face = `<rect x="${f(cx - 16)}" y="${f(cy - 16)}" width="32" height="32" rx="4" fill="#1d5fa8" stroke="#fff" stroke-width="2.5"/>
    <path d="M${f(cx - 11)} ${f(cy + 10)} H${f(cx + 11)} L${f(cx)} ${f(cy - 10)} Z" fill="#fff"/>`;
  return pole(x, y, z, h - 0.35) + face;
}
// A leafy tree, lit from the upper left like the vehicles: a soft shadow on the ground, a tapered
// trunk, and a crown of overlapping leaf masses with a shaded underside.
let treeCount = 0;
function tree(x, y, z, s = 1, seed = 1) {
  const id = 'leaf' + (++treeCount);
  let r = seed * 9301 + 49297;
  const rnd = () => ((r = (r * 9301 + 49297) % 233280) / 233280);
  const [a, b] = P(x, y, z), [c, d] = P(x, y, z + 0.95 * s);
  const R = 25 * s, cx = c, cy = d - R * 0.62;
  // The crown: one large mass and a ring of smaller ones, so the outline is soft and uneven.
  const masses = [[0, 0, 0.66]];
  for (let i = 0; i < 9; i++) {
    const t = (i / 9) * Math.PI * 2 + rnd() * 0.5;
    masses.push([Math.cos(t) * 0.6 * (0.85 + rnd() * 0.25), Math.sin(t) * 0.52 * (0.85 + rnd() * 0.25) - 0.04, 0.34 + rnd() * 0.12]);
  }
  masses.push([-0.12, -0.55, 0.36], [0.22, -0.5, 0.3]);
  const circles = (dx, dy, k = 1) => masses.map(([u, v, q]) => `<circle cx="${f(cx + u * R + dx)}" cy="${f(cy + v * R + dy)}" r="${f(q * R * k)}"/>`).join('');
  // Leaf masses inside the crown: lighter to the upper left, darker to the lower right.
  const clump = (u, v, q, fill, op) => `<g fill="${fill}" opacity="${op}">` +
    [[0, 0, 1], [0.55, 0.15, 0.75], [-0.5, 0.2, 0.7]].map(([p, w, k]) => `<circle cx="${f(cx + (u + p * q) * R)}" cy="${f(cy + (v + w * q) * R)}" r="${f(q * k * R)}"/>`).join('') + '</g>';
  let g = `<defs><radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${f(cx - 0.4 * R)}" cy="${f(cy - 0.5 * R)}" r="${f(1.55 * R)}">` +
    `<stop offset="0" stop-color="${COL.leaf[0]}"/><stop offset=".5" stop-color="${COL.leaf[1]}"/><stop offset="1" stop-color="${COL.leaf[2]}"/></radialGradient></defs>`;
  g += `<ellipse cx="${f(a + 9 * s)}" cy="${f(b - 1)}" rx="${f(R * 0.95)}" ry="${f(R * 0.42)}" fill="#1e2430" opacity=".16" filter="url(#treeShadow)"/>`;
  g += `<path d="M${f(a - 3.2 * s)} ${f(b)} Q${f(a - 1.6 * s)} ${f((b + d) / 2)} ${f(c - 1.7 * s)} ${f(d)} L${f(c + 1.7 * s)} ${f(d)} Q${f(a + 1.6 * s)} ${f((b + d) / 2)} ${f(a + 3.2 * s)} ${f(b)} Z" fill="${COL.trunk}"/>`;
  g += `<path d="M${f(a + 0.4 * s)} ${f(b + 0.6)} L${f(c + 0.2 * s)} ${f(d)} L${f(c + 1.7 * s)} ${f(d)} Q${f(a + 1.6 * s)} ${f((b + d) / 2)} ${f(a + 3.2 * s)} ${f(b)} Z" fill="${COL.trunkShade}"/>`;
  g += `<g fill="${COL.leafDark}">${circles(1.6 * s, 3 * s)}</g>`;
  g += `<g fill="url(#${id})">${circles(0, 0)}</g>`;
  g += clump(0.22, 0.2, 0.22, COL.leafDark, 0.28) + clump(0.38, -0.12, 0.16, COL.leafDark, 0.22) + clump(-0.18, 0.34, 0.18, COL.leafDark, 0.2);
  g += clump(-0.26, -0.28, 0.2, '#c4e6b6', 0.35) + clump(0.05, -0.42, 0.14, '#c4e6b6', 0.28);
  return g;
}

// The scene: a platform in the shape of an X, the roads painted on it, markings, then what stands on it.
function crossroads(opts = {}) {
  const A = 8.4, R = 1.5, road = 0.88, h = 0.28;
  const platA = pill('x', A, R, 0), platB = pill('y', A, R, 0);
  let s = '<g mask="url(#groundFade)"><g filter="url(#platformShadow)">';
  s += walls(platA, h, COL.baseSide) + walls(platB, h, COL.baseSide) + topFace(platA, h, COL.base) + topFace(platB, h, COL.base);
  s += '</g>';
  // Roads.
  s += flat(pill('x', A - 0.15, road, h), COL.road) + flat(pill('y', A - 0.15, road, h), COL.road);
  // Centre lines, outside the crossing and the zebra crossings.
  const dash = (axis, from, to) => { let d = ''; for (let u = from; u < to - 0.3; u += 0.75) { const r = axis === 'x' ? rect(u, -0.045, u + 0.42, 0.045, h) : rect(-0.045, u, 0.045, u + 0.42, h); d += flat(r, COL.mark, 'opacity=".9"'); } return d; };
  s += dash('x', 2.05, A + 0.3) + dash('x', -A - 0.3, -2.05) + dash('y', 2.05, A + 0.3) + dash('y', -A - 0.3, -2.05);
  // Zebra crossings on all four arms.
  const zebra = (axis, at) => { let z = ''; for (let v = -0.78; v < 0.78; v += 0.26) { const r = axis === 'x' ? rect(at, v, at + 0.55, v + 0.14, h) : rect(v, at, v + 0.14, at + 0.55, h); z += flat(r, COL.mark); } return z; };
  s += zebra('x', 1.15) + zebra('x', -1.7) + zebra('y', 1.15) + zebra('y', -1.7);
  // Grass in the left and the right corner, clear of the arms.
  const corner = (cx, cy) => { const t = tile(cx, cy, 0.95, 0.4, 0); return '<g filter="url(#platformShadow)">' + walls(t, 0.22, COL.grassSide) + topFace(t, 0.22, COL.grass) + '</g>'; };
  s += corner(-2.95, 2.95) + corner(2.95, -2.95);
  s += '</g>';
  // What stands on the platform, the grass and the roads, from back to front by x + y.
  const items = [
    [-4.94, drawTruck(-0.44, -4.5, h, '+y')],
    [-3.96, drawBus(-4.4, 0.44, h, '+x')],
    [-2.38, signalHead(-1.19, -1.19, h, '-y', 'red')],
    [-4.7, speedSign(-3.3, -1.3, h, '+x', 50)],
    [0, signalHead(-1.19, 1.19, h, '-x', 'go')],
    [0.01, signalHead(1.19, -1.19, h, '+x', 'go')],
    [-0.4, tree(2.75, -3.15, 0.22, 1.05, 3)],
    [0.45, tree(3.25, -2.8, 0.22, 0.8, 7)],
    [-0.35, tree(-3.15, 2.8, 0.22, 1.05, 11)],
    [0.5, tree(-2.6, 3.1, 0.22, 0.8, 5)],
    [2.34, drawCar(2.78, -0.44, h, '-x', '#8db3de')],
    [2.4, speedSign(3.6, -1.25, h, '+x', 50)],
    [2.89, drawMotorcycle(0.44, 2.45, h, '-y', { scale: 1.15 })],
    [2.38, signalHead(1.19, 1.19, h, '+y', 'red')],
    
    [4.99, drawTaxi(0.44, 4.55, h, '-y')],
  ];
  items.sort((p, q) => p[0] - q[0]);
  s += items.map(i => i[1]).join('');
  return s;
}
const FADE = { from: 5.9, to: 7.7 }; // world distance from the centre of the junction
const sceneDefs = (() => {
  const cy = -0.28 * K, rx = FADE.to * K * Math.sqrt(1.5);
  return `<filter id="carShadow" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="3"/></filter>` +
    `<filter id="contactShadow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="1.2"/></filter>` +
    `<filter id="treeShadow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3.5"/></filter>` +
    `<filter id="lampGlow" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="2.4"/></filter>` +
    `<filter id="platformShadow" x="-10%" y="-10%" width="120%" height="130%"><feDropShadow dx="0" dy="10" stdDeviation="9" flood-color="#1e2430" flood-opacity=".12"/></filter>` +
    `<radialGradient id="fadeGrad" gradientUnits="userSpaceOnUse" cx="0" cy="${cy}" r="${rx.toFixed(1)}" gradientTransform="translate(0 ${cy}) scale(1 ${(1 / Math.sqrt(3)).toFixed(5)}) translate(0 ${-cy})">` +
    `<stop offset="${(FADE.from / FADE.to).toFixed(3)}" stop-color="#fff"/><stop offset="${((FADE.from / FADE.to + 1) / 2).toFixed(3)}" stop-color="#777"/><stop offset="1" stop-color="#000"/></radialGradient>` +
    `<mask id="groundFade" maskUnits="userSpaceOnUse" x="-600" y="-500" width="1200" height="1000"><rect x="-600" y="-500" width="1200" height="1000" fill="url(#fadeGrad)"/></mask>`;
})();
