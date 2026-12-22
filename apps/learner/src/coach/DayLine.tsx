import { useTranslation } from 'react-i18next';
import { StyleSheet } from 'react-native';

import { daysUntil, weekdayAndDate } from '../dates';
import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { colours, partSizes } from '../design/tokens';
import { useLanguage } from '../i18n/LanguageProvider';

/**
 * The line with the day over the first exchange of a day in the coach (C29,
 * D-179) and over the first conversation of a day in AI-coachen (S45): I dag,
 * I går, or the weekday with the date, such as Måndag 21 december.
 */
export function DayLine({ day, first = false }: { day: string; first?: boolean }) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const fit = useFit();
  const away = daysUntil(day);
  const date = weekdayAndDate(day, language);
  const text =
    away === 0
      ? t('coach.today')
      : away === -1
        ? t('coach.yesterday')
        : date.charAt(0).toUpperCase() + date.slice(1);
  return (
    <AppText
      accessibilityRole="header"
      style={[styles.day, { marginTop: (first ? 14 : 22) * fit }]}
      testID="coach-day"
    >
      {text}
    </AppText>
  );
}

const styles = StyleSheet.create({
  day: {
    textAlign: 'center',
    color: colours.mutedText,
    fontSize: partSizes.source,
    fontWeight: '600',
  },
});
