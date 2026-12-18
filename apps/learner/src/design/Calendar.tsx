import * as Haptics from 'expo-haptics';
import type { LucideIcon } from 'lucide-react-native';
import ChevronLeft from 'lucide-react-native/icons/chevron-left';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { dateOf, dayNumbers, localDay, monthName, weekdayLetters, writtenDate } from '../dates';
import { useLanguage } from '../i18n/LanguageProvider';

import { AppText } from './AppText';
import { useFit } from './fit';
import { Icon } from './Icon';
import { colours, minTouchSize, spacing } from './tokens';

/** How many months after the first one the calendar shows: a test is booked a year ahead at most. */
const monthsAhead = 12;
/** The weeks that every month gets, so that the calendar keeps its height from month to month. */
const weeks = 6;
/** The space round a day's circle in its cell. */
const ring = spacing.xs;
/** The grid reaches this far into the page margin, so that a day is a full touch target on a phone of 360 dp. */
const gridSide = spacing.m - spacing.xs;
/** How long a new month fades in. */
const monthFade = 160;

/**
 * The days of a month in the weeks of the calendar, from Monday: the day of
 * each cell, such as 2027-03-14, or an empty string before the first and
 * after the last.
 */
function cellsOf(year: number, month: number): string[] {
  // getDay() counts from Sunday; the weeks of Sweden start on Monday.
  const before = (new Date(year, month, 1).getDay() + 6) % 7;
  const length = new Date(year, month + 1, 0).getDate();
  return Array.from({ length: weeks * 7 }, (_, cell) => {
    const date = cell - before + 1;
    return date >= 1 && date <= length ? dateOf(new Date(year, month, date)) : '';
  });
}

/**
 * The app's own calendar (C32), for the day of the test (SWR-APP-049): one
 * month at a time, from Monday, with the month and the arrows to the month
 * before and after above it. Days before `first` and more than a year after
 * it cannot be chosen. Today has a ring, and the chosen day is filled in the
 * accent. A tap chooses a day at once, with a light tick of the phone. A new
 * month fades in, and with reduced motion it only changes.
 */
export function Calendar({
  day,
  first,
  onDay,
}: {
  /** The chosen day, such as 2027-03-14, or an empty string. */
  day: string;
  /** The first day that can be chosen, today. */
  first: string;
  onDay: (day: string) => void;
}) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const fit = useFit();
  const firstDate = localDay(first);
  const least = firstDate.getFullYear() * 12 + firstDate.getMonth();
  const most = least + monthsAhead;
  const opening = localDay(day === '' ? first : day);
  const [shown, setShown] = useState(() =>
    Math.min(most, Math.max(least, opening.getFullYear() * 12 + opening.getMonth())),
  );
  const year = Math.floor(shown / 12);
  const month = shown % 12;
  const last = dateOf(new Date(Math.floor(most / 12), (most % 12) + 1, 0));
  const numberOf = dayNumbers(language);
  const cells = cellsOf(year, month);
  const mark = (minTouchSize - ring) * fit;

  return (
    <View>
      <View style={[styles.header, { marginTop: spacing.m * fit, gap: spacing.xs * fit }]}>
        <MonthArrow
          icon={ChevronLeft}
          label={t('calendar.previous')}
          disabled={shown <= least}
          onPress={() => {
            setShown(shown - 1);
          }}
          testID="calendar-previous"
        />
        <AppText
          variant="label"
          style={styles.month}
          accessibilityRole="header"
          accessibilityLiveRegion="polite"
          testID="calendar-month"
        >
          {monthName(year, month, language)}
        </AppText>
        <MonthArrow
          icon={ChevronRight}
          label={t('calendar.next')}
          disabled={shown >= most}
          onPress={() => {
            setShown(shown + 1);
          }}
          testID="calendar-next"
        />
      </View>
      <View style={{ marginHorizontal: -gridSide * fit, marginTop: spacing.s * fit }}>
        {/* The days' buttons say their whole date, so screen readers skip the letters of the week. */}
        <View
          style={styles.row}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          {weekdayLetters(language).map((letter, column) => (
            <AppText key={column} variant="muted" style={styles.weekday}>
              {letter}
            </AppText>
          ))}
        </View>
        <Animated.View key={shown} entering={FadeIn.duration(monthFade)}>
          {Array.from({ length: weeks }, (_, week) => (
            <View key={week} style={styles.row}>
              {cells.slice(week * 7, week * 7 + 7).map((cell, column) => {
                if (cell === '') {
                  return (
                    <View key={column} style={[styles.cell, { minHeight: minTouchSize * fit }]} />
                  );
                }
                const chosen = cell === day;
                const closed = cell < first || cell > last;
                return (
                  <Pressable
                    key={column}
                    accessibilityRole="button"
                    accessibilityLabel={writtenDate(cell, language)}
                    accessibilityState={{ selected: chosen, disabled: closed }}
                    disabled={closed}
                    onPress={() => {
                      void Haptics.selectionAsync();
                      onDay(cell);
                    }}
                    style={[styles.cell, { minHeight: minTouchSize * fit }]}
                    testID={`calendar-${cell}`}
                  >
                    {({ pressed }) => (
                      <View
                        style={[
                          styles.mark,
                          { minWidth: mark, minHeight: mark, borderRadius: mark / 2 },
                          cell === first && styles.today,
                          pressed && styles.pressed,
                          chosen && styles.chosen,
                        ]}
                      >
                        <AppText
                          variant={chosen ? 'label' : 'body'}
                          style={[chosen && styles.onAccent, closed && styles.closed]}
                        >
                          {numberOf(cell)}
                        </AppText>
                      </View>
                    )}
                  </Pressable>
                );
              })}
            </View>
          ))}
        </Animated.View>
      </View>
    </View>
  );
}

/** A round button to the month before or after, which points the way of reading. */
function MonthArrow({
  icon,
  label,
  disabled,
  onPress,
  testID,
}: {
  icon: LucideIcon;
  label: string;
  disabled: boolean;
  onPress: () => void;
  testID: string;
}) {
  const fit = useFit();
  const size = minTouchSize * fit;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.arrow,
        { width: size, height: size, borderRadius: size / 2 },
        pressed && styles.pressed,
        disabled && styles.off,
      ]}
      testID={testID}
    >
      <Icon icon={icon} directional colour={disabled ? colours.mutedText : colours.accent} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  month: {
    flex: 1,
    textAlign: 'center',
  },
  row: {
    flexDirection: 'row',
  },
  weekday: {
    flex: 1,
    textAlign: 'center',
  },
  cell: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Every mark has a fill from the start, the sheet's own colour but on the
  // chosen and the pressed day: Android draws square a round fill that a view
  // gets after it has been drawn.
  mark: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colours.background,
  },
  today: {
    borderWidth: 1.5,
    borderColor: colours.accent,
  },
  pressed: {
    backgroundColor: colours.pressed,
  },
  chosen: {
    backgroundColor: colours.accent,
  },
  onAccent: {
    color: colours.onAccent,
  },
  closed: {
    color: colours.mutedText,
    opacity: 0.45,
  },
  // The arrow's fill too is there from the start, for its round press (see mark).
  arrow: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colours.background,
  },
  off: {
    opacity: 0.4,
  },
});
