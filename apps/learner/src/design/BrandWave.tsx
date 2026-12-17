// The brand wave (D-131): the soft blue shape with contour lines that the
// app's screens share at their top. It is decoration only, so the logo and
// the texts stand on the background below it, never on it. It fills the
// width of the screen. On a short or a wide screen it takes at most 40 % of
// the height, and loses its top rather than its curve.
import Svg, { ClipPath, Defs, G, Path } from 'react-native-svg';

import { contours } from './contours';

/** The box of the wave, the top of its curve and its lowest point. */
const waveBox = { width: 390, height: 330, highest: 210, lowest: 298 } as const;

/** The lower edge of the wave in its box: three curves from the right side to the left. */
const edgeCurves = [
  [390, 226, 352, 248, 318, 210, 264, 210],
  [264, 210, 196, 210, 166, 298, 96, 298],
  [96, 298, 52, 298, 22, 274, 0, 258],
] as const;

const wave = `M0 0 H390 V226 ${edgeCurves.map(([, , ...points]) => `C${points.join(' ')}`).join(' ')} Z`;

/** Points along the lower edge of the wave in its box, 32 on each curve, to find how low it reaches over a stretch. */
export const waveEdge: readonly (readonly [x: number, y: number])[] = edgeCurves.flatMap(
  ([x0, y0, x1, y1, x2, y2, x3, y3]) =>
    Array.from({ length: 33 }, (_, step) => {
      const t = step / 32;
      const u = 1 - t;
      const along = (a: number, b: number, c: number, d: number) =>
        u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d;
      return [along(x0, x1, x2, x3), along(y0, y1, y2, y3)] as const;
    }),
);

/** The share of the screen's height that the wave takes at most. */
const mostOfHeight = 0.4;
/** The curve always shows whole, with this band of the box above it. */
const aboveCurve = 20;

/** The height of the wave on a screen, and how far down its lowest point reaches, in dp. */
export function waveLayout(width: number, height: number): { height: number; bottom: number } {
  const scale = width / waveBox.width;
  const whole = waveBox.height * scale;
  const curve = (waveBox.height - waveBox.highest + aboveCurve) * scale;
  const shown = Math.max(Math.min(whole, height * mostOfHeight), curve);
  return { height: shown, bottom: shown - (waveBox.height - waveBox.lowest) * scale };
}

export function BrandWave({
  width,
  height,
  colour,
  line,
}: {
  width: number;
  /** The height from waveLayout. Below the whole height, the top of the wave is cut off. */
  height: number;
  colour: string;
  line: string;
}) {
  return (
    <Svg width={width} height={height} viewBox="0 0 390 330" preserveAspectRatio="xMidYMax slice">
      <Defs>
        <ClipPath id="brand-wave">
          <Path d={wave} />
        </ClipPath>
      </Defs>
      <Path d={wave} fill={colour} />
      <G clipPath="url(#brand-wave)">
        <Path d={contours} fill="none" stroke={line} strokeWidth={1.3} />
      </G>
    </Svg>
  );
}
