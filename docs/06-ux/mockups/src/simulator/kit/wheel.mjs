import { box, clamp, disc, mix, smax, smin, ss } from './solid.mjs';
/** An alloy wheel with five double spokes, round the y axis, with its face towards +y. */
export function rim(R = 0.226, spokes = 5, half = 0.1) {
  const S = (2 * Math.PI) / spokes;
  return (x, y, z) => {
    const r = Math.hypot(x, z),
      a = Math.atan2(z, x),
      k = a - S * Math.round(a / S),
      u = r * Math.cos(k),
      v = Math.abs(r * Math.sin(k)),
      dish = half - 0.012 - 0.03 * (1 - ss(0.03, R, r)),
      open = 0.012 + 0.17 * Math.max(u - 0.04, 0);
    const spoke = Math.max(
        smax(
          Math.abs(v - open) - mix(0.017, 0.011, clamp((u - 0.05) / 0.16, 0, 1)),
          Math.abs(y - dish + 0.012) - 0.013,
          0.012,
        ),
        r - R + 0.004,
        0.02 - u,
      ),
      ring = smax(Math.abs(r - R + 0.007) - 0.0075, Math.abs(y) - half + 0.002, 0.006),
      hub = disc(x, y - dish + 0.014, z, 0.058, 0.02, 0.012);
    return smin(smin(spoke, ring, 0.014), hub, 0.02);
  };
}
export const brake = (x, y, z) =>
  Math.min(
    disc(x, y - 0.0, z, 0.155, 0.012, 0.003),
    box(x + 0.115, y - 0.005, z, 0.045, 0.035, 0.075, 0.02),
  );
export const nuts = (x, y, z) => {
  const S = (2 * Math.PI) / 5,
    a = Math.atan2(z, x),
    k = a - S * Math.round(a / S),
    r = Math.hypot(x, z);
  return disc(r * Math.cos(k) - 0.034, y, r * Math.sin(k), 0.0075, 0.075, 0.003);
};
/** The outline of a tyre: [radius, y]. */
export const tyre = (R = 0.34, r = 0.226, w = 0.112) => {
  const p = [
      [r - 0.004, -w * 0.84],
      [r + 0.012, -w * 0.93],
      [mix(r, R, 0.4), -w * 1.0],
      [mix(r, R, 0.68), -w * 0.985],
      [R - 0.018, -w * 0.9],
      [R - 0.006, -w * 0.8],
    ],
    g = [
      [R, -w * 0.62],
      [R, -w * 0.06],
      [R - 0.008, -w * 0.05],
      [R - 0.008, w * 0.05],
      [R, w * 0.06],
      [R, w * 0.62],
    ];
  return [...p, ...g, ...p.map(([a, b]) => [a, -b]).reverse()];
};
