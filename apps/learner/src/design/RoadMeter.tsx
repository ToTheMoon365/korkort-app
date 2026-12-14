import Car from 'lucide-react-native/icons/car';
import { StyleSheet, View } from 'react-native';

import { useLanguage } from '../i18n/LanguageProvider';

import { colours, spacing } from './tokens';

/** The height of the road. */
const roadHeight = 14;
/** The size of the car that marks how far the learner has come. */
const carSize = 32;
/** Enough dashes for the widest screen; the paved part cuts them off. */
const dashes = Array.from({ length: 48 }, (_, index) => index);

/**
 * How far the learner has come, drawn as a road (design language, section
 * 7): the part behind them is asphalt with a yellow centre line, the part
 * ahead is grey, and a car marks the place between. The road fills from the
 * start edge, so it mirrors in Arabic (SWR-APP-060), and the car faces the
 * way that the road fills. It is decoration: the text next to it gives the
 * same facts in words.
 *
 * @param share How far the learner has come, from 0 to 1.
 */
export function RoadMeter({ share }: { share: number }) {
  const { direction } = useLanguage();
  const percent = `${String(Math.round(100 * Math.min(1, Math.max(0, share))))}%` as const;
  return (
    <View
      style={styles.meter}
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      testID="road-meter"
    >
      <View style={styles.road}>
        <View style={[styles.paved, { width: percent }]}>
          <View style={styles.centreLine}>
            {dashes.map((dash) => (
              <View key={dash} style={styles.dash} />
            ))}
          </View>
        </View>
      </View>
      <View
        style={[
          styles.car,
          { start: percent, transform: [{ scaleX: direction === 'rtl' ? -1 : 1 }] },
        ]}
      >
        <Car color={colours.onAccent} size={16} strokeWidth={2.4} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  meter: {
    height: carSize,
    justifyContent: 'center',
    marginHorizontal: carSize / 2,
  },
  road: {
    height: roadHeight,
    borderRadius: roadHeight / 2,
    backgroundColor: colours.divider,
    overflow: 'hidden',
  },
  paved: {
    height: roadHeight,
    justifyContent: 'center',
    overflow: 'hidden',
    backgroundColor: colours.text,
    paddingStart: spacing.s,
  },
  /** Yellow dashes, like the centre line of a road. */
  centreLine: {
    flexDirection: 'row',
    gap: 6,
  },
  dash: {
    width: 8,
    height: 2,
    backgroundColor: colours.signal,
  },
  car: {
    position: 'absolute',
    width: carSize,
    height: carSize,
    marginStart: -carSize / 2,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: carSize / 2,
    borderWidth: 3,
    borderColor: colours.surface,
    backgroundColor: colours.accent,
  },
});
