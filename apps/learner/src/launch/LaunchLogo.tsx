// The logo as the launch screen draws it (S29, SWR-APP-150). Every part reads the one clock of
// the launch screen and asks launchMotion.ts how far it has come. The mark and the name are two
// drawings, because the phone draws a drawing again as a whole when one part of it moves.
import { Fragment } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedProps, type SharedValue } from 'react-native-reanimated';
import Svg, { ClipPath, Defs, G, Path } from 'react-native-svg';

import {
  checkUpTo,
  laneUpTo,
  logoBox,
  logoLetters,
  markFoot,
  rightEdgeUpTo,
  roadUpTo,
  type LogoLetter,
} from '../design/logo';
import { logoColours } from '../design/tokens';

import {
  brushAt,
  linesAheadAt,
  paintedAt,
  rightEdgeAt,
  roadAt,
  wingAt,
  type LetterStroke,
} from './launchMotion';

const AnimatedPath = Animated.createAnimatedComponent(Path);

/** The air round the logo in its drawings, so that no edge is cut when the phone rounds a size. */
const air = 4;
const drawnWidth = logoBox.width + 2 * air;
const drawnHeight = logoBox.height + 2 * air;
/** The part of the logo's box that each drawing shows, both as wide as the whole logo. */
const mark = { top: -air, height: markFoot + 2 * air };
const name = { top: 290, height: logoBox.height + air - 290 };

/** The height of the logo at a width. */
export function logoHeight(width: number): number {
  return (width * drawnHeight) / drawnWidth;
}

export function LaunchLogo({ clock, width }: { clock: SharedValue<number>; width: number }) {
  const scale = width / drawnWidth;
  const roadProps = useAnimatedProps(() => ({ d: roadUpTo(roadAt(clock.value)) }));
  const laneProps = useAnimatedProps(() => ({
    d: laneUpTo(roadAt(clock.value), linesAheadAt(clock.value)),
  }));
  const checkProps = useAnimatedProps(() => ({
    d: checkUpTo(wingAt(clock.value), roadAt(clock.value)),
  }));
  const edgeProps = useAnimatedProps(() => ({ d: rightEdgeUpTo(rightEdgeAt(clock.value)) }));
  const drawing = ({ top, height }: typeof mark) => ({
    width,
    height: height * scale,
    viewBox: `${String(-air)} ${String(top)} ${String(drawnWidth)} ${String(height)}`,
    style: { position: 'absolute', left: 0, top: (top + air) * scale } as const,
  });
  return (
    // A logo reads from left to right in every language.
    <View style={{ width, height: logoHeight(width), direction: 'ltr' }}>
      <Svg {...drawing(mark)} testID="launch-mark">
        <AnimatedPath fill={logoColours.green} animatedProps={roadProps} />
        <AnimatedPath fill={logoColours.lines} animatedProps={laneProps} />
        <AnimatedPath fill={logoColours.navy} animatedProps={checkProps} />
        <AnimatedPath fill={logoColours.navy} animatedProps={edgeProps} />
      </Svg>
      <Svg {...drawing(name)} testID="launch-name">
        {logoLetters.map((letter, index) => (
          <PaintedLetter key={letter.outline} letter={letter} index={index} clock={clock} />
        ))}
      </Svg>
    </View>
  );
}

/**
 * A letter of the name, which a brush paints within its outline. When the brush is done, the
 * outline itself takes over, whose edges the phone draws finer than those of a clipped stroke.
 */
function PaintedLetter({
  letter,
  index,
  clock,
}: {
  letter: LogoLetter;
  index: number;
  clock: SharedValue<number>;
}) {
  const colours = logoColours[letter.word];
  const clip = `launch-letter-${String(index)}`;
  const all = letter.strokes.reduce((sum, { length }) => sum + length, 0);
  const doneProps = useAnimatedProps(() => ({
    fillOpacity: paintedAt(clock.value, index) < 1 ? 0 : 1,
  }));
  return (
    <>
      <Defs>
        <ClipPath id={clip}>
          <Path d={letter.outline} />
        </ClipPath>
      </Defs>
      <G clipPath={`url(#${clip})`} clipRule="evenodd">
        {letter.strokes.map(({ d, width, length }, stroke) => {
          const before = letter.strokes
            .slice(0, stroke)
            .reduce((sum, earlier) => sum + earlier.length, 0);
          const way = { index, before, length, all, width };
          return (
            <Fragment key={d}>
              <BrushStroke d={d} way={way} wet colour={colours.wet} clock={clock} />
              <BrushStroke d={d} way={way} wet={false} colour={colours.ink} clock={clock} />
            </Fragment>
          );
        })}
      </G>
      <AnimatedPath
        testID="launch-letter"
        d={letter.outline}
        fill={colours.ink}
        animatedProps={doneProps}
      />
    </>
  );
}

/** A stroke of the brush, which grows along its way: the ink, or the wet tip that runs ahead of it. */
function BrushStroke({
  d,
  way,
  wet,
  colour,
  clock,
}: {
  d: string;
  way: LetterStroke;
  wet: boolean;
  colour: string;
  clock: SharedValue<number>;
}) {
  const strokeProps = useAnimatedProps(() => {
    const painted = brushAt(clock.value, way, wet);
    // Before the brush has set down, its round end would show as a dot.
    const shows = painted > 0 && paintedAt(clock.value, way.index) < 1;
    return { strokeDashoffset: way.length - painted, strokeOpacity: shows ? 1 : 0 };
  });
  return (
    <AnimatedPath
      d={d}
      fill="none"
      stroke={colour}
      strokeWidth={way.width}
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeDasharray={[way.length, 2 * way.length]}
      animatedProps={strokeProps}
    />
  );
}
