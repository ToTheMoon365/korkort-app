import Timer from 'lucide-react-native/icons/timer';
import { useTranslation } from 'react-i18next';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { Icon } from '../design/Icon';
import { meaningColours, widestDigit } from '../design/tokens';

import { clockOf, formatClock } from './clock';
import { examLook } from './examLook';

/** The size of the time under the title of the bar, where a practice session has its tally. */
const fontSize = 13;

/** From how much time left on the time takes the colour of what needs care: 5 minutes (SWR-APP-250). */
const lowMs = 5 * 60_000;

/**
 * The time left of the exam in minutes and seconds (C16), which stands under
 * the title on every screen of an exam (SWR-APP-016), such as 42:18 kvar. In
 * the last 5 minutes it stands in orange beside a clock, without motion,
 * sound or haptic (SWR-APP-250). A screen reader reads it in words when the
 * learner moves to it, and does not announce each second.
 *
 * The digits of the typeface differ in width, so each digit sits in a box as
 * wide as the widest one, and the clock stands still while it counts down
 * (ADR-012). The boxes grow with the text size of the phone, and the clock
 * reads from left to right in every language.
 */
export function RemainingTime({ remainingMs }: { remainingMs: number }) {
  const { t } = useTranslation();
  const { fontScale } = useWindowDimensions();
  const fit = useFit();
  const clock = clockOf(remainingMs);
  const low = remainingMs <= lowMs;
  const { ink, ground } = meaningColours.gap;
  const colour = { color: low ? ink : examLook.ink };
  const label = t('exam.remaining', {
    minutes: t('exam.minutes', { count: clock.minutes }),
    seconds: t('exam.seconds', { count: clock.seconds }),
  });
  const digitBox = { width: Math.ceil(widestDigit * fontSize * fit * fontScale) };
  // The words round the clock, which stand before or after it by language.
  const [before = '', after = ''] = t('exam.during.left', { clock: '|' })
    .split('|')
    .map((word) => word.trim());
  // The clock holds only ASCII digits and a colon. A character's place is its
  // identity: the boxes stay, and only the digits in them change.
  const characters = Array.from(formatClock(clock), (character, place) => ({ character, place }));
  return (
    <View
      accessible
      accessibilityRole="timer"
      accessibilityLabel={label}
      style={[
        styles.time,
        { gap: 4 * fit },
        low && [
          styles.low,
          {
            backgroundColor: ground,
            borderRadius: 10 * fit,
            // The clock's symbol hangs outside the edge of the title.
            marginStart: -7 * fit,
            paddingStart: 7 * fit,
            paddingEnd: 8 * fit,
          },
        ],
      ]}
      testID="remaining-time"
    >
      {low ? <Icon icon={Timer} colour={ink} size={14} strokeWidth={2.4} /> : null}
      {before === '' ? null : <AppText style={[styles.text, colour]}>{before}</AppText>}
      <View style={styles.clock} testID="clock">
        {characters.map(({ character, place }) => {
          const separator = character === ':';
          return (
            <AppText
              key={place}
              style={[styles.text, colour, !separator && digitBox]}
              testID={separator ? undefined : 'clock-digit'}
            >
              {character}
            </AppText>
          );
        })}
      </View>
      {after === '' ? null : <AppText style={[styles.text, colour]}>{after}</AppText>}
    </View>
  );
}

const styles = StyleSheet.create({
  time: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
  },
  // The ground goes a little over and under the line, which keeps its height,
  // so that the title above it does not move.
  low: {
    paddingVertical: 1,
    marginVertical: -1,
  },
  clock: {
    flexDirection: 'row',
    direction: 'ltr',
  },
  text: {
    fontSize,
    lineHeight: 17,
    fontWeight: '600',
    textAlign: 'center',
  },
});
