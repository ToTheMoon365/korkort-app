// Whoever sits behind the wheel, simple enough for many cars. The origin is on the seat's floor point.
import { DIR, Model } from './model.mjs';
import { egg, limb, smax, smin } from './solid.mjs';
const m = new Model('driver');
const head = (x, y, z) =>
    smin(
      egg(x, y, z - 0.76, 0.095, 0.075, 0.12),
      smin(
        egg(x + 0.02, y, z - 0.6, 0.05, 0.05, 0.1),
        egg(x + 0.092 - 0.185, y, z - 0.745, 0.016, 0.011, 0.02),
        0.012,
      ),
      0.03,
    ),
  hair = (x, y, z) =>
    smax(
      egg(x - 0.012 + 0.022, y, z - 0.785, 0.108, 0.088, 0.115),
      Math.min(x - 0.045, 0.83 - z),
      0.012,
    );
const coat = (x, y, z) => {
  const a = Math.abs(y);
  return smin(
    smin(
      egg(x + 0.03, y, z - 0.3, 0.13, 0.19, 0.27),
      limb(x, a, z, [-0.02, 0.06, 0.54], [-0.02, 0.17, 0.48], 0.06, 0.06),
      0.06,
    ),
    smin(
      limb(x, a, z, [-0.01, 0.2, 0.47], [0.13, 0.24, 0.28], 0.055, 0.045),
      limb(x, a, z, [0.13, 0.24, 0.28], [0.34, 0.15, 0.4], 0.045, 0.035),
      0.02,
    ),
    0.03,
  );
};
m.solid('skin', head, { lo: [-0.16, -0.12, 0.45], hi: [0.16, 0.12, 0.92], h: 0.018, error: 0.003 });
m.solid('hair', hair, { lo: [-0.16, -0.13, 0.6], hi: [0.16, 0.13, 0.94], h: 0.018, error: 0.003 });
m.solid('coat', coat, { lo: [-0.25, -0.34, 0.0], hi: [0.45, 0.34, 0.64], h: 0.026, error: 0.005 });
m.solid('skin', (x, y, z) => egg(x - 0.36, Math.abs(y) - 0.145, z - 0.41, 0.045, 0.03, 0.04), {
  lo: [0.28, -0.2, 0.34],
  hi: [0.44, 0.2, 0.48],
  h: 0.014,
  error: 0.003,
});
m.save(DIR, {});
