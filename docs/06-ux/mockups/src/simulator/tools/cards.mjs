// Takes the still pictures of the page (S34): one for each situation, which the window of the card shows
// until the world behind it is built, and the small ones of the ways in, the kinds and the scenes.
//
//   node tools/cards.mjs <address of the page> <folder> [names]
//
// They are 3 times as sharp as their size on an iPhone 15, and lie in cards/.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { POSTS, ROUNDS, SITUATIONS } from '../page/cards.js';
import { open } from './chrome.mjs';

const [address, folder, ...named] = process.argv.slice(2);
if (!folder) throw new Error('Name the address of the page and a folder for the pictures');
mkdirSync(folder, { recursive: true });

const CARD = [353, 180],
  WAY = [171, 106],
  KIND = [56, 56],
  // As large as the newest scene, which may take a whole row.
  OWN = [326, 205],
  ROW = [48, 48];
const see = (eye, at, fov) => ({ eye, at, fov });
const NEAR = {
    order: see([1, -26, 17], [-0.2, -0.6, 0.4], 29),
    stop: see([-3, -15, 7], [1.8, -1.8, 0.4], 27),
  },
  /** The car has stopped just before the child. It needs more of a road with rain or snow. */
  STOPPED = { scene: 'skola', kind: 'stop', from: 20, speed: 30, driver: 'fit' },
  ROOM = { rain: 19, snow: 28 };
/** `t` is how many seconds into the scene, and `route` draws the learner's way on the road. */
const PICTURES = [
  ...SITUATIONS.map((q) => ({ ...q, name: q.id, size: CARD, post: POSTS[q.post || q.scene] })),
  // The end of a round shows a small one of each situation that no card has.
  ...Object.values(ROUNDS)
    .flat()
    .filter((q) => NEAR[q.kind] && !SITUATIONS.includes(q))
    .map((q) => ({
      ...q,
      ...(q.kind === 'stop' && { ...STOPPED, gap: ROOM[q.weather] || 16 }),
      name: q.id,
      size: KIND,
      post: NEAR[q.kind],
    })),
  {
    name: 'ask',
    scene: 'rondell',
    kind: 'explain',
    t: 7.5,
    size: WAY,
    post: see([-10, -44, 22], [0, -5, 0], 31),
  },
  {
    name: 'road',
    scene: 'danska',
    kind: 'explain',
    t: 4,
    size: WAY,
    route: true,
    post: see([-26, -60, 48], [0, -1, 0], 32),
  },
  {
    name: 'kind-order',
    scene: 'korsning',
    kind: 'order',
    size: KIND,
    post: NEAR.order,
  },
  {
    name: 'kind-choice',
    scene: 'rondell',
    kind: 'explain',
    t: 2.9,
    size: KIND,
    post: see([10, -42, 12], [2.6, -24.3, 0], 22),
  },
  { name: 'kind-stop', ...STOPPED, gap: 16, size: KIND, post: NEAR.stop },
  {
    name: 'own-lanes',
    scene: 'dubbel',
    kind: 'explain',
    t: 6,
    size: OWN,
    post: see([-12, -52, 34], [0, -6, 0], 34),
  },
  {
    name: 'own-roundabout',
    scene: 'rondell',
    kind: 'explain',
    t: 7.5,
    size: OWN,
    post: see([-10, -44, 24], [0, -5, 0], 33),
  },
  {
    name: 'own-crossing',
    scene: 'korsning',
    kind: 'order',
    size: OWN,
    post: see([-4, -29, 17], [0.4, 0.8, 0.4], 34),
  },
  {
    name: 'own-street',
    scene: 'skola',
    kind: 'stop',
    from: 3.7,
    size: OWN,
    post: see([-7, -30, 10], [2.8, -6, 0.4], 36),
  },
  {
    name: 'own-night',
    scene: 'rondell',
    kind: 'explain',
    t: 7.5,
    light: 'night',
    size: OWN,
    post: see([-10, -44, 24], [0, -5, 0], 33),
  },
  {
    name: 'own-school',
    scene: 'skola',
    kind: 'stop',
    from: 3.7,
    weather: 'rain',
    size: OWN,
    post: see([-7, -30, 10], [2.8, -6, 0.4], 36),
  },
  {
    name: 'own-road',
    scene: 'danska',
    kind: 'explain',
    t: 4,
    size: OWN,
    post: see([-34, -56, 36], [2, -4, 0], 34),
  },
  {
    name: 'ask-roundabout',
    scene: 'rondell',
    kind: 'explain',
    t: 7.5,
    size: ROW,
    post: see([-8, -40, 24], [0.6, -8, 0], 27),
  },
  {
    name: 'ask-lanes',
    scene: 'dubbel',
    kind: 'explain',
    t: 6,
    size: ROW,
    post: see([-8, -46, 30], [0.6, -10, 0], 27),
  },
  {
    name: 'ask-school',
    scene: 'skola',
    kind: 'stop',
    from: 3.7,
    size: ROW,
    post: see([-7, -32, 11], [2.6, -7, 0.3], 30),
  },
];
const list = PICTURES.filter((q) => !named.length || named.includes(q.name)).sort((a, b) =>
  a.scene < b.scene ? -1 : 1,
);
const page = await open(`${address}?ratio=3`, { width: 412, height: 860, scale: 1 });
try {
  for (const q of list) {
    const url = await page.js(`(async () => {
      const q = ${JSON.stringify(q)}, [W, H] = q.size;
      await ready(q);
      S.busy = true;
      if (q.t) S.t = q.t;
      S.away = true;
      setCam('above');
      draw(0.0001);
      w.size(W, H);
      const { eye, at, fov } = q.post;
      w.cam.clearViewOffset();
      w.cam.near = 0.5;
      w.look(eye, at, fov);
      w.cam.updateMatrixWorld(true);
      w.r.setScissorTest(false);
      w.draw(S.clock + 1);
      const c = document.createElement('canvas'), x = c.getContext('2d', { alpha: false });
      c.width = W * 3; c.height = H * 3;
      x.drawImage(w.r.domElement, 0, 0, c.width, c.height);
      if (q.route) {
        // The way as a map shows it, from the car to where it is going, with a pin at its end.
        const { u } = A.by.you, v = w.cam.position.clone(), p = [];
        for (let s = A.by.you.o.userData.at.s + 3.4; s < u.way.leave + 21; s += 0.5) {
          const o = u.way.at(s);
          v.set(o.x, o.y, 0).project(w.cam);
          p.push([(v.x + 1) / 2 * c.width, (1 - v.y) / 2 * c.height]);
        }
        x.lineJoin = x.lineCap = 'round';
        for (const [wide, colour] of [[19, '#ffffff'], [12, '#2f7be0']]) {
          x.beginPath();
          p.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b)));
          x.lineWidth = wide; x.strokeStyle = colour; x.stroke();
        }
        const [a, b] = p.at(-1), r = 21;
        x.shadowColor = 'rgba(16, 22, 32, .35)'; x.shadowBlur = 9; x.shadowOffsetY = 4;
        x.beginPath(); x.arc(a, b - r * 1.75, r, Math.PI * 0.86, Math.PI * 0.14);
        x.lineTo(a, b); x.closePath();
        x.fillStyle = '#2f7be0'; x.strokeStyle = '#ffffff'; x.lineWidth = 6; x.stroke();
        x.shadowColor = 'transparent'; x.fill();
        x.beginPath(); x.arc(a, b - r * 1.75, r * 0.4, 0, 7); x.fillStyle = '#ffffff'; x.fill();
      }
      const url = c.toDataURL('image/webp', 0.8);
      w.size(innerWidth, innerHeight);
      S.away = false;
      return url;
    })()`);
    const file = Buffer.from(url.split(',')[1], 'base64');
    writeFileSync(join(folder, `${q.name}.webp`), file);
    console.log(`${q.name.padEnd(15)} ${q.size.join(' × ')}, ${Math.round(file.length / 1024)} kB`);
  }
  if (page.faults.length) throw new Error(page.faults.join('\n'));
} finally {
  await page.close();
}
process.exit(0);
