// The blue field that the head of Home (C36) and the head of Framsteg (C57)
// share, as heads.js and progress.js in docs/06-ux/mockups/src/home draw it:
// the blue of the brand's wave with one arc that rises to the end side, its
// contour lines, the slim bar that it flattens into as the page scrolls, and
// the ring of the learner's card on the arc's edge.
import { StyleSheet } from 'react-native';
import Animated from 'react-native-reanimated';
import Svg, { ClipPath, Defs, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { contours } from '../design/contours';
import { brandColours, colours, meaningColours } from '../design/tokens';

import { pointOn, type Curve } from './road';

const AnimatedPath = Animated.createAnimatedComponent(Path);

/**
 * The colours of the head: the wave's blue and its contour lines (D-131), the
 * blue ink of the lines under the greeting, 5.3 to 1 on the blue, and the
 * ring's track. Dark text has 6.6 to 1 on the blue.
 */
export const headColours = {
  field: brandColours.wave,
  line: brandColours.contour,
  ink: '#1b3a60',
  track: '#d6e4f4',
} as const;

/** The green of the ring's arc, and of the pass mark once the likely score has passed it. */
export const ringGreen = meaningColours.good.mark;

/**
 * The measures of the head in dp at a fit of 1, from heads.js: the arc's ends
 * and control points over the head's foot, where the page's cards begin; the
 * bar's edge, from its end side to its start side, and its least height; the
 * ring's middle from the end side, at rest and in the bar; and the collar and
 * the ring, at rest and in the bar.
 */
export const headMeasures = {
  arc: [104, 94, 24, 22],
  bar: [0, 1, 3.5, 4],
  barHeight: 52,
  ringFromEnd: 71,
  barRingFromEnd: 88,
  collar: 102,
  barCollar: 40,
  ring: 92,
} as const;

/** The arc's edge at rest in a head `width` wide and `height` tall, from the end side to the start side, as drawn left to right. */
export function arcOf(width: number, height: number, fit: number): Curve {
  const [end, endControl, startControl, start] = headMeasures.arc;
  return [
    [width, height - end * fit],
    [(width * 296) / 393, height - endControl * fit],
    [(width * 168) / 393, height - startControl * fit],
    [0, height - start * fit],
  ];
}

/** The bar's edge, `bottom` dp from the top of the screen at its end side and a little lower at its start side. */
export function barOf(width: number, bottom: number, fit: number): Curve {
  const [end, endControl, startControl, start] = headMeasures.bar;
  return [
    [width, bottom + end * fit],
    [(width * 296) / 393, bottom + endControl * fit],
    [(width * 168) / 393, bottom + startControl * fit],
    [0, bottom + start * fit],
  ];
}

/** The y of the arc at `x`, where the arc only falls from the end side to the start side. */
export function arcAt(curve: Curve, x: number): number {
  let low = 0;
  let high = 1;
  for (let step = 0; step < 32; step += 1) {
    const middle = (low + high) / 2;
    if (pointOn(curve, middle)[0] > x) low = middle;
    else high = middle;
  }
  return pointOn(curve, (low + high) / 2)[1];
}

/** How far the head has shrunk, from 0 at rest to 1 as a bar, after `scroll` dp of the `collapse` that it takes. */
export function shrunk(scroll: number, collapse: number): number {
  'worklet';
  return Math.min(1, Math.max(0, scroll / collapse));
}

/** The blue field down to the edge between the arc at rest and the bar, at `at` from 0 to 1. */
export function fieldAt(at: number, width: number, rest: Curve, bar: Curve): string {
  'worklet';
  const y = (index: 0 | 1 | 2 | 3) => rest[index][1] + (bar[index][1] - rest[index][1]) * at;
  return (
    `M0 0H${String(width)}V${String(y(0))}` +
    `C${String(rest[1][0])} ${String(y(1))} ${String(rest[2][0])} ${String(y(2))} 0 ${String(y(3))}Z`
  );
}

/**
 * The band between the edge at `at` and the edge at rest, which the contour
 * lines would still fill while they fade out, since they keep the field at
 * rest. It takes the page's colour there.
 */
export function bandAt(at: number, width: number, rest: Curve, bar: Curve): string {
  'worklet';
  const y = (index: 0 | 1 | 2 | 3) => rest[index][1] + (bar[index][1] - rest[index][1]) * at;
  const x1 = String(rest[1][0]);
  const x2 = String(rest[2][0]);
  return (
    `M0 ${String(y(3))}C${x2} ${String(y(2))} ${x1} ${String(y(1))} ${String(width)} ${String(y(0))}` +
    `V${String(rest[0][1])}C${x1} ${String(rest[1][1])} ${x2} ${String(rest[2][1])} 0 ${String(rest[3][1])}Z`
  );
}

/**
 * The wave's contour lines, drawn in a box of 390 by 330, moved down by
 * `shift` and scaled by `scale` into the field's own space. Their clip and
 * their fade then lie in the same space as the lines on every platform.
 */
function linesIn(scale: number, shift: number): string {
  let index = 0;
  return contours.replace(/-?\d+(?:\.\d+)?/gu, (value) => {
    const moved = Number(value) * scale + (index % 2 === 0 ? 0 : shift);
    index += 1;
    return String(Math.round(moved * 10) / 10);
  });
}

/**
 * The blue field down to its edge. Mirrored when the interface reads from
 * right to left, so that the arc rises to the ring.
 */
export function HeadField({
  width,
  height,
  mirrored,
  fieldProps,
}: {
  width: number;
  height: number;
  mirrored: boolean;
  fieldProps: Partial<{ d: string }>;
}) {
  return (
    <Svg
      width={width}
      height={height}
      style={[styles.field, mirrored && styles.mirrored]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
    >
      <AnimatedPath animatedProps={fieldProps} fill={headColours.field} />
    </Svg>
  );
}

/**
 * The wave's contour lines on the field at rest, as the sign-in's wave draws
 * them (BrandWave): inside the field, and calm behind the words, where the
 * field's blue lies over them and gives way towards the end side.
 */
export function HeadLines({
  width,
  height,
  top,
  fit,
  mirrored,
  field,
  bandProps,
}: {
  width: number;
  height: number;
  top: number;
  fit: number;
  mirrored: boolean;
  /** The field at rest, which the lines stay inside. */
  field: string;
  /** The band that the field has left as it shrinks, in the page's colour. */
  bandProps: Partial<{ d: string }>;
}) {
  // The contour lines lie as the sheets draw them under a status bar of 26 dp.
  const lines = linesIn(width / 393, top - 26 * fit);
  return (
    <Svg
      width={width}
      height={height}
      style={mirrored && styles.mirrored}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
    >
      <Defs>
        <ClipPath id="headLinesField">
          <Path d={field} />
        </ClipPath>
        <LinearGradient id="headLinesCalm" x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0.34" stopColor={headColours.field} stopOpacity={1} />
          <Stop offset="0.66" stopColor={headColours.field} stopOpacity={0} />
        </LinearGradient>
      </Defs>
      <G clipPath="url(#headLinesField)">
        <Path d={lines} fill="none" stroke={headColours.line} strokeWidth={1.3} />
        <Rect width={width} height={height} fill="url(#headLinesCalm)" />
      </G>
      <AnimatedPath animatedProps={bandProps} fill={colours.background} />
    </Svg>
  );
}

/** The white collar round the ring, on the arc's edge. */
export const collarStyle = {
  position: 'absolute',
  alignItems: 'center',
  justifyContent: 'center',
  backgroundColor: colours.surface,
  boxShadow: '0 1px 2px rgba(30, 42, 59, 0.08), 0 8px 20px rgba(30, 42, 59, 0.12)',
} as const;

const styles = StyleSheet.create({
  field: {
    position: 'absolute',
    top: 0,
    start: 0,
  },
  mirrored: {
    transform: [{ scaleX: -1 }],
  },
});
