// A bar of a share against the pass mark (SWR-APP-212, D-173), as Här står du
// draws it (C44): the share fills the bar in the green of meaning at or over
// the pass mark's share of the scored questions, and in its orange under it,
// and a tick marks the pass mark, so that where the fill ends against the
// tick shows it without the colour. A text beside the bar gives the share and
// the pass mark in words, so screen readers skip the bar.
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { useFit } from './fit';
import { colours, meaningColours } from './tokens';

interface PassBarProps {
  /** The share, from 0 to 1. */
  share: number;
  /** The pass mark's share of the scored questions, from 0 to 1. */
  pass: number;
  /** The height of the bar in dp at a fit of 1: 6 in a sheet, 8 on a page. */
  height?: number;
  /** The room round the bar, which its tick reaches into by half its height. */
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/** A share as a whole percentage from 0 to 100. */
function percentOf(share: number): number {
  return Math.min(100, Math.max(0, Math.round(share * 100)));
}

export function PassBar({ share, pass, height = 8, style, testID }: PassBarProps) {
  const fit = useFit();
  const bar = height * fit;
  const look = share >= pass ? meaningColours.good : meaningColours.gap;
  return (
    <View
      style={[styles.track, { height: bar, borderRadius: bar / 2 }, style]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      testID={testID}
    >
      <View
        style={[
          styles.fill,
          {
            width: `${String(percentOf(share))}%`,
            borderRadius: bar / 2,
            backgroundColor: look.mark,
          },
        ]}
        testID={testID === undefined ? undefined : `${testID}-fill`}
      />
      <View
        style={[
          styles.pass,
          {
            start: `${String(percentOf(pass))}%`,
            top: -bar / 2,
            width: 2 * fit,
            height: 2 * bar,
            marginStart: -fit,
          },
        ]}
        testID={testID === undefined ? undefined : `${testID}-pass`}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    backgroundColor: colours.divider,
  },
  fill: {
    height: '100%',
  },
  pass: {
    position: 'absolute',
    backgroundColor: colours.text,
    opacity: 0.55,
  },
});
