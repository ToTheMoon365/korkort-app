// Vehicles for the isometric scene, drawn as smooth solids. Each part is a side profile (u, z)
// extruded across the vehicle, with rounded side edges, soft shading and one light.
// A vehicle's own frame: u forward, v across, z up. One lane is 0.88 wide. The projection P
// mirrors the world, so +v is the vehicle's right as seen on screen and -v its left.

const V3 = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
  mul: (a, s) => [a[0] * s, a[1] * s, a[2] * s],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  unit: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
};
const VIEW = V3.unit([1, 1, 1]);
const LIGHT = V3.unit([-0.35, 0.55, 1]);
const HALF = V3.unit(V3.add(LIGHT, VIEW));
const PX = K * Math.sqrt(1.5); // screen units per world unit, across the line of sight

const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const css = c => '#' + c.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const ramp = (x, a, b) => Math.max(0, Math.min(1, (x - a) / (b - a)));
const WHITE = [255, 255, 255], INK = [16, 22, 32];

// A surface: its colour turned away from the light, in full light, and its gloss.
function paint(base, o = {}) {
  const c = hex(base);
  return { dark: mix(c, INK, o.shade ?? 0.34), light: mix(c, WHITE, o.lift ?? 0.14), spec: o.spec ?? 0.4, shine: o.shine ?? 26 };
}
function lit(m, n) {
  const c = mix(m.dark, m.light, Math.pow(Math.max(0, V3.dot(n, LIGHT)), 0.85));
  return m.spec ? mix(c, WHITE, m.spec * Math.pow(Math.max(0, V3.dot(n, HALF)), m.shine)) : c;
}
const GLASS = { dark: hex('#2b3d52'), light: hex('#a7c0d8'), spec: 0.6, shine: 30 };
const TYRE = paint('#272d36', { shade: 0.3, lift: 0.07, spec: 0.05, shine: 8 });
const TRIM = paint('#39424f', { shade: 0.3, lift: 0.12, spec: 0.2, shine: 16 });
const CHROME = paint('#c9d1dc', { shade: 0.3, lift: 0.25, spec: 0.5, shine: 20 });
const LAMP = '#fff3cf', TAIL = '#e0393e';

const scr = w => P(w[0], w[1], w[2]);
const fx = v => v.toFixed(2);
const dPath = ws => 'M' + ws.map(w => { const p = scr(w); return fx(p[0]) + ' ' + fx(p[1]); }).join(' L') + ' Z';
const depthOf = ws => ws.reduce((s, w) => s + w[0] + w[1] + w[2], 0) / ws.length;
let UID = 0;
const uid = p => p + (++UID);

// Where a vehicle stands and which way it heads, as a map from its own frame to the world.
function placer(x0, y0, z0, heading) {
  const r = { '+x': [1, 0, 0, 1], '-x': [-1, 0, 0, -1], '+y': [0, -1, 1, 0], '-y': [0, 1, -1, 0] }[heading];
  const place = (u, v, z) => [x0 + r[0] * u + r[1] * v, y0 + r[2] * u + r[3] * v, z0 + z];
  place.dir = (du, dv, dz) => V3.unit([r[0] * du + r[1] * dv, r[2] * du + r[3] * dv, dz]);
  place.sees = (du, dv, dz) => V3.dot(place.dir(du, dv, dz), VIEW) > 1e-4;
  return place;
}
function scaled(place, k) {
  const p = (u, v, z) => place(u * k, v * k, z * k);
  p.dir = place.dir; p.sees = place.sees; p.k = k;
  return p;
}

// A closed profile in (u, z), counter-clockwise, with each corner rounded by radius r.
// tags name the surface of each edge; edge i runs from point i to point i + 1.
function shape(points, o = {}) {
  const n = points.length, tags0 = o.tags || points.map(() => 'body'), seg = o.seg ?? 5;
  let area = 0;
  for (let i = 0; i < n; i++) { const a = points[i], b = points[(i + 1) % n]; area += a[0] * b[1] - b[0] * a[1]; }
  if (area <= 0) throw new Error('A profile must run counter-clockwise.');
  const pts = [], tags = [];
  for (let i = 0; i < n; i++) {
    const a = points[(i + n - 1) % n], b = points[i], c = points[(i + 1) % n];
    const ri = Array.isArray(o.r) ? o.r[i] : (o.r ?? 0.04);
    const la = Math.hypot(a[0] - b[0], a[1] - b[1]), lc = Math.hypot(c[0] - b[0], c[1] - b[1]);
    const d1 = [(a[0] - b[0]) / la, (a[1] - b[1]) / la], d2 = [(c[0] - b[0]) / lc, (c[1] - b[1]) / lc];
    const phi = Math.acos(Math.max(-1, Math.min(1, d1[0] * d2[0] + d1[1] * d2[1])));
    const t = Math.min(ri / Math.tan(phi / 2), la * 0.5, lc * 0.5);
    const tin = tags0[(i + n - 1) % n], tout = tags0[i];
    if (!(ri > 0) || !(t > 1e-4) || phi > Math.PI - 0.02) { pts.push(b); tags.push(tout); continue; }
    const corner = tin === 'glass' ? tout : tout === 'glass' ? tin : tout;
    const p1 = [b[0] + d1[0] * t, b[1] + d1[1] * t], p2 = [b[0] + d2[0] * t, b[1] + d2[1] * t];
    for (let k = 0; k <= seg; k++) {
      const s = k / seg, w0 = (1 - s) * (1 - s), w1 = 2 * (1 - s) * s, w2 = s * s;
      pts.push([w0 * p1[0] + w1 * b[0] + w2 * p2[0], w0 * p1[1] + w1 * b[1] + w2 * p2[1]]);
      tags.push(k < seg ? corner : tout);
    }
  }
  const P2 = [], T2 = [];
  for (let i = 0; i < pts.length; i++) {
    const q = pts[(i + 1) % pts.length];
    if (Math.hypot(pts[i][0] - q[0], pts[i][1] - q[1]) < 1e-6) continue;
    P2.push(pts[i]); T2.push(tags[i]);
  }
  return { pts: P2, tags: T2 };
}
const ring = (cu, cz, r, n = 28) => Array.from({ length: n }, (_, i) => { const t = 2 * Math.PI * i / n; return [cu + r * Math.cos(t), cz + r * Math.sin(t)]; });

// A quad shaded smoothly from colour ca along edge a to colour cb along edge b.
function shadedQuad(quad, wa, wb, wv, ca, cb) {
  const d = dPath(quad), pa = scr(wa), pb = scr(wb), pv = scr(wv);
  let e = [pv[0] - pa[0], pv[1] - pa[1]]; const el = Math.hypot(e[0], e[1]) || 1; e = [e[0] / el, e[1] / el];
  const dd = [pb[0] - pa[0], pb[1] - pa[1]], t = dd[0] * e[0] + dd[1] * e[1], g = [dd[0] - t * e[0], dd[1] - t * e[1]];
  const close = Math.abs(ca[0] - cb[0]) + Math.abs(ca[1] - cb[1]) + Math.abs(ca[2] - cb[2]) < 4;
  if (close || Math.hypot(g[0], g[1]) < 0.15) { const c = css(mix(ca, cb, 0.5)); return `<path d="${d}" fill="${c}" stroke="${c}" stroke-width=".5" stroke-linejoin="round"/>`; }
  const id = uid('g');
  return `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${fx(pa[0])}" y1="${fx(pa[1])}" x2="${fx(pa[0] + g[0])}" y2="${fx(pa[1] + g[1])}"><stop offset="0" stop-color="${css(ca)}"/><stop offset="1" stop-color="${css(cb)}"/></linearGradient><path d="${d}" fill="url(#${id})" stroke="url(#${id})" stroke-width=".5" stroke-linejoin="round"/>`;
}

// A solid: the profile extruded across v in [vc - hw, vc + hw], with its side edges rounded by r.
// Faces that look away are dropped and the rest are painted from back to front.
function solid(place, pr, o) {
  const { pts, tags } = pr, n = pts.length, hw = o.hw, vc = o.vc || 0, segs = o.segs || 3;
  const rOf = typeof o.r === 'function' ? o.r : () => (o.r ?? 0.04);
  const mats = o.mats, sideMat = o.sideMat || mats.body;
  const W = (u, v, z) => place(u, vc + v, z);
  const N = (nu, nz) => place.dir(nu, 0, nz);
  const en = [], vn = [], rr = [], core = [];
  for (let i = 0; i < n; i++) {
    const a = pts[i], b = pts[(i + 1) % n], du = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(du, dz);
    en.push(l > 1e-9 ? [dz / l, -du / l] : [0, 0]);
  }
  for (let i = 0; i < n; i++) {
    const p = en[(i + n - 1) % n], q = en[i], s = [p[0] + q[0], p[1] + q[1]], l = Math.hypot(s[0], s[1]) || 1;
    vn.push([s[0] / l, s[1] / l]);
  }
  for (let i = 0; i < n; i++) {
    rr.push(Math.max(0, Math.min(rOf(pts[i]), hw * 0.95)));
    core.push([pts[i][0] - rr[i] * vn[i][0], pts[i][1] - rr[i] * vn[i][1]]);
  }
  const smooth = en.map((q, i) => { const p = en[(i + n - 1) % n]; return p[0] * q[0] + p[1] * q[1] > 0.77; });
  const faces = [];
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, a = pts[i], b = pts[j];
    if (V3.dot(N(en[i][0], en[i][1]), VIEW) <= 1e-4) continue;
    const m = mats[tags[i]] || mats.body, wa = hw - rr[i], wb = hw - rr[j];
    const na = smooth[i] ? vn[i] : en[i], nb = smooth[j] ? vn[j] : en[i];
    const q = [W(a[0], -wa, a[1]), W(b[0], -wb, b[1]), W(b[0], wb, b[1]), W(a[0], wa, a[1])];
    faces.push({ k: 'sweep', d: depthOf(q), svg: shadedQuad(q, W(a[0], 0, a[1]), W(b[0], 0, b[1]), W(a[0], 1, a[1]), lit(m, N(na[0], na[1])), lit(m, N(nb[0], nb[1]))) });
  }
  let side = null;
  for (const s of [-1, 1]) {
    const sN = place.dir(0, s, 0);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      if (rr[i] < 1e-4 && rr[j] < 1e-4) continue;
      const eN = N(en[i][0], en[i][1]), top = tags[i] === 'glass' ? sideMat : (mats[tags[i]] || mats.body);
      for (let k = 0; k < segs; k++) {
        const t0 = Math.PI / 2 * k / segs, t1 = Math.PI / 2 * (k + 1) / segs, tm = (t0 + t1) / 2;
        const F = (x, t) => W(core[x][0] + rr[x] * Math.cos(t) * vn[x][0], s * (hw - rr[x] + rr[x] * Math.sin(t)), core[x][1] + rr[x] * Math.cos(t) * vn[x][1]);
        const q = [F(i, t0), F(j, t0), F(j, t1), F(i, t1)];
        const nm = V3.unit(V3.add(V3.mul(eN, Math.cos(tm)), V3.mul(sN, Math.sin(tm))));
        if (V3.dot(nm, VIEW) <= 1e-4) continue;
        const c = css(lit(tm < Math.PI / 4 ? top : sideMat, nm));
        faces.push({ k: 'fillet', s, d: depthOf(q), svg: `<path d="${dPath(q)}" fill="${c}" stroke="${c}" stroke-width=".5" stroke-linejoin="round"/>` });
      }
    }
    if (V3.dot(sN, VIEW) > 1e-4) {
      const poly = core.map(c => W(c[0], s * hw, c[1])), base = lit(sideMat, sN), id = uid('s');
      const ys = poly.map(w => scr(w)[1]), y0 = Math.min(...ys), y1 = Math.max(...ys);
      faces.push({ k: 'side', s, d: depthOf(poly), svg: `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" y1="${fx(y0)}" x2="0" y2="${fx(y1)}"><stop offset="0" stop-color="${css(mix(base, WHITE, o.sideLift ?? 0.08))}"/><stop offset="1" stop-color="${css(mix(base, INK, o.sideDrop ?? 0.14))}"/></linearGradient><path d="${dPath(poly)}" fill="url(#${id})" stroke="url(#${id})" stroke-width=".5" stroke-linejoin="round"/>` });
      side = { s, poly, grad: `url(#${id})`, base };
    }
  }
  faces.sort((p, q) => p.d - q.d);
  const part = { faces, s: side ? side.s : 0, hw, vc, place, pts, side };
  part.svg = faces.map(f => f.svg).join('');
  if (side) { part.clip = uid('c'); part.svg += `<clipPath id="${part.clip}"><path d="${dPath(side.poly)}"/></clipPath>`; }
  part.at = (u, z, lift = 0.004) => W(u, part.s * (hw + lift), z);
  part.on = inner => (side && inner ? `<g clip-path="url(#${part.clip})">${inner}</g>` : '');
  part.tone = colour => css(lit(typeof colour === 'string' ? paint(colour) : colour, place.dir(0, part.s || 1, 0)));
  return part;
}

// Flat shapes on the visible side of a part.
const sidePoly = (part, pts, fill, extra = '') => `<path d="${dPath(pts.map(p => part.at(p[0], p[1])))}" fill="${fill}" ${extra}/>`;
const sideLine = (part, pts, colour, width) => `<path d="M${pts.map(p => scr(part.at(p[0], p[1])).map(fx).join(' ')).join(' L')}" fill="none" stroke="${colour}" stroke-width="${fx(width * PX * (part.place.k || 1))}" stroke-linecap="round"/>`;
// Glass on the visible side: a sky gradient and one soft reflection.
function glassOn(part, polys, o = {}) {
  if (!part.s) return '';
  const g = lit(GLASS, part.place.dir(0, part.s, 0)), id = uid('gl'), cid = uid('gc');
  const ds = polys.map(p => dPath(p.map(q => part.at(q[0], q[1], 0.006)))).join(' ');
  let out = `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${css(mix(g, WHITE, 0.18))}"/><stop offset="1" stop-color="${css(mix(g, INK, 0.16))}"/></linearGradient><path d="${ds}" fill="url(#${id})"/>`;
  if (o.reflect) {
    out += `<clipPath id="${cid}"><path d="${ds}"/></clipPath><g clip-path="url(#${cid})">`;
    for (const [u0, w] of o.reflect) out += sidePoly(part, [[u0, -0.5], [u0 + w, -0.5], [u0 + w + 0.55, 1.8], [u0 + 0.55, 1.8]], '#ffffff', 'opacity=".16"');
    out += '</g>';
  }
  return out;
}

// The front-most (or rear-most) u of a profile at height z.
function endU(pts, z, front) {
  let best = front ? -Infinity : Infinity;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    if (a[1] === b[1] || (a[1] - z) * (b[1] - z) > 0) continue;
    const u = a[0] + (z - a[1]) / (b[1] - a[1]) * (b[0] - a[0]);
    best = front ? Math.max(best, u) : Math.min(best, u);
  }
  return best;
}
// A patch on the front (or the rear) of a profile, between heights z0..z1 and across v0..v1.
function endPatch(place, pts, front, z0, z1, v0, v1, fill, vc = 0) {
  if (!place.sees(front ? 1 : -1, 0, 0)) return '';
  const o = front ? 0.006 : -0.006, a = [], b = [];
  for (let k = 0; k <= 4; k++) { const z = z0 + (z1 - z0) * k / 4, u = endU(pts, z, front) + o; a.push(place(u, vc + v0, z)); b.push(place(u, vc + v1, z)); }
  return `<path d="${dPath([...a, ...b.reverse()])}" fill="${fill}"/>`;
}
// Text on the front (or rear) of a profile, readable to someone facing it.
function endText(place, pts, front, zBase, size, text, fill) {
  if (!place.sees(front ? 1 : -1, 0, 0)) return '';
  const u = endU(pts, zBase + size * 0.35, front) + (front ? 0.008 : -0.008), dir = front ? -1 : 1;
  const o = scr(place(u, 0, zBase)), ex = scr(place(u, dir * 0.01, zBase)), ey = scr(place(u, 0, zBase - 0.01));
  const m = [ex[0] - o[0], ex[1] - o[1], ey[0] - o[0], ey[1] - o[1], o[0], o[1]].map(fx).join(' ');
  return `<text transform="matrix(${m})" text-anchor="middle" font-family="Readex, sans-serif" font-weight="700" font-size="${fx(size * 100)}" letter-spacing="${fx(size * 6)}" fill="${fill}">${text}</text>`;
}

// A wheel: the tyre as a short cylinder, and its outer face with the rim for the near side.
function wheelOf(place, u, R, v, tw, o = {}) {
  const tyre = solid(place, { pts: ring(u, R, R, 24), tags: Array(24).fill('body') }, { hw: tw, vc: v, r: Math.min(0.03, tw * 0.6), mats: { body: TYRE }, segs: 3, sideLift: 0.04, sideDrop: 0.1 });
  const near = o.centre || tyre.s === Math.sign(v);
  let face = '';
  if (near && tyre.s) {
    face = tyre.faces.filter(f => f.k === 'side' || (f.k === 'fillet' && f.s === tyre.s)).map(f => f.svg).join('');
    const at = (r, n = 24) => dPath(ring(u, R, r, n).map(p => place(p[0], v + tyre.s * (tw + 0.004), p[1])));
    const rim = lit(o.rim || CHROME, place.dir(0, tyre.s, 0));
    face += `<path d="${at(R * 0.62)}" fill="${css(rim)}"/><path d="${at(R * 0.47)}" fill="${css(mix(rim, INK, 0.5))}"/><path d="${at(R * 0.2, 14)}" fill="${css(mix(rim, WHITE, 0.15))}"/>`;
  }
  return { tyre: tyre.svg, face, d: depthOf([place(u, v, R)]) };
}
// A soft shadow under the vehicle and darker contact shadows under the tyres.
function shadow(place, u0, u1, hw, wheels = []) {
  const q = [place(u0, -hw, 0.003), place(u1, -hw, 0.003), place(u1, hw, 0.003), place(u0, hw, 0.003)];
  let s = `<path d="${dPath(q)}" fill="#1e2430" opacity=".24" filter="url(#carShadow)"/>`;
  for (const [u, v, R, tw] of wheels) s += `<path d="${dPath([place(u - R * 0.7, v - tw, 0.003), place(u + R * 0.7, v - tw, 0.003), place(u + R * 0.7, v + tw, 0.003), place(u - R * 0.7, v + tw, 0.003)])}" fill="#141a22" opacity=".45" filter="url(#contactShadow)"/>`;
  return s;
}
// A limb or a bar, as a round-capped stroke through points in the vehicle's frame.
const limb = (place, pts, w, colour) => `<path d="M${pts.map(p => scr(place(p[0], p[1], p[2])).map(fx).join(' ')).join(' L')}" fill="none" stroke="${colour}" stroke-width="${fx(w * PX * (place.k || 1))}" stroke-linecap="round" stroke-linejoin="round"/>`;
// A plate: white with the blue EU band on the left as seen, or yellow for a taxi.
function plate(place, pts, front, z0, z1, colour = '#f4f6f8') {
  const eu = front ? [0.078, 0.1] : [-0.1, -0.078];
  return endPatch(place, pts, front, z0, z1, -0.1, 0.1, colour) + endPatch(place, pts, front, z0, z1, eu[0], eu[1], '#2b55a6');
}

// A car: a hatchback, or an estate for the taxi.
function drawCar(x0, y0, z0, heading, colour, o = {}) {
  const place = placer(x0, y0, z0, heading);
  const body = paint(colour, o.paint), mats = { body, roof: body, glass: GLASS, trim: TRIM };
  const bodyP = shape([[-0.80, 0.10], [0.80, 0.10], [0.875, 0.17], [0.885, 0.29], [0.845, 0.36], [0.64, 0.41], [0.40, 0.44], [-0.64, 0.455], [-0.84, 0.43], [-0.885, 0.33], [-0.875, 0.17]],
    { r: [0.03, 0.04, 0.05, 0.06, 0.08, 0.12, 0.06, 0.08, 0.07, 0.06, 0.04] });
  const cabP = o.estate
    ? shape([[0.42, 0.44], [0.09, 0.705], [-0.66, 0.715], [-0.80, 0.50], [-0.80, 0.44]], { tags: ['glass', 'roof', 'glass', 'body', 'body'], r: [0, 0.06, 0.06, 0.03, 0] })
    : shape([[0.42, 0.44], [0.08, 0.70], [-0.48, 0.715], [-0.72, 0.50], [-0.74, 0.44]], { tags: ['glass', 'roof', 'glass', 'body', 'body'], r: [0, 0.06, 0.1, 0.04, 0] });
  const R = 0.17, tw = 0.075, wv = 0.42 - tw - 0.012, wu = 0.56;
  const spots = [[wu, wv], [wu, -wv], [-wu, wv], [-wu, -wv]];
  const wheels = spots.map(([u, v]) => wheelOf(place, u, R, v, tw)).sort((a, b) => a.d - b.d);
  let s = shadow(place, -0.88, 0.88, 0.43, spots.map(([u, v]) => [u, v, R, tw]));
  s += wheels.map(w => w.tyre).join('');
  const b = solid(place, bodyP, { hw: 0.42, r: p => 0.02 + 0.055 * ramp(p[1], 0.12, 0.2), mats });
  s += b.svg;
  if (b.s) {
    const arch = css(mix(b.side.base, INK, 0.8)), seam = css(mix(b.side.base, INK, 0.3));
    let d = '';
    for (const u of [wu, -wu]) d += sidePoly(b, ring(u, R + 0.012, R + 0.036), arch);
    d += sideLine(b, [[0.33, 0.16], [0.34, 0.45]], seam, 0.007) + sideLine(b, [[-0.16, 0.14], [-0.16, 0.46]], seam, 0.007);
    d += sideLine(b, [[0.12, 0.39], [0.04, 0.39]], seam, 0.012) + sideLine(b, [[-0.36, 0.395], [-0.44, 0.395]], seam, 0.012);
    s += b.on(d);
  }
  s += wheels.map(w => w.face).join('');
  const c = solid(place, cabP, { hw: 0.37, r: p => 0.065 * ramp(p[1], 0.44, 0.52), mats });
  s += c.svg;
  if (c.s) {
    const pillars = o.estate
      ? [[[-0.18, 0.4], [-0.13, 0.4], [-0.135, 0.8], [-0.185, 0.8]], [[-0.53, 0.4], [-0.48, 0.4], [-0.49, 0.8], [-0.54, 0.8]], [[-0.71, 0.4], [-1, 0.4], [-1, 0.8], [-0.70, 0.8]]]
      : [[[-0.18, 0.4], [-0.13, 0.4], [-0.135, 0.8], [-0.185, 0.8]], [[-0.53, 0.4], [-1, 0.4], [-1, 0.8], [-0.41, 0.8]]];
    const big = [[-1.2, 0.478], [0.8, 0.478], [0.8, 0.9], [-1.2, 0.9]];
    let d = glassOn(c, [big], { reflect: [[-0.02, 0.1], [-0.42, 0.06]] });
    for (const p of pillars) d += sidePoly(c, p, c.side.grad);
    d += `<path d="${dPath(c.side.poly)}" fill="none" stroke="${c.side.grad}" stroke-width="${fx(0.044 * PX)}"/>`;
    s += c.on(d);
  }
  // Mirror on the near side, then lamps, grille and plates.
  if (c.s) {
    const m = solid(place, shape([[0.25, 0.462], [0.36, 0.462], [0.35, 0.535], [0.27, 0.54]], { r: 0.02 }), { hw: 0.035, vc: c.s * 0.405, r: 0.015, mats: { body }, segs: 2 });
    s += m.svg;
  }
  const bp = bodyP.pts;
  for (const sgn of [-1, 1]) s += endPatch(place, bp, true, 0.295, 0.335, sgn * 0.2, sgn * 0.345, LAMP);
  s += endPatch(place, bp, true, 0.15, 0.215, -0.27, 0.27, '#262c35') + plate(place, bp, true, 0.163, 0.203, o.plate);
  s += endPatch(place, bp, false, 0.345, 0.38, -0.345, 0.345, TAIL) + plate(place, bp, false, 0.19, 0.232, o.plate);
  if (o.taxi) {
    const signP = shape([[-0.27, 0.70], [-0.15, 0.70], [-0.156, 0.785], [-0.264, 0.785]], { r: [0, 0, 0.02, 0.02] });
    s += solid(place, signP, { hw: 0.16, r: p => 0.02 * ramp(p[1], 0.71, 0.75), mats: { body: paint('#fffbea', { shade: 0.16, lift: 0.3, spec: 0.3 }) }, segs: 2 }).svg;
    s += endText(place, signP.pts, true, 0.724, 0.05, 'TAXI', '#1e2a3b') + endText(place, signP.pts, false, 0.724, 0.05, 'TAXI', '#1e2a3b');
  }
  return s;
}
const drawTaxi = (x0, y0, z0, heading) => drawCar(x0, y0, z0, heading, '#f2c200', { estate: true, taxi: true, plate: '#ffd21f' });

// A red city bus with a light roof, a band of windows and a destination display.
function drawBus(x0, y0, z0, heading, o = {}) {
  const place = placer(x0, y0, z0, heading);
  const red = paint(o.colour || '#d8372b'), roof = paint('#eef1f5', { shade: 0.22, lift: 0.1, spec: 0.25 });
  const mats = { body: red, roof, glass: GLASS, trim: TRIM };
  const bp = shape([[-1.56, 0.10], [1.54, 0.10], [1.62, 0.17], [1.635, 0.46], [1.625, 0.955], [1.575, 1.07], [-1.50, 1.08], [-1.60, 0.99], [-1.62, 0.20]],
    { tags: ['body', 'trim', 'body', 'glass', 'trim', 'roof', 'roof', 'body', 'body'], r: [0.03, 0.03, 0.04, 0.02, 0.04, 0.07, 0.07, 0.05, 0.03] });
  const R = 0.2, tw = 0.09, wv = 0.44 - tw - 0.015, fu = 1.02, ru = -0.92;
  const spots = [[fu, wv], [fu, -wv], [ru, wv], [ru, -wv]];
  const wheels = spots.map(([u, v]) => wheelOf(place, u, R, v, tw)).sort((a, b) => a.d - b.d);
  let s = shadow(place, -1.62, 1.64, 0.45, spots.map(([u, v]) => [u, v, R, tw]));
  s += wheels.map(w => w.tyre).join('');
  const b = solid(place, bp, { hw: 0.44, r: p => 0.025 + 0.06 * ramp(p[1], 0.15, 0.3), mats });
  s += b.svg;
  if (b.s) {
    let d = sidePoly(b, [[-1.8, 0], [1.8, 0], [1.8, 0.165], [-1.8, 0.165]], css(mix(b.side.base, INK, 0.45)));
    const kerb = b.s === 1, end = kerb ? 1.18 : 1.31;
    const band = shape([[-1.42, 0.55], [end, 0.55], [end, 0.955], [-1.42, 0.955]], { r: 0.04 }).pts;
    const panes = [band];
    if (!kerb) panes.push(shape([[1.37, 0.47], [1.6, 0.47], [1.6, 0.955], [1.37, 0.955]], { r: 0.03 }).pts);
    d += glassOn(b, panes, { reflect: [[-1.1, 0.14], [0.2, 0.1]] });
    for (let i = 1; i < 6; i++) { const u = -1.42 + i * 2.73 / 6; d += sidePoly(b, [[u - 0.028, 0.54], [u + 0.028, 0.54], [u + 0.028, 0.97], [u - 0.028, 0.97]], b.side.grad); }
    if (kerb) for (const [u0, u1] of [[1.24, 1.53], [-0.06, 0.26]]) {
      const m = (u0 + u1) / 2;
      d += sidePoly(b, shape([[u0, 0.17], [u1, 0.17], [u1, 0.955], [u0, 0.955]], { r: 0.02 }).pts, css(lit(TRIM, place.dir(0, b.s, 0))));
      d += glassOn(b, [[[u0 + 0.028, 0.2], [m - 0.01, 0.2], [m - 0.01, 0.925], [u0 + 0.028, 0.925]], [[m + 0.01, 0.2], [u1 - 0.028, 0.2], [u1 - 0.028, 0.925], [m + 0.01, 0.925]]]);
    }
    for (const u of [fu, ru]) d += sidePoly(b, ring(u, R + 0.012, R + 0.04), css(mix(b.side.base, INK, 0.8)));
    s += b.on(d);
  }
  s += wheels.map(w => w.face).join('');
  s += solid(place, shape([[-0.95, 1.06], [0.55, 1.06], [0.55, 1.155], [-0.95, 1.155]], { r: 0.035 }), { hw: 0.32, r: p => 0.03 * ramp(p[1], 1.07, 1.12), mats: { body: roof } }).svg;
  const pp = bp.pts;
  s += endPatch(place, pp, true, 0.985, 1.025, -0.24, 0.24, '#ffb43a');
  for (const sgn of [-1, 1]) s += endPatch(place, pp, true, 0.24, 0.305, sgn * 0.24, sgn * 0.38, LAMP);
  s += plate(place, pp, true, 0.118, 0.158);
  s += endPatch(place, pp, false, 0.62, 0.93, -0.3, 0.3, css(lit(GLASS, place.dir(-1, 0, 0))));
  for (const sgn of [-1, 1]) s += endPatch(place, pp, false, 0.24, 0.52, sgn * 0.3, sgn * 0.38, TAIL);
  if (b.s) {
    const v = b.s;
    s += limb(place, [[1.58, v * 0.42, 1.0], [1.7, v * 0.47, 0.98], [1.73, v * 0.47, 0.9]], 0.022, '#2a313b');
    s += solid(place, shape([[1.69, 0.74], [1.77, 0.74], [1.77, 0.91], [1.69, 0.91]], { r: 0.02 }), { hw: 0.028, vc: v * 0.47, r: 0.012, mats: { body: TRIM }, segs: 2 }).svg;
  }
  return s;
}

// A European cab-over truck with a box body.
function drawTruck(x0, y0, z0, heading, o = {}) {
  const place = placer(x0, y0, z0, heading);
  const cab = paint(o.cab || '#29588e'), white = paint(o.box || '#f1f3f6', { shade: 0.2, lift: 0.08, spec: 0.25 });
  const mats = { body: cab, glass: GLASS, trim: TRIM };
  const cabP = shape([[0.80, 0.16], [1.38, 0.16], [1.46, 0.22], [1.47, 0.42], [1.47, 0.70], [1.43, 1.05], [1.37, 1.17], [0.86, 1.20], [0.80, 1.14]],
    { tags: ['body', 'trim', 'trim', 'body', 'glass', 'body', 'body', 'body', 'body'], r: [0.02, 0.03, 0.03, 0.02, 0.03, 0.08, 0.06, 0.04, 0.02] });
  const boxP = shape([[-1.57, 0.44], [0.75, 0.44], [0.75, 1.34], [-1.57, 1.34]], { r: 0.03 });
  const chassisP = shape([[-1.45, 0.17], [1.30, 0.17], [1.30, 0.45], [-1.45, 0.45]], { r: 0.01 });
  const R = 0.2, tw = 0.09, wv = 0.45 - tw - 0.015, axles = [1.12, -0.78, -1.2];
  const spots = axles.flatMap(u => [[u, wv], [u, -wv]]);
  const wheels = spots.map(([u, v]) => wheelOf(place, u, R, v, tw)).sort((a, b) => a.d - b.d);
  let s = shadow(place, -1.6, 1.5, 0.46, spots.map(([u, v]) => [u, v, R, tw]));
  s += wheels.map(w => w.tyre).join('');
  const ch = solid(place, chassisP, { hw: 0.36, r: 0.01, mats: { body: TRIM }, segs: 1 });
  s += ch.svg;
  if (ch.s) {
    const v = ch.s * 0.432, g = css(lit(CHROME, place.dir(0, ch.s, 0)));
    for (const [z0b, z1b] of [[0.24, 0.27], [0.32, 0.35]]) s += `<path d="${dPath([place(-0.56, v, z0b), place(0.9, v, z0b), place(0.9, v, z1b), place(-0.56, v, z1b)])}" fill="${g}"/>`;
  }
  const bx = solid(place, boxP, { hw: 0.45, r: 0.04, mats: { body: white } });
  let boxSvg = bx.svg;
  if (bx.s) boxSvg += bx.on(sidePoly(bx, [[-2, 0.56], [1, 0.56], [1, 0.68], [-2, 0.68]], bx.tone('#8db3de')) + sidePoly(bx, [[-2, 0.71], [1, 0.71], [1, 0.73], [-2, 0.73]], bx.tone('#29588e')));
  boxSvg += endPatch(place, boxP.pts, false, 0.5, 1.28, -0.006, 0.006, '#9aa5b3');
  const cb = solid(place, cabP, { hw: 0.44, r: p => 0.02 + 0.05 * ramp(p[1], 0.3, 0.5), mats });
  let cabSvg = cb.svg;
  if (cb.s) {
    const seam = css(mix(cb.side.base, INK, 0.3));
    let d = sidePoly(cb, ring(1.12, R + 0.012, R + 0.04), css(mix(cb.side.base, INK, 0.8)));
    d += glassOn(cb, [shape([[0.97, 0.76], [1.35, 0.76], [1.32, 1.01], [0.97, 1.03]], { r: 0.025 }).pts], { reflect: [[1.0, 0.08]] });
    d += sideLine(cb, [[0.93, 0.44], [0.93, 1.08]], seam, 0.007) + sideLine(cb, [[0.93, 0.44], [1.36, 0.44]], seam, 0.007);
    cabSvg += cb.on(d);
  }
  const cp = cabP.pts;
  cabSvg += endPatch(place, cp, true, 0.46, 0.68, -0.3, 0.3, '#262c35');
  for (const z of [0.52, 0.57, 0.62]) cabSvg += endPatch(place, cp, true, z - 0.007, z + 0.007, -0.28, 0.28, '#4a5462');
  for (const sgn of [-1, 1]) cabSvg += endPatch(place, cp, true, 0.27, 0.34, sgn * 0.24, sgn * 0.38, LAMP);
  cabSvg += plate(place, cp, true, 0.2, 0.245);
  s += place.sees(1, 0, 0) ? boxSvg + cabSvg : cabSvg + boxSvg;
  for (const sgn of [-1, 1]) s += endPatch(place, chassisP.pts, false, 0.22, 0.3, sgn * 0.22, sgn * 0.33, TAIL);
  s += wheels.map(w => w.face).join('');
  if (cb.s) {
    const v = cb.s;
    s += limb(place, [[1.38, v * 0.44, 0.98], [1.45, v * 0.55, 0.98]], 0.02, '#2a313b');
    s += solid(place, shape([[1.40, 0.74], [1.47, 0.74], [1.47, 1.02], [1.40, 1.02]], { r: 0.02 }), { hw: 0.025, vc: v * 0.56, r: 0.012, mats: { body: TRIM }, segs: 2 }).svg;
  }
  return s;
}

// A motorcycle with its rider, seen from the front or from behind.
function drawMotorcycle(x0, y0, z0, heading, o = {}) {
  const place = scaled(placer(x0, y0, z0, heading), o.scale ?? 1);
  const bike = paint(o.colour || '#ef7d32'), engine = paint('#2b323c', { shade: 0.3, lift: 0.1, spec: 0.25 }), seat = paint('#1f242b', { shade: 0.2, lift: 0.06, spec: 0.1 });
  const jacket = paint(o.jacket || '#2c3b52', { spec: 0.15 }), helmet = paint(o.helmet || '#f3f5f8', { shade: 0.3, lift: 0.1, spec: 0.6, shine: 30 });
  const s = place.sees(0, 1, 0) ? 1 : -1, R = 0.17, wu = 0.355;
  const tone = (m, side) => css(side === s ? lit(m, place.dir(0, side, 0.6)) : mix(lit(m, place.dir(0, side, 0.6)), INK, 0.3));
  const arm = v => limb(place, [[0.03, v * 0.13, 0.83], [0.13, v * 0.18, 0.7], [0.22, v * 0.17, 0.63]], 0.07, tone(jacket, Math.sign(v))) + limb(place, [[0.2, v * 0.17, 0.64], [0.23, v * 0.17, 0.625]], 0.06, '#1b2028');
  const leg = v => limb(place, [[-0.12, v * 0.09, 0.53], [0.08, v * 0.14, 0.47], [-0.04, v * 0.13, 0.28]], 0.085, tone(paint('#2a3240'), Math.sign(v))) + limb(place, [[-0.04, v * 0.13, 0.28], [0.03, v * 0.13, 0.255]], 0.07, '#161a20');
  const fork = v => limb(place, [[0.245, v * 0.055, 0.57], [wu, v * 0.055, R]], 0.032, tone(CHROME, Math.sign(v)));
  const swing = v => limb(place, [[-0.2, v * 0.06, 0.3], [-wu, v * 0.06, R]], 0.03, tone(engine, Math.sign(v)));
  const exhaust = limb(place, [[-0.06, 0.1, 0.24], [-0.44, 0.1, 0.34]], 0.055, tone(CHROME, 1)) + limb(place, [[-0.43, 0.1, 0.335], [-0.47, 0.1, 0.35]], 0.04, '#59626f');
  const rear = wheelOf(place, -wu, R, 0, 0.045, { centre: true, rim: paint('#3c4552') });
  const front = wheelOf(place, wu, R, 0, 0.04, { centre: true, rim: paint('#3c4552') });
  const bodyP = shape([[-0.24, 0.30], [-0.02, 0.20], [0.17, 0.24], [0.25, 0.37], [0.27, 0.49], [0.20, 0.56], [0.02, 0.535], [-0.07, 0.48], [-0.31, 0.49], [-0.45, 0.545], [-0.53, 0.53], [-0.47, 0.45], [-0.32, 0.40]],
    { tags: ['dark', 'dark', 'dark', 'body', 'body', 'body', 'body', 'seat', 'body', 'body', 'body', 'dark', 'dark'], r: [0.03, 0.04, 0.04, 0.03, 0.04, 0.05, 0.05, 0.03, 0.04, 0.03, 0.02, 0.03, 0.03] });
  const body = solid(place, bodyP, { hw: 0.085, r: 0.04, mats: { body: bike, dark: engine, seat }, sideMat: bike, segs: 2 });
  const bodySvg = body.svg + body.on(sidePoly(body, [[-0.27, 0.27], [-0.02, 0.16], [0.2, 0.2], [0.26, 0.4], [0.04, 0.43], [-0.24, 0.41]], css(lit(engine, place.dir(0, s, 0)))) + sidePoly(body, ring(0.03, 0.3, 0.055), css(lit(CHROME, place.dir(0, s, 0)))));
  const torsoP = shape([[-0.22, 0.50], [-0.03, 0.50], [0.07, 0.64], [0.11, 0.78], [0.05, 0.875], [-0.08, 0.86], [-0.23, 0.64]], { r: [0.03, 0.04, 0.06, 0.06, 0.06, 0.06, 0.05] });
  const torso = solid(place, torsoP, { hw: 0.125, r: 0.06, mats: { body: jacket } }).svg;
  const hc = scr(place(0.09, 0, 0.965)), hr = 0.088 * PX * place.k, hid = uid('h'), vid = uid('v');
  let head = `<radialGradient id="${hid}" cx="0.36" cy="0.3" r="0.78"><stop offset="0" stop-color="${css(mix(lit(helmet, LIGHT), WHITE, 0.5))}"/><stop offset="0.5" stop-color="${css(lit(helmet, VIEW))}"/><stop offset="1" stop-color="${css(helmet.dark)}"/></radialGradient><circle cx="${fx(hc[0])}" cy="${fx(hc[1])}" r="${fx(hr)}" fill="url(#${hid})"/>`;
  const visor = [];
  const vis = (a, b) => V3.dot(place.dir(Math.cos(b) * Math.cos(a), Math.cos(b) * Math.sin(a), Math.sin(b)), VIEW) > 0;
  const span = []; for (let a = -1.3; a <= 1.3001; a += 0.1) if (vis(a, 0.1)) span.push(a);
  if (span.length) {
    for (const a of span) visor.push(place(0.09 + 0.09 * Math.cos(-0.12) * Math.cos(a), 0.09 * Math.cos(-0.12) * Math.sin(a), 0.965 + 0.09 * Math.sin(-0.12)));
    for (const a of span.slice().reverse()) visor.push(place(0.09 + 0.09 * Math.cos(0.4) * Math.cos(a), 0.09 * Math.cos(0.4) * Math.sin(a), 0.965 + 0.09 * Math.sin(0.4)));
    head += `<clipPath id="${vid}"><circle cx="${fx(hc[0])}" cy="${fx(hc[1])}" r="${fx(hr)}"/></clipPath><path d="${dPath(visor)}" fill="#1f2a38" clip-path="url(#${vid})"/>`;
  }
  const bar = limb(place, [[0.22, -0.19, 0.63], [0.22, 0.19, 0.63]], 0.024, '#20252d') + limb(place, [[0.22, 0, 0.63], [0.25, 0, 0.57]], 0.03, '#20252d');
  const lamp = place.sees(1, 0, 0) ? `<path d="${dPath(ring(0, 0.53, 0.04, 16).map(p => place(0.285, p[0], p[1])))}" fill="${LAMP}"/>` : '';
  let out = shadow(scaled(placer(x0, y0, z0, heading), o.scale ?? 1), -0.5, 0.5, 0.14, [[-wu, 0, R, 0.045], [wu, 0, R, 0.04]]);
  const exFar = s === 1 ? '' : exhaust, exNear = s === 1 ? exhaust : '';
  const tail = endPatch(place, bodyP.pts, false, 0.47, 0.515, -0.045, 0.045, TAIL);
  out += arm(-s) + leg(-s) + fork(-s) + swing(-s) + exFar;
  if (place.sees(1, 0, 0)) {
    out += rear.tyre + rear.face + bodySvg + swing(s) + exNear;
    out += front.tyre + front.face + fork(s) + torso + leg(s) + bar + head + arm(s) + lamp;
  } else {
    out += front.tyre + front.face + fork(s) + bar + head + bodySvg + tail;
    out += rear.tyre + rear.face + swing(s) + exNear + torso + leg(s) + arm(s);
  }
  return out;
}

// Street furniture that faces its traffic: a plate or a signal head faces one way, so from this
// view we see the front of some and the back of others.
// The heading whose +v points the way a plate faces.
const FACING = { '+x': '-y', '+y': '+x', '-x': '+y', '-y': '-x' };

// Text on the visible side of a part, laid out so that it reads the right way round on screen.
function planeText(part, u, zBase, size, text, fill, weight = 600) {
  const o = scr(part.at(u, zBase, 0.006)), a = scr(part.at(u + 0.01, zBase, 0.006)), b = scr(part.at(u, zBase - 0.01, 0.006));
  let ex = [a[0] - o[0], a[1] - o[1]];
  const ey = [b[0] - o[0], b[1] - o[1]];
  if (ex[0] * ey[1] - ex[1] * ey[0] < 0) ex = [-ex[0], -ex[1]];
  return `<text transform="matrix(${[ex[0], ex[1], ey[0], ey[1], o[0], o[1]].map(fx).join(' ')})" text-anchor="middle" font-family="Readex, sans-serif" font-weight="${weight}" font-size="${fx(size * 100)}" letter-spacing="${fx(-size * 5)}" fill="${fill}">${text}</text>`;
}

// A speed limit sign (C31): a yellow disc with a red ring, facing the traffic it applies to.
function speedSign(x, y, z0, facing, value = 50) {
  const zc = 1.5, R = 0.24;
  const pole = limb(placer(x, y, z0, '+x'), [[0, 0, 0], [0, 0, zc]], 0.055, '#8f99a6');
  const place = placer(x, y, z0, FACING[facing]);
  const plate = solid(place, { pts: ring(0, zc, R, 36), tags: Array(36).fill('body') }, { hw: 0.012, vc: 0.035, r: 0.009, mats: { body: paint('#b4bcc6', { spec: 0.3 }) }, segs: 2 });
  if (plate.s !== 1) return plate.svg + pole;
  const disc = r => sidePoly(plate, ring(0, zc, r, 40), '');
  let face = disc(R).replace('fill=""', 'fill="#ffffff"') + disc(R - 0.018).replace('fill=""', 'fill="#d52b1e"') + disc(R - 0.072).replace('fill=""', 'fill="#ffd100"');
  face += planeText(plate, 0, zc - 0.058, 0.165, String(value), '#111418');
  return pole + plate.svg + face;
}

// A signal head on a pole, its lamps facing the traffic it controls. state: red, amber or go.
function signalHead(x, y, z0, facing, state) {
  const place = placer(x, y, z0, facing), top = 1.63, bottom = 0.95;
  let s = limb(place, [[0, 0, 0], [0, 0, top - 0.06]], 0.07, '#4a5462');
  const head = solid(place, shape([[-0.075, bottom], [0.075, bottom], [0.075, top], [-0.075, top]], { r: 0.03 }), { hw: 0.13, r: 0.025, mats: { body: paint('#232b37', { shade: 0.3, lift: 0.14, spec: 0.25 }) }, segs: 2 });
  s += head.svg;
  if (!place.sees(1, 0, 0)) return s;
  const colours = { red: '#ff4b4e', amber: '#ffb21f', go: '#2fd36c' }, dim = { red: '#6a2f35', amber: '#66522a', go: '#245a3c' }, f = 0.075;
  for (const [c, zc] of [['red', 1.48], ['amber', 1.29], ['go', 1.10]]) {
    const on = state === c;
    const disc = (r, u = f + 0.006, n = 22) => ring(0, zc, r, n).map(p => place(u, p[0], p[1]));
    if (on) s += `<path d="${dPath(disc(0.17))}" fill="${colours[c]}" opacity=".32" filter="url(#lampGlow)"/>`;
    s += `<path d="${dPath(disc(0.072))}" fill="${on ? colours[c] : dim[c]}"/>`;
    if (on) s += `<path d="${dPath(disc(0.032, f + 0.008, 12))}" fill="#ffffff" opacity=".5"/>`;
    // The visor over the lamp: the upper half of a short tube.
    const arc = (u) => Array.from({ length: 9 }, (_, i) => { const t = Math.PI * i / 8; return place(u, 0.085 * Math.cos(t), zc + 0.085 * Math.sin(t)); });
    s += `<path d="${dPath([...arc(f + 0.004), ...arc(f + 0.042).reverse()])}" fill="#161c25"/>`;
  }
  return s;
}

// A moped (class I, AM): a step-through scooter with small wheels, a leg shield and an upright rider.
function drawMoped(x0, y0, z0, heading, o = {}) {
  const place = scaled(placer(x0, y0, z0, heading), o.scale ?? 1);
  const bike = paint(o.colour || '#45b3a4'), dark = paint('#2b323c', { shade: 0.3, lift: 0.1, spec: 0.25 }), seat = paint('#3a2f2a', { shade: 0.2, lift: 0.06, spec: 0.1 });
  const jacket = paint(o.jacket || '#9a4c3c', { spec: 0.15 }), helmet = paint(o.helmet || '#f3f5f8', { shade: 0.3, lift: 0.1, spec: 0.6, shine: 30 });
  const s = place.sees(0, 1, 0) ? 1 : -1, R = 0.13, wu = 0.33;
  const tone = (m, side) => css(side === s ? lit(m, place.dir(0, side, 0.6)) : mix(lit(m, place.dir(0, side, 0.6)), INK, 0.3));
  const arm = v => limb(place, [[-0.2, v * 0.13, 0.85], [-0.04, v * 0.18, 0.75], [0.16, v * 0.19, 0.735]], 0.07, tone(jacket, Math.sign(v))) + limb(place, [[0.15, v * 0.19, 0.735], [0.19, v * 0.19, 0.735]], 0.06, '#1b2028');
  const leg = v => limb(place, [[-0.28, v * 0.09, 0.57], [-0.04, v * 0.13, 0.55], [0.03, v * 0.12, 0.3]], 0.085, tone(paint('#2a3240'), Math.sign(v))) + limb(place, [[0.02, v * 0.12, 0.29], [0.1, v * 0.12, 0.275]], 0.07, '#161a20');
  const fork = v => limb(place, [[0.25, v * 0.05, 0.34], [wu, v * 0.05, R]], 0.03, tone(CHROME, Math.sign(v)));
  const rear = wheelOf(place, -wu, R, 0, 0.05, { centre: true, rim: paint('#3c4552') });
  const front = wheelOf(place, wu, R, 0, 0.045, { centre: true, rim: paint('#3c4552') });
  const bodyP = shape([[-0.40, 0.22], [-0.10, 0.17], [0.16, 0.17], [0.27, 0.22], [0.31, 0.42], [0.28, 0.66], [0.21, 0.68], [0.17, 0.44], [0.11, 0.27], [-0.10, 0.27], [-0.16, 0.44], [-0.18, 0.52], [-0.47, 0.535], [-0.53, 0.44], [-0.49, 0.32]],
    { tags: ['dark', 'dark', 'dark', 'body', 'body', 'body', 'body', 'body', 'body', 'body', 'body', 'seat', 'body', 'body', 'dark'],
      r: [0.04, 0.03, 0.03, 0.04, 0.06, 0.04, 0.03, 0.05, 0.04, 0.03, 0.04, 0.03, 0.05, 0.06, 0.04] });
  const body = solid(place, bodyP, { hw: 0.12, r: 0.05, mats: { body: bike, dark, seat }, sideMat: bike, segs: 2 });
  const torsoP = shape([[-0.40, 0.54], [-0.18, 0.54], [-0.13, 0.66], [-0.13, 0.80], [-0.18, 0.895], [-0.31, 0.885], [-0.40, 0.68]], { r: [0.03, 0.04, 0.06, 0.06, 0.06, 0.06, 0.05] });
  const torso = solid(place, torsoP, { hw: 0.125, r: 0.06, mats: { body: jacket } }).svg;
  const hc = scr(place(-0.2, 0, 0.99)), hr = 0.088 * PX * place.k, hid = uid('h'), vid = uid('v');
  let head = `<radialGradient id="${hid}" cx="0.36" cy="0.3" r="0.78"><stop offset="0" stop-color="${css(mix(lit(helmet, LIGHT), WHITE, 0.5))}"/><stop offset="0.5" stop-color="${css(lit(helmet, VIEW))}"/><stop offset="1" stop-color="${css(helmet.dark)}"/></radialGradient><circle cx="${fx(hc[0])}" cy="${fx(hc[1])}" r="${fx(hr)}" fill="url(#${hid})"/>`;
  const vis = (a, b) => V3.dot(place.dir(Math.cos(b) * Math.cos(a), Math.cos(b) * Math.sin(a), Math.sin(b)), VIEW) > 0;
  const span = []; for (let a = -1.3; a <= 1.3001; a += 0.1) if (vis(a, 0.1)) span.push(a);
  if (span.length) {
    const visor = [];
    for (const a of span) visor.push(place(-0.2 + 0.09 * Math.cos(-0.12) * Math.cos(a), 0.09 * Math.cos(-0.12) * Math.sin(a), 0.99 + 0.09 * Math.sin(-0.12)));
    for (const a of span.slice().reverse()) visor.push(place(-0.2 + 0.09 * Math.cos(0.4) * Math.cos(a), 0.09 * Math.cos(0.4) * Math.sin(a), 0.99 + 0.09 * Math.sin(0.4)));
    head += `<clipPath id="${vid}"><circle cx="${fx(hc[0])}" cy="${fx(hc[1])}" r="${fx(hr)}"/></clipPath><path d="${dPath(visor)}" fill="#1f2a38" clip-path="url(#${vid})"/>`;
  }
  const bar = limb(place, [[0.19, -0.2, 0.735], [0.19, 0.2, 0.735]], 0.026, '#20252d') + limb(place, [[0.19, 0, 0.735], [0.22, 0, 0.67]], 0.05, css(lit(bike, place.dir(1, 0, 0.3))));
  const lamp = place.sees(1, 0, 0) ? `<path d="${dPath(ring(0, 0.585, 0.045, 16).map(p => place(0.3, p[0], p[1])))}" fill="${LAMP}"/>` : '';
  let out = shadow(scaled(placer(x0, y0, z0, heading), o.scale ?? 1), -0.5, 0.45, 0.15, [[-wu, 0, R, 0.05], [wu, 0, R, 0.045]]);
  const tail = endPatch(place, bodyP.pts, false, 0.42, 0.48, -0.05, 0.05, TAIL);
  out += arm(-s) + leg(-s) + fork(-s);
  if (place.sees(1, 0, 0)) out += rear.tyre + rear.face + body.svg + front.tyre + front.face + fork(s) + torso + leg(s) + bar + head + arm(s) + lamp;
  else out += front.tyre + front.face + fork(s) + bar + head + body.svg + tail + rear.tyre + rear.face + torso + leg(s) + arm(s);
  return out;
}
