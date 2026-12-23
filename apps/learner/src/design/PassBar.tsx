// A bar of a share against the pass mark (SWR-APP-212, D-173), as Här står du
// draws it (C44): the share fills the bar in the green of meaning at or over
// the pass mark's share of the scored questions, and in its orange under it,
// and a tick marks the pass mark, so that where the fill ends against the
// tick shows it without the colour. Under the pass mark, the stretch that is
// missing shows in a pale tone up to the tick, so that the learner sees how
// far it is (SWR-APP-255, D-185). A text beside the bar gives the share and
// the pass mark in words, so screen readers skip the bar.
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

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
  /**
   * How far the bar has run to its share, from 0 to 1, as on the result of an
   * exam (S14). Without it the bar stands still.
   */
  run?: SharedValue<number>;
  testID?: string;
}

/** A share as a whole percentage from 0 to 100. */
function percentOf(share: number): number {
  return Math.min(100, Math.max(0, Math.round(share * 100)));
}

export function PassBar({ share, pass, height = 8, style, run, testID }: PassBarProps) {
  const fit = useFit();
  const bar = height * fit;
  const part = (name: string) => (testID === undefined ? undefined : `${testID}-${name}`);
  return (
    <View
      style={[styles.track, { height: bar, borderRadius: bar / 2 }, style]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      testID={testID}
    >
      {share > 0 && share < pass ? (
        <Gap pass={pass} corner={bar / 2} run={run} testID={part('gap')} />
      ) : null}
      {run === undefined ? (
        <View
          style={[
            styles.fill,
            {
              width: `${String(percentOf(share))}%`,
              borderRadius: bar / 2,
              backgroundColor: (share >= pass ? meaningColours.good : meaningColours.gap).mark,
            },
          ]}
          testID={part('fill')}
        />
      ) : (
        <RunningFill share={share} pass={pass} corner={bar / 2} run={run} testID={part('fill')} />
      )}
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
        testID={part('pass')}
      />
    </View>
  );
}

/** The stretch up to the pass mark, behind the share. On a bar that runs, it comes in as the bar comes to rest. */
function Gap({
  pass,
  corner,
  run,
  testID,
}: {
  pass: number;
  corner: number;
  run: SharedValue<number> | undefined;
  testID: string | undefined;
}) {
  const place = [
    styles.fill,
    styles.gap,
    { width: `${String(percentOf(pass))}%` as const, borderRadius: corner },
  ];
  const coming = useAnimatedStyle(() => ({
    opacity: run === undefined ? 1 : Math.max(0, (run.get() - 0.9) * 10),
  }));
  return run === undefined ? (
    <View style={place} testID={testID} />
  ) : (
    <Animated.View style={[place, coming]} testID={testID} />
  );
}

/** The share on its way: orange up to the tick, and green from it on. */
function RunningFill({
  share,
  pass,
  corner,
  run,
  testID,
}: {
  share: number;
  pass: number;
  corner: number;
  run: SharedValue<number>;
  testID: string | undefined;
}) {
  const { good, gap } = meaningColours;
  const full = percentOf(share);
  const passed = share >= pass;
  const running = useAnimatedStyle(() => {
    const at = run.get();
    return {
      width: `${String(full * at)}%` as const,
      backgroundColor: passed && share * at >= pass ? good.mark : gap.mark,
    };
  });
  return <Animated.View style={[styles.fill, { borderRadius: corner }, running]} testID={testID} />;
}

const styles = StyleSheet.create({
  track: {
    backgroundColor: colours.divider,
  },
  fill: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    start: 0,
  },
  gap: {
    backgroundColor: colours.passGap,
  },
  pass: {
    position: 'absolute',
    backgroundColor: colours.text,
    opacity: 0.55,
  },
});
