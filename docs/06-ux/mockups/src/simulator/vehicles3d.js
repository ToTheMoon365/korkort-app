// The road users, from the drawings of the welcome tour (vehicles.js) that the
// PO approved (D-133), as solids. Each has its wheels apart, so that they turn.
const LAMP_HEAD = { ...two('#fff3cf', '#fffaf0', { spec: 0.2 }), lamp: LAMP.head };
const LAMP_TAIL = { ...two('#a8262b', '#e0393e', { spec: 0.2 }), lamp: LAMP.tail };
const LAMP_LEFT = { ...two('#b8741a', '#f0a63a'), lamp: LAMP.left }, LAMP_RIGHT = { ...LAMP_LEFT, lamp: LAMP.right };
const DARK = paint('#262c35', { spec: 0.15 }), PLATE = paint('#f4f6f8', { shade: 0.12, lift: 0.1, spec: 0.1 }), EU = paint('#2b55a6');
const WELL = paint('#23282f', { shade: 0.4, lift: 0.02, spec: 0 });
const up = (z) => [[-9, z], [9, z]], down = (z) => [[9, z], [-9, z]];
const keep = (poly, ...lines) => lines.reduce((p, [a, b]) => clip(p, a, b), poly);

function wheel(R, tw, rim = CHROME) {
  const m = new Mesh(), t = solid(m, { pts: ring(0, 0, R, 26), tags: Array(26).fill('body') }, { hw: tw, r: Math.min(0.03, tw * 0.6), mats: { body: TYRE }, segs: 3, sideLift: 0, sideDrop: 0 });
  for (const s of [-1, 1]) {
    onSide(t, s, ring(0, 0, R * 0.64), rim, 0.003);
    for (let k = 0; k < 5; k++) { const a = (2 * Math.PI * k) / 5, w = 0.42, q = [[0.24, -w], [0.24, w], [0.54, w * 0.74], [0.56, 0], [0.54, -w * 0.74]].map(([r, d]) => [Math.cos(a + d) * R * r, Math.sin(a + d) * R * r]); onSide(t, s, q, paint('#4a5360', { spec: 0.1 }), 0.006); }
  }
  return m;
}
function plate(m, pts, front, z0, z1, mat = PLATE) { endPatch(m, pts, front, z0, z1, -0.1, 0.1, mat, 0.008); const s = front ? 1 : -1; endPatch(m, pts, front, z0, z1, Math.min(s * -0.1, s * -0.076), Math.max(s * -0.1, s * -0.076), EU, 0.01); }

function car(colour, o = {}) {
  const m = new Mesh(), top = o.split ? new Mesh() : m, body = paint(colour, o.paint), mats = { body, roof: body, glass: GLASS, trim: TRIM };
  const bodyP = shape([[-0.8, 0.1], [0.8, 0.1], [0.875, 0.17], [0.885, 0.29], [0.845, 0.36], [0.64, 0.41], [0.4, 0.44], [-0.64, 0.455], [-0.84, 0.43], [-0.885, 0.33], [-0.875, 0.17]], { r: [0.03, 0.04, 0.05, 0.06, 0.08, 0.12, 0.06, 0.08, 0.07, 0.06, 0.04] });
  const cabP = o.estate
    ? shape([[0.42, 0.44], [0.09, 0.705], [-0.66, 0.715], [-0.8, 0.5], [-0.8, 0.44]], { tags: ['glass', 'roof', 'glass', 'body', 'body'], r: [0, 0.06, 0.06, 0.03, 0] })
    : shape([[0.42, 0.44], [0.08, 0.7], [-0.48, 0.715], [-0.72, 0.5], [-0.74, 0.44]], { tags: ['glass', 'roof', 'glass', 'body', 'body'], r: [0, 0.06, 0.1, 0.04, 0] });
  const R = 0.17, tw = 0.075, wv = 0.42 - tw + 0.012, wu = 0.56;
  const b = solid(m, bodyP, { hw: 0.42, r: (p) => 0.02 + 0.055 * ramp(p[1], 0.12, 0.2), mats });
  const arch = WELL, seam = tone(body, -0.22);
  const c = solid(top, cabP, { hw: 0.37, r: (p) => 0.065 * ramp(p[1], 0.44, 0.52), mats });
  const glass = keep(inset(c.core, 0.024), up(0.476)), gk = (p) => 0.16 * ramp(p[1], 0.48, 0.69) - 0.04;
  const front = [[-0.135, 0.8], [-0.13, 0.4]], back = [[-0.18, 0.4], [-0.185, 0.8]];
  const panes = o.estate
    ? [keep(glass, front), keep(glass, back, [[-0.49, 0.8], [-0.48, 0.4]]), keep(glass, [[-0.53, 0.4], [-0.54, 0.8]], [[-0.69, 0.8], [-0.7, 0.4]])]
    : [keep(glass, front), keep(glass, back, [[-0.41, 0.8], [-0.53, 0.4]])];
  for (const s of [-1, 1]) {
    for (const u of [wu, -wu]) onSide(b, s, keep(ring(u, R + 0.012, R + 0.04, 26), up(0.11)), arch, 0.003);
    for (const [u, z] of [[0.33, 0.44], [-0.16, 0.45]]) onSide(b, s, [[u - 0.005, 0.16], [u + 0.005, 0.16], [u + 0.012, z], [u + 0.002, z]], seam, 0.004);
    for (const u of [0.04, -0.44]) onSide(b, s, [[u, 0.384], [u + 0.08, 0.384], [u + 0.08, 0.397], [u, 0.397]], seam, 0.006);
    for (const p of panes) onSide(c, s, p, GLASS, 0.005, gk);
    onSide(b, s, [[0.66, 0.315], [0.72, 0.31], [0.72, 0.335], [0.66, 0.34]], s > 0 ? LAMP_LEFT : LAMP_RIGHT, 0.007);
    solid(m, shape([[0.25, 0.462], [0.36, 0.462], [0.35, 0.535], [0.27, 0.54]], { r: 0.02 }), { hw: 0.035, vc: s * 0.415, r: 0.015, mats: { body }, segs: 2 });
    const g = (a, d) => [Math.min(s * a, s * d), Math.max(s * a, s * d)];
    endPatch(m, bodyP.pts, true, 0.285, 0.34, ...g(0.17, 0.305), LAMP_HEAD);
    endPatch(m, bodyP.pts, true, 0.285, 0.34, ...g(0.31, 0.36), s > 0 ? LAMP_LEFT : LAMP_RIGHT);
    endPatch(m, bodyP.pts, false, 0.335, 0.385, ...g(0.12, 0.3), LAMP_TAIL);
    endPatch(m, bodyP.pts, false, 0.335, 0.385, ...g(0.305, 0.36), s > 0 ? LAMP_LEFT : LAMP_RIGHT);
  }
  endPatch(m, bodyP.pts, true, 0.15, 0.215, -0.27, 0.27, DARK);
  const plateM = o.plate ? paint(o.plate, { shade: 0.15, spec: 0.1 }) : PLATE;
  plate(m, bodyP.pts, true, 0.163, 0.205, plateM); plate(m, bodyP.pts, false, 0.19, 0.235, plateM);
  if (o.taxi) {
    const signM = paint('#fffbea', { shade: 0.1, lift: 0.3, spec: 0.3 });
    solid(m, shape([[-0.27, 0.7], [-0.15, 0.7], [-0.156, 0.795], [-0.264, 0.795]], { r: [0, 0, 0.02, 0.02] }), { hw: 0.16, r: (p) => 0.02 * ramp(p[1], 0.71, 0.75), mats: { body: { ...signM, lamp: LAMP.window } }, segs: 2 });
  }
  return { body: m, cab: o.split ? top : null, wheel: wheel(R, tw), spots: [[wu, wv, 1], [wu, -wv, 1], [-wu, wv, 0], [-wu, -wv, 0]], R, front: 0.89, rear: 0.89, hw: 0.42, top: 0.72, heads: [[0.88, 0.24], [0.88, -0.24]], tails: [[-0.88, 0.22], [-0.88, -0.22]], blink: { left: [[0.86, 0.35, 0.32], [-0.87, 0.35, 0.36]], right: [[0.86, -0.35, 0.32], [-0.87, -0.35, 0.36]] } };
}
const taxi = () => car('#f2c200', { estate: true, taxi: true, plate: '#ffd21f' });

function truck(o = {}) {
  const m = new Mesh(), cab = paint(o.cab || '#29588e'), white = paint(o.box || '#f1f3f6', { shade: 0.2, lift: 0.08, spec: 0.25 }), mats = { body: cab, glass: GLASS, trim: TRIM };
  const cabP = shape([[0.8, 0.16], [1.38, 0.16], [1.46, 0.22], [1.47, 0.42], [1.47, 0.7], [1.43, 1.05], [1.37, 1.17], [0.86, 1.2], [0.8, 1.14]], { tags: ['body', 'trim', 'trim', 'body', 'glass', 'body', 'body', 'body', 'body'], r: [0.02, 0.03, 0.03, 0.02, 0.03, 0.08, 0.06, 0.04, 0.02] });
  const boxP = shape([[-1.57, 0.44], [0.75, 0.44], [0.75, 1.34], [-1.57, 1.34]], { r: 0.03 });
  const R = 0.2, tw = 0.09, wv = 0.45 - tw + 0.01, axles = [1.12, -0.78, -1.2];
  solid(m, shape([[-1.45, 0.17], [1.3, 0.17], [1.3, 0.45], [-1.45, 0.45]], { r: 0.01 }), { hw: 0.36, r: 0.01, mats: { body: TRIM }, segs: 1 });
  const bx = solid(m, boxP, { hw: 0.45, r: 0.04, mats: { body: white } }), cb = solid(m, cabP, { hw: 0.44, r: (p) => 0.02 + 0.05 * ramp(p[1], 0.3, 0.5), mats });
  for (const s of [-1, 1]) {
    onSide(bx, s, [[-1.53, 0.56], [0.71, 0.56], [0.71, 0.68], [-1.53, 0.68]], paint('#8db3de', { shade: 0.2, spec: 0.1 }));
    onSide(bx, s, [[-1.53, 0.71], [0.71, 0.71], [0.71, 0.73], [-1.53, 0.73]], cab);
    for (const [z0, z1] of [[0.24, 0.27], [0.32, 0.35]]) box(m, [-0.56, s * 0.43 - 0.006, z0], [0.9, s * 0.43 + 0.006, z1], CHROME);
    onSide(cb, s, keep(ring(1.12, R + 0.012, R + 0.04, 26), up(0.17)), WELL, 0.003);
    onSide(cb, s, shape([[0.97, 0.76], [1.35, 0.76], [1.32, 1.01], [0.97, 1.03]], { r: 0.025 }).pts, GLASS, 0.006, (p) => 0.14 * ramp(p[1], 0.76, 1.02));
    onSide(cb, s, [[0.927, 0.44], [0.933, 0.44], [0.933, 1.08], [0.927, 1.08]], tone(cab, -0.25), 0.005);
    const g = (a, d) => [Math.min(s * a, s * d), Math.max(s * a, s * d)];
    endPatch(m, cabP.pts, true, 0.27, 0.34, ...g(0.2, 0.32), LAMP_HEAD);
    endPatch(m, cabP.pts, true, 0.27, 0.34, ...g(0.325, 0.38), s > 0 ? LAMP_LEFT : LAMP_RIGHT);
    box(m, [-1.475, Math.min(s * 0.2, s * 0.33), 0.22], [-1.45, Math.max(s * 0.2, s * 0.33), 0.3], LAMP_TAIL);
    limb(m, [[1.38, s * 0.43, 0.98], [1.45, s * 0.55, 0.98]], 0.02, DARK, 6);
    solid(m, shape([[1.4, 0.74], [1.47, 0.74], [1.47, 1.02], [1.4, 1.02]], { r: 0.02 }), { hw: 0.025, vc: s * 0.56, r: 0.012, mats: { body: TRIM }, segs: 2 });
  }
  endPatch(m, cabP.pts, true, 0.46, 0.68, -0.3, 0.3, DARK);
  for (const z of [0.52, 0.57, 0.62]) endPatch(m, cabP.pts, true, z - 0.007, z + 0.007, -0.28, 0.28, paint('#4a5462'), 0.012);
  plate(m, cabP.pts, true, 0.2, 0.245);
  endPatch(m, boxP.pts, false, 0.5, 1.28, -0.006, 0.006, paint('#9aa5b3'));
  return { body: m, wheel: wheel(R, tw), spots: axles.flatMap((u) => [[u, wv, u > 0 ? 1 : 0], [u, -wv, u > 0 ? 1 : 0]]), R, front: 1.47, rear: 1.57, hw: 0.45, top: 1.34, heads: [[1.47, 0.28], [1.47, -0.28]], tails: [[-1.47, 0.26], [-1.47, -0.26]], blink: { left: [[1.46, 0.38, 0.31], [-1.5, 0.36, 0.3]], right: [[1.46, -0.38, 0.31], [-1.5, -0.36, 0.3]] } };
}

function bus(o = {}) {
  const m = new Mesh(), red = paint(o.colour || '#d8372b'), roof = paint('#eef1f5', { shade: 0.22, lift: 0.1, spec: 0.25 }), mats = { body: red, roof, glass: GLASS, trim: TRIM };
  const bp = shape([[-1.56, 0.1], [1.54, 0.1], [1.62, 0.17], [1.635, 0.46], [1.625, 0.955], [1.575, 1.07], [-1.5, 1.08], [-1.6, 0.99], [-1.62, 0.2]], { tags: ['body', 'trim', 'body', 'glass', 'trim', 'roof', 'roof', 'body', 'body'], r: [0.03, 0.03, 0.04, 0.02, 0.04, 0.07, 0.07, 0.05, 0.03] });
  const R = 0.2, tw = 0.09, wv = 0.44 - tw + 0.012, fu = 1.02, ru = -0.92, gk = (p) => 0.14 * ramp(p[1], 0.55, 0.95);
  const b = solid(m, bp, { hw: 0.44, r: (p) => 0.025 + 0.06 * ramp(p[1], 0.15, 0.3), mats });
  for (const s of [-1, 1]) {
    const kerb = s < 0, end = kerb ? 1.18 : 1.31;
    onSide(b, s, shape([[-1.42, 0.55], [end, 0.55], [end, 0.955], [-1.42, 0.955]], { r: 0.04 }).pts, GLASS, 0.004, gk);
    if (!kerb) onSide(b, s, shape([[1.37, 0.47], [1.58, 0.47], [1.58, 0.955], [1.37, 0.955]], { r: 0.03 }).pts, GLASS, 0.004, gk);
    for (let i = 1; i < 6; i++) { const u = -1.42 + (i * 2.73) / 6; onSide(b, s, [[u - 0.028, 0.54], [u + 0.028, 0.54], [u + 0.028, 0.97], [u - 0.028, 0.97]], red, 0.006); }
    if (kerb) for (const [u0, u1] of [[1.24, 1.53], [-0.06, 0.26]]) { const c = (u0 + u1) / 2; onSide(b, s, shape([[u0, 0.17], [u1, 0.17], [u1, 0.955], [u0, 0.955]], { r: 0.02 }).pts, TRIM, 0.008); for (const [p, q] of [[u0 + 0.028, c - 0.01], [c + 0.01, u1 - 0.028]]) onSide(b, s, [[p, 0.2], [q, 0.2], [q, 0.925], [p, 0.925]], GLASS, 0.01, gk); }
    for (const u of [fu, ru]) onSide(b, s, keep(ring(u, R + 0.012, R + 0.04, 26), up(0.11)), WELL, 0.005);
    const g = (a, d) => [Math.min(s * a, s * d), Math.max(s * a, s * d)];
    endPatch(m, bp.pts, true, 0.24, 0.305, ...g(0.2, 0.32), LAMP_HEAD); endPatch(m, bp.pts, true, 0.24, 0.305, ...g(0.325, 0.38), s > 0 ? LAMP_LEFT : LAMP_RIGHT);
    endPatch(m, bp.pts, false, 0.3, 0.52, ...g(0.3, 0.38), LAMP_TAIL); endPatch(m, bp.pts, false, 0.24, 0.295, ...g(0.3, 0.38), s > 0 ? LAMP_LEFT : LAMP_RIGHT);
  }
  solid(m, shape([[-0.95, 1.06], [0.55, 1.06], [0.55, 1.155], [-0.95, 1.155]], { r: 0.035 }), { hw: 0.32, r: (p) => 0.03 * ramp(p[1], 1.07, 1.12), mats: { body: roof } });
  endPatch(m, bp.pts, true, 0.985, 1.025, -0.24, 0.24, { ...paint('#ffb43a', { shade: 0.1 }), lamp: LAMP.window }); plate(m, bp.pts, true, 0.118, 0.158);
  endPatch(m, bp.pts, false, 0.62, 0.93, -0.3, 0.3, GLASS);
  return { body: m, wheel: wheel(R, tw), spots: [[fu, wv, 1], [fu, -wv, 1], [ru, wv, 0], [ru, -wv, 0]], R, front: 1.64, rear: 1.62, hw: 0.44, top: 1.15, heads: [[1.63, 0.28], [1.63, -0.28]], tails: [[-1.62, 0.33], [-1.62, -0.33]], blink: { left: [[1.62, 0.37, 0.28], [-1.62, 0.36, 0.3]], right: [[1.62, -0.37, 0.28], [-1.62, -0.36, 0.3]] } };
}

/** A cyclist, whose legs follow the turn of the pedals. */
function cyclist(o = {}) {
  const frame = paint(o.colour || '#1fa38a', { spec: 0.5 }), jacket = paint(o.jacket || '#e8793a', { spec: 0.1 }), trousers = paint('#33415a', { spec: 0.05 }), skin = paint('#e7b48f', { shade: 0.22, spec: 0.1 }), shoe = paint('#1b2028'), helmet = paint('#f3f5f8', { shade: 0.25, lift: 0.1, spec: 0.6 });
  const R = 0.205, wu = 0.34, bb = [-0.04, 0.17], seat = [-0.17, 0.53], head = [0.21, 0.52], hip = [-0.17, 0.6], shoulder = [0.06, 0.93], hand = [0.25, 0.66];
  const m = new Mesh(), P = ([u, z], v = 0) => [u, v, z];
  limb(m, [P(bb), P(seat)], 0.03, frame, 7); limb(m, [P(bb), P([0.2, 0.47])], 0.035, frame, 7); limb(m, [P([-0.15, 0.47]), P(head)], 0.03, frame, 7);
  for (const v of [-0.035, 0.035]) { limb(m, [[-wu, v, R], [bb[0], v * 0.6, bb[1]]], 0.02, frame, 6); limb(m, [[-wu, v, R], [-0.15, v * 0.6, 0.47]], 0.018, frame, 6); limb(m, [[0.21, v * 0.8, 0.5], [wu, v, R]], 0.022, frame, 6); }
  limb(m, [P(head), [0.235, 0, 0.64]], 0.024, DARK, 6); limb(m, [[0.25, -0.17, 0.65], [0.24, 0, 0.645], [0.25, 0.17, 0.65]], 0.026, DARK, 6);
  solid(m, shape([[-0.27, 0.535], [-0.07, 0.545], [-0.08, 0.575], [-0.26, 0.58]], { r: 0.015 }), { hw: 0.05, r: 0.015, mats: { body: DARK }, segs: 2 });
  solid(m, shape([[-0.27, 0.57], [-0.08, 0.56], [0.06, 0.74], [0.13, 0.9], [0.07, 0.99], [-0.04, 0.96], [-0.2, 0.75]], { r: [0.03, 0.04, 0.06, 0.05, 0.05, 0.06, 0.06] }), { hw: 0.115, r: 0.07, mats: { body: jacket } });
  for (const s of [-1, 1]) { limb(m, [[0.06, s * 0.115, 0.92], [0.13, s * 0.17, 0.78], [0.235, s * 0.165, 0.69]], 0.066, jacket, 8); ball(m, [0.25, s * 0.165, 0.675], [0.035, 0.03, 0.03], skin, 8, 6); }
  limb(m, [[0.09, 0, 0.98], [0.12, 0, 1.03]], 0.07, skin, 8); ball(m, [0.15, 0, 1.09], [0.082, 0.075, 0.09], skin, 14, 10); ball(m, [0.14, 0, 1.105], [0.105, 0.088, 0.098], helmet, 16, 6, 0.1);
  box(m, [-0.37, -0.012, 0.45], [-0.35, 0.012, 0.48], LAMP_TAIL); box(m, [0.27, -0.015, 0.55], [0.29, 0.015, 0.58], LAMP_HEAD);
  const w = new Mesh(); limb(w, [...ring(0, 0, R - 0.018, 22), [R - 0.018, 0]].map(([u, z]) => [u, 0, z]), 0.036, TYRE, 6);
  for (let k = 0; k < 8; k++) { const a = (Math.PI * k) / 4; limb(w, [[0, 0, 0], [Math.cos(a) * (R - 0.03), 0, Math.sin(a) * (R - 0.03)]], 0.008, CHROME, 4); }
  ball(w, [0, 0, 0], [0.025, 0.04, 0.025], CHROME, 8, 6);
  const legs = (turn) => {
    const g = new Mesh();
    for (const s of [-1, 1]) {
      const a = turn + (s > 0 ? 0 : Math.PI), foot = [bb[0] + 0.095 * Math.cos(a), bb[1] - 0.095 * Math.sin(a) + 0.03], d = [foot[0] - hip[0], foot[1] + 0.03 - hip[1]], L = Math.hypot(...d), l1 = 0.27, l2 = 0.27, q = Math.min(L, l1 + l2 - 0.002), c = Math.acos((l1 * l1 + q * q - l2 * l2) / (2 * l1 * q)), b = Math.atan2(d[1], d[0]) + c, knee = [hip[0] + Math.cos(b) * l1, hip[1] + Math.sin(b) * l1];
      limb(g, [[hip[0], s * 0.065, hip[1]], [knee[0], s * 0.085, knee[1]], [foot[0] - 0.01, s * 0.08, foot[1] + 0.03]], 0.078, trousers, 8);
      limb(g, [[foot[0] - 0.03, s * 0.08, foot[1]], [foot[0] + 0.06, s * 0.08, foot[1] - 0.008]], 0.05, shoe, 7); limb(g, [[bb[0], s * 0.045, bb[1]], [foot[0], s * 0.05, foot[1] - 0.03]], 0.016, CHROME, 5);
    }
    return g;
  };
  return { body: m, wheel: w, spots: [[wu, 0, 1], [-wu, 0, 0]], R, front: 0.55, rear: 0.55, hw: 0.2, top: 1.2, legs, heads: [[0.29, 0]], tails: [[-0.37, 0]], blink: { left: [], right: [] } };
}

/** What the driver sees of the car from inside: the dashboard, the wheel, the pillars, the roof and the mirror. */
function cockpit() {
  const m = new Mesh(), dash = paint('#414c5f', { shade: 0.32, lift: 0.14, spec: 0.12, shine: 10 }), deep = paint('#232935', { spec: 0.05 }), cloth = paint('#d7d2c8', { shade: 0.24, lift: 0.1, spec: 0 }), rim = paint('#20262f', { lift: 0.16, spec: 0.35, shine: 18 }), grip = paint('#aab3bf', { spec: 0.4 });
  solid(m, shape([[0.17, 0.3], [0.46, 0.3], [0.47, 0.425], [0.42, 0.452], [0.24, 0.456], [0.175, 0.415]], { r: [0, 0, 0.02, 0.03, 0.04, 0.04] }), { hw: 0.385, r: 0.03, mats: { body: dash } });
  solid(m, shape([[0.19, 0.44], [0.34, 0.44], [0.3, 0.487], [0.215, 0.49]], { r: 0.015 }), { hw: 0.095, vc: 0.17, r: 0.03, mats: { body: tone(dash, -0.12) } });
  box(m, [-0.75, -0.37, 0.26], [0.3, 0.37, 0.3], deep);
  for (const s of [-1, 1]) {
    solid(m, shape([[-0.78, 0.34], [0.43, 0.34], [0.43, 0.452], [-0.78, 0.466]], { r: 0.012 }), { hw: 0.024, vc: s * 0.372, r: 0.015, mats: { body: dash }, segs: 2 });
    limb(m, [[0.43, s * 0.372, 0.445], [0.235, s * 0.352, 0.59], [0.03, s * 0.33, 0.722]], 0.032, cloth, 8);
    limb(m, [[-0.17, s * 0.365, 0.45], [-0.18, s * 0.332, 0.722]], 0.045, cloth, 8);
    solid(m, shape([[0.166, 0.375], [0.178, 0.375], [0.178, 0.415], [0.166, 0.415]], { r: 0.004 }), { hw: 0.05, vc: s * 0.29, r: 0.004, mats: { body: deep }, segs: 1 });
  }
  box(m, [-0.7, -0.335, 0.722], [0.03, 0.335, 0.735], cloth); limb(m, [[0.03, -0.33, 0.727], [0.03, 0.33, 0.727]], 0.013, cloth, 8);
  solid(m, shape([[0.092, 0.676], [0.108, 0.676], [0.102, 0.704], [0.088, 0.704]], { r: 0.005 }), { hw: 0.05, vc: -0.01, r: 0.01, mats: { body: rim }, segs: 2 }); m.quad([0.0895, -0.052, 0.68], [0.0895, 0.032, 0.68], [0.0865, 0.032, 0.7], [0.0865, -0.052, 0.7], [-1, 0, 0.1], GLASS); limb(m, [[0.034, -0.01, 0.727], [0.096, -0.01, 0.7]], 0.007, rim, 6);
  // The screen beside the wheel, with a road on its map.
  const lie = (u, v, z) => [0.146 + (z - 0.4) * 0.12 + u, v, z], pane = (v0, v1, z0, z1, l, q) => m.quad(lie(-l, v0, z0), lie(-l, v1, z0), lie(-l, v1, z1), lie(-l, v0, z1), [-1, 0, 0.12], q), map = two('#a9c79b', '#dcebd0', { spec: 0 }), way = two('#ffffff', '#ffffff', { spec: 0 });
  solid(m, shape([[0.146, 0.392], [0.158, 0.392], [0.168, 0.472], [0.156, 0.472]], { r: 0.004 }), { hw: 0.072, vc: -0.05, r: 0.004, mats: { body: rim }, segs: 1 }); pane(-0.115, 0.015, 0.4, 0.464, 0.002, map); pane(-0.056, -0.044, 0.4, 0.464, 0.003, way); pane(-0.115, 0.015, 0.434, 0.443, 0.003, way); pane(-0.0555, -0.0445, 0.408, 0.42, 0.004, two('#29588e', '#29588e', { spec: 0 }));
  const c = [0.145, 0.17, 0.452], ax = [Math.sin(0.42), 0, Math.cos(0.42)], on = (a, r) => [c[0] + ax[0] * Math.sin(a) * r, c[1] + Math.cos(a) * r, c[2] + ax[2] * Math.sin(a) * r], R = 0.084;
  limb(m, Array.from({ length: 41 }, (_, i) => on((2 * Math.PI * i) / 40, R)), 0.0165, rim, 10);
  for (const a of [0.12, Math.PI - 0.12, -Math.PI / 2]) limb(m, [on(a, 0.02), on(a, R - 0.006)], 0.014, grip, 8);
  puff(m, [c[0] + 0.004, c[1], c[2]], [0.014, 0.03, 0.027], rim, 1, { rough: 0 }); limb(m, [[0.155, 0.17, 0.44], [0.2, 0.17, 0.41]], 0.035, deep, 8);
  return m;
}
/** The body as seen from inside: without the deck that closes it under the windows. */
function openBody(mesh) { const d = mesh.d, out = new Mesh(); for (let i = 0; i < d.length; i += 3 * STRIDE) { const c = [0, 1, 2].map((k) => (d[i + k] + d[i + STRIDE + k] + d[i + 2 * STRIDE + k]) / 3); if (c[0] < 0.415 && c[0] > -0.8 && Math.abs(c[1]) < 0.4 && c[2] > 0.36 && d[i + 5] > 0.6) continue; for (let k = 0; k < 3 * STRIDE; k++) out.d.push(d[i + k]); } return out; }
/** Where the driver's eyes are in the car. */
const EYE = [-0.12, 0.165, 0.618];
