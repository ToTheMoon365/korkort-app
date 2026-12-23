import Calendar from 'lucide-react-native/icons/calendar';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { dateOf, writtenDate } from '../dates';
import { AppText } from '../design/AppText';
import { Calendar as MonthCalendar } from '../design/Calendar';
import { Checkbox } from '../design/Checkbox';
import { useFit } from '../design/fit';
import { Icon } from '../design/Icon';
import { Pressable } from '../design/Pressable';
import { Sheet } from '../design/Sheet';
import { fieldHeight } from '../design/TextField';
import { colours, radius, spacing } from '../design/tokens';
import { useLanguage } from '../i18n/LanguageProvider';

/**
 * The test question of S31 (D-140, D-141, SWR-APP-049): the field Provdag,
 * which opens the app's own calendar in a sheet, from today on, the same on
 * Android and iOS; and the checkbox for a learner who has not booked the test
 * yet, which empties the field and turns it off. A tap on a day chooses it at
 * once, so that the field and the card behind the sheet show it, and Klar
 * closes the sheet.
 */
export function TestDay({
  day,
  notBooked,
  onDay,
  onNotBooked,
}: {
  /** The chosen day, such as 2027-03-14, or an empty string. */
  day: string;
  notBooked: boolean;
  onDay: (day: string) => void;
  onNotBooked: (notBooked: boolean) => void;
}) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const fit = useFit();
  // Whether the calendar's sheet is open.
  const [picking, setPicking] = useState(false);
  const label = t('newLearner.testLabel');
  const shown = notBooked || day === '' ? t('newLearner.testHint') : writtenDate(day, language);
  const close = () => {
    setPicking(false);
  };

  return (
    <View>
      <View style={{ gap: spacing.s * fit }}>
        <AppText variant="label">{label}</AppText>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${label}, ${shown}`}
          accessibilityState={{ disabled: notBooked }}
          disabled={notBooked}
          onPress={() => {
            setPicking(true);
          }}
          style={({ pressed }) => [
            styles.field,
            {
              minHeight: fieldHeight * fit,
              paddingHorizontal: spacing.m * fit,
              borderRadius: radius * fit,
              gap: spacing.s * fit,
            },
            notBooked && styles.off,
            pressed && styles.pressed,
          ]}
          testID="test-day"
        >
          <AppText style={[styles.value, (notBooked || day === '') && styles.hint]}>
            {shown}
          </AppText>
          <Icon icon={Calendar} colour={notBooked ? colours.mutedText : colours.accent} />
        </Pressable>
      </View>
      <View style={{ marginTop: spacing.m * fit }}>
        <Checkbox
          label={t('newLearner.notBooked')}
          checked={notBooked}
          onPress={() => {
            onNotBooked(!notBooked);
          }}
          testID="test-not-booked"
        />
      </View>
      <Sheet
        open={picking}
        onClose={close}
        title={label}
        action={{ label: t('newLearner.testDone'), onPress: close, testID: 'test-day-done' }}
        testID="test-day-sheet"
      >
        <MonthCalendar day={day} first={dateOf(new Date())} onDay={onDay} />
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colours.border,
    backgroundColor: colours.surface,
  },
  off: {
    borderColor: colours.divider,
    backgroundColor: colours.pressed,
  },
  pressed: {
    backgroundColor: colours.pressed,
  },
  value: {
    flex: 1,
  },
  hint: {
    color: colours.mutedText,
  },
});
