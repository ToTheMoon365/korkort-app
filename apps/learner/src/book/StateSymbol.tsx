import type { MomentState } from '@teoriproffs/core';
import Lock from 'lucide-react-native/icons/lock';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { useFit } from '../design/fit';
import { Icon } from '../design/Icon';
import { colours } from '../design/tokens';

import { bookColours, stateLooks } from './bookColours';

/** Rounds a coordinate of a path to hundredths. */
function round(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * The path of a sector of a circle that starts at the top and goes
 * clockwise, for a share between 0 and 1, such as half of the circle.
 */
export function sectorPath(centre: number, radius: number, share: number): string {
  const angle = 2 * Math.PI * share - Math.PI / 2;
  const x = centre + radius * Math.cos(angle);
  const y = centre + radius * Math.sin(angle);
  const large = share > 0.5 ? 1 : 0;
  return `M${String(centre)} ${String(centre)}V${String(round(centre - radius))}A${String(round(radius))} ${String(round(radius))} 0 ${String(large)} 1 ${String(round(x))} ${String(round(y))}Z`;
}

/**
 * The symbol of a moment's state (C33, SWR-APP-164): a circle that fills as a
 * ring does, from the top and clockwise, so that its shape tells the state
 * without its colour. A text beside it gives screen readers the word of the
 * state, so they skip the symbol.
 */
export function StateSymbol({ state, size = 24 }: { state: MomentState; size?: number }) {
  const fit = useFit();
  const { mark, fill } = stateLooks[state];
  const centre = size / 2;
  const radius = centre - 1.6;
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      testID={`state-${state.replaceAll(' ', '-')}`}
    >
      <Svg width={size * fit} height={size * fit} viewBox={`0 0 ${String(size)} ${String(size)}`}>
        <Circle
          cx={centre}
          cy={centre}
          r={radius}
          fill={colours.surface}
          stroke={mark}
          strokeWidth={2}
        />
        {fill >= 1 ? (
          <Circle cx={centre} cy={centre} r={radius} fill={mark} />
        ) : fill > 0 ? (
          <Path d={sectorPath(centre, radius, fill)} fill={mark} />
        ) : null}
      </Svg>
    </View>
  );
}

/** The lock of a moment that the learner cannot open yet (SWR-APP-183), where its state would stand. */
export function LockMark({ size = 24 }: { size?: number }) {
  const fit = useFit();
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        styles.lock,
        { width: size * fit, height: size * fit, borderRadius: (size * fit) / 2 },
      ]}
      testID="moment-lock"
    >
      <Icon icon={Lock} colour={colours.border} size={15} />
    </View>
  );
}

const styles = StyleSheet.create({
  lock: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: bookColours.lockRound,
  },
});
