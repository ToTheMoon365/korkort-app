import { View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { useFit } from '../design/fit';
import { colours, meaningColours } from '../design/tokens';

/**
 * The symbol beside the word of an exam's result (SWR-APP-251): a check in
 * green for Godkänd and a cross in orange for Underkänd, so that the colour
 * is never the only sign. The word beside it says the same, so screen readers
 * skip it.
 */
export function VerdictMark({ passed, size }: { passed: boolean; size: number }) {
  const fit = useFit();
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      testID={passed ? 'verdict-passed' : 'verdict-failed'}
    >
      <Svg width={size * fit} height={size * fit} viewBox="0 0 24 24">
        <Circle
          cx={12}
          cy={12}
          r={12}
          fill={(passed ? meaningColours.good : meaningColours.gap).mark}
        />
        <Path
          d={passed ? 'M7 12.3l3.4 3.4L17.2 9' : 'M8.2 8.2l7.6 7.6M15.8 8.2l-7.6 7.6'}
          fill="none"
          stroke={colours.surface}
          strokeWidth={size < 20 ? 2.6 : 2.3}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    </View>
  );
}
