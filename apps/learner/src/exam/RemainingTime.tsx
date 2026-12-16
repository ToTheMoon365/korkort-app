import Clock from 'lucide-react-native/icons/clock';
import { useTranslation } from 'react-i18next';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { AppText } from '../design/AppText';
import { Icon } from '../design/Icon';
import { fontSizes, spacing, widestDigit } from '../design/tokens';

import { clockOf, formatClock } from './clock';

/**
 * The time left of the exam in minutes and seconds, which every exam screen
 * shows (SWR-APP-016). A screen reader reads it in words when the learner
 * moves to it, and does not announce each second.
 *
 * The digits of the typeface differ in width, so each digit sits in a box as
 * wide as the widest one, and the clock stands still while it counts down
 * (ADR-012). The boxes grow with the text size of the phone, and the clock
 * reads from left to right in every language.
 */
export function RemainingTime({ remainingMs }: { remainingMs: number }) {
  const { t } = useTranslation();
  const { fontScale } = useWindowDimensions();
  const clock = clockOf(remainingMs);
  const label = t('exam.remaining', {
    minutes: t('exam.minutes', { count: clock.minutes }),
    seconds: t('exam.seconds', { count: clock.seconds }),
  });
  const digitBox = { width: Math.ceil(widestDigit * fontSizes.body * fontScale) };
  // The clock holds only ASCII digits and a colon. A character's place is its
  // identity: the boxes stay, and only the digits in them change.
  const characters = Array.from(formatClock(clock), (character, place) => ({ character, place }));
  return (
    <View
      accessible
      accessibilityRole="timer"
      accessibilityLabel={label}
      style={styles.time}
      testID="remaining-time"
    >
      <Icon icon={Clock} />
      <View style={styles.clock} testID="clock">
        {characters.map(({ character, place }) => {
          const separator = character === ':';
          return (
            <AppText
              key={place}
              style={[styles.character, !separator && digitBox]}
              testID={separator ? undefined : 'clock-digit'}
            >
              {character}
            </AppText>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  time: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  clock: {
    flexDirection: 'row',
    direction: 'ltr',
  },
  character: {
    fontWeight: '600',
    textAlign: 'center',
  },
});
