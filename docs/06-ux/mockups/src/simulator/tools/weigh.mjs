// Measures what the scenes cost, so that a phone's share can be judged:
//
//   node tools/weigh.mjs <address of the page> [how many times slower than this computer]
//
// For each scene: how long it takes to build, how much is drawn, and how long one picture takes, for
// the processor alone and with the graphics chip. Where the learner can drive, it is measured in the
// middle of that traffic, which is the most there is. Then the window in the card of the page (S34), which
// draws every other picture and only its own part of the screen. Only the processor can be made slower.
import { open } from './chrome.mjs';

const [address, slow = '1'] = process.argv.slice(2);
if (!address) throw new Error('Name the address of the page');
const page = await open(`${address}?ratio=2`, { slow: Number(slow) });
const ms = ([processor, all]) =>
  `${processor.toFixed(1)} ms of the processor, ${all.toFixed(1)} ms in all`;
try {
  await page.js(`window.measured = (step) => {
    const gl = w.r.getContext(), dot = new Uint8Array(4), done = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, dot);
    for (let i = 0; i < 5; i++) step();
    done();
    let processor = 0;
    const t = performance.now();
    for (let i = 0; i < 40; i++) { const a = performance.now(); step(); processor += performance.now() - a; done(); }
    return [processor / 40, (performance.now() - t) / 40];
  }`);
  const card = await page.js(`(() => {
    S.busy = true;
    const it = { scene: S.name, all: measured(() => draw(1 / 30)), drawn: [w.r.info.render.calls, w.r.info.render.triangles] };
    S.busy = false;
    return it;
  })()`);
  console.log(
    `the card  shows ${card.scene}, ${card.drawn[0]} drawings, ${Math.round(card.drawn[1] / 1000)},000 triangles; a picture ${ms(card.all)}, 30 times a second`,
  );
  for (const name of ['rondell', 'dubbel', 'korsning', 'skola', 'danska']) {
    const row = await page.js(`(async () => {
      S.busy = true;
      const from = performance.now();
      await open('${name}');
      const built = performance.now() - from;
      Object.assign(S, { busy: false, away: true, sit: null });
      const time = (view) => {
        start();
        if (sc.flow) {
          DO.try();
          for (let i = 0; i < 300; i++) live.T.step(1 / 60);
        }
        setCam(view);
        return measured(() => tick(1 / 60));
      };
      const above = time('above'), info = w.r.info.render, drawn = [info.calls, info.triangles], seat = time('seat');
      return JSON.stringify({ built, drawn, above, seat, users: (live ? live.T.users : sc.run.T.users).length });
    })()`);
    const { built, drawn, above, seat, users } = JSON.parse(row);
    console.log(
      `${name.padEnd(9)} built in ${(built / 1000).toFixed(1)} s, ${users} road users, ${drawn[0]} drawings, ${Math.round(drawn[1] / 1000)},000 triangles; a picture from above ${ms(above)}; from the seat ${ms(seat)}`,
    );
  }
  if (page.faults.length) throw new Error(page.faults.join('\n'));
} finally {
  await page.close();
}
