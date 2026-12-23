import { useTranslation } from 'react-i18next';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { pageMargin, widestDigit } from '../design/tokens';

import { clockOf, formatClock } from './clock';
import { useTimeLeft } from './timeLeft';
import { timeLook } from './timeLook';

/** The size of the time, and the height of the clock, in dp at a fit of 1. */
const fontSize = 28;
const clockHeight = 46;
const lineHeight = 3;

/**
 * The clock of an exam (C16, D-187), which stands in the middle under the bar
 * of S12 and S13 (SWR-APP-016): the time left in minutes and seconds, such as
 * 42:18, between two lines that shorten toward it as the time goes. It is
 * black on white, and its colours warm up more and more as the time runs out,
 * without motion, sound or haptic (SWR-APP-250). A screen reader reads the
 * time in words when the learner moves to it, and does not announce each
 * second.
 *
 * The digits of the typeface differ in width, so each digit sits in a box as
 * wide as the widest one, and the clock stands still while it counts down
 * (ADR-012). The boxes grow with the text size of the phone, and the clock
 * reads from left to right in every language.
 */
export function ExamClock({ startedAt, endsAt }: { startedAt: number; endsAt: number }) {
  const { t } = useTranslation();
  const { fontScale } = useWindowDimensions();
  const fit = useFit();
  const left = useTimeLeft(endsAt);
  const share = Math.min(1, left / (endsAt - startedAt));
  const { ink, mark, ground, track } = timeLook(share);
  const clock = clockOf(left);
  const label = t('exam.remaining', {
    minutes: t('exam.minutes', { count: clock.minutes }),
    seconds: t('exam.seconds', { count: clock.seconds }),
  });
  const digitBox = { width: Math.ceil(widestDigit * fontSize * fit * fontScale) };
  // The clock holds only ASCII digits and a colon. A character's place is its
  // identity: the boxes stay, and only the digits in them change.
  const characters = Array.from(formatClock(clock), (character, place) => ({ character, place }));
  const line = { share, mark, track };
  return (
    <View
      accessible
      accessibilityRole="timer"
      accessibilityLabel={label}
      style={[
        styles.clock,
        {
          minHeight: clockHeight * fit,
          marginHorizontal: pageMargin * fit,
          borderRadius: (clockHeight / 2) * fit,
          paddingHorizontal: 20 * fit,
          gap: 14 * fit,
          backgroundColor: ground,
        },
      ]}
      testID="remaining-time"
    >
      <Line {...line} toward="right" />
      <View style={styles.time} testID="clock">
        {characters.map(({ character, place }) => {
          const separator = character === ':';
          return (
            <AppText
              key={place}
              style={[styles.digit, { color: ink }, !separator && digitBox]}
              testID={separator ? undefined : 'clock-digit'}
            >
              {character}
            </AppText>
          );
        })}
      </View>
      <Line {...line} toward="left" />
    </View>
  );
}

/** A line beside the time, as long as the share of the time left, which shortens toward the time. */
function Line({
  share,
  mark,
  track,
  toward,
}: {
  share: number;
  mark: string;
  track: string;
  /** The side on which the time stands. */
  toward: 'left' | 'right';
}) {
  const fit = useFit();
  const round = { height: lineHeight * fit, borderRadius: (lineHeight / 2) * fit };
  return (
    <View
      style={[
        styles.track,
        round,
        { backgroundColor: track },
        toward === 'right' && styles.towardRight,
      ]}
    >
      <View
        style={[round, { width: `${String(share * 100)}%`, backgroundColor: mark }]}
        testID={`clock-line-${toward}`}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  clock: {
    flexDirection: 'row',
    direction: 'ltr',
    alignItems: 'center',
    boxShadow: '0 1px 2px rgba(30, 42, 59, 0.05), 0 6px 18px rgba(30, 42, 59, 0.07)',
  },
  time: {
    flexDirection: 'row',
  },
  digit: {
    fontSize,
    lineHeight: 34,
    fontWeight: '600',
    textAlign: 'center',
  },
  track: {
    flex: 1,
  },
  towardRight: {
    alignItems: 'flex-end',
  },
});
