import Animated, { useAnimatedProps, type SharedValue } from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';

import { brandColours, colours } from '../design/tokens';

import { cardMiddle, cardView } from './LearnerCard';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

/** The ring as new-learner-flow-v2.png draws it: 104 dp wide with a line of 4. */
const drawn = { size: 104, line: 4 } as const;

/** The ring's middle, radius and line, and the soft disc inside it, for a ring `size` wide. */
function ringOf(size: number) {
  const line = (drawn.line * size) / drawn.size;
  const middle = size / 2;
  const radius = middle - line / 2 - size / drawn.size;
  const disc = radius - line / 2 - (3 * size) / drawn.size;
  return { line, middle, radius, disc };
}

/**
 * Where the learner's card stands in a ring `size` wide at `left`, `top`:
 * turned as in the brand mark, its middle in the ring's middle, with its
 * corners just inside the soft disc.
 */
export function cardInRing(left: number, top: number, size: number) {
  const { middle, disc } = ringOf(size);
  const scale = (disc - (size / drawn.size) * 1) / cardMiddle.reach;
  return {
    x: left + middle - (cardMiddle.x - cardView.x) * scale,
    y: top + middle - (cardMiddle.y - cardView.y) * scale,
    width: cardView.width * scale,
  };
}

/**
 * The thin ring round the learner's card beside the titles of S31, which
 * shows how far the learner has come (D-140): a soft disc, a track in the
 * colour of the lines that only separate, and an arc in the accent from the
 * top, clockwise. `filled` runs from 0 to 1, a fifth for each question. The
 * accent stands out from the page by more than 3 to 1, and the row under the
 * button says the same in words, so the ring is not the only sign.
 */
export function CardRing({
  size,
  filled,
  colours: ringColours = {
    disc: brandColours.cardShade,
    track: colours.divider,
    arc: colours.accent,
  },
}: {
  size: number;
  filled: SharedValue<number>;
  /** The soft disc, the track and the arc, which Home draws in the plan's green (S01). */
  colours?: { disc: string; track: string; arc: string };
}) {
  const { line, middle, radius, disc } = ringOf(size);
  const length = 2 * Math.PI * radius;
  const arc = useAnimatedProps(() => ({
    strokeDashoffset: length * (1 - Math.min(1, Math.max(0, filled.get()))),
  }));
  return (
    <Svg
      width={size}
      height={size}
      viewBox={`0 0 ${String(size)} ${String(size)}`}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      testID="card-ring"
    >
      <Circle cx={middle} cy={middle} r={disc} fill={ringColours.disc} />
      <Circle
        cx={middle}
        cy={middle}
        r={radius}
        fill="none"
        stroke={ringColours.track}
        strokeWidth={line}
      />
      <AnimatedCircle
        cx={middle}
        cy={middle}
        r={radius}
        fill="none"
        stroke={ringColours.arc}
        strokeWidth={line}
        strokeLinecap="round"
        strokeDasharray={`${String(length)} ${String(length)}`}
        animatedProps={arc}
        transform={`rotate(-90 ${String(middle)} ${String(middle)})`}
      />
    </Svg>
  );
}
