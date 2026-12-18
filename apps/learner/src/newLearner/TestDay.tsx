import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import Calendar from 'lucide-react-native/icons/calendar';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal, Platform, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { dateOf, localDay, writtenDate } from '../dates';
import { AppText } from '../design/AppText';
import { Button } from '../design/Button';
import { Checkbox } from '../design/Checkbox';
import { useFit } from '../design/fit';
import { Icon } from '../design/Icon';
import { fieldHeight } from '../design/TextField';
import { colours, radius, spacing } from '../design/tokens';
import { useLanguage } from '../i18n/LanguageProvider';

/** Today at midnight, the first day that a test can be on. */
function today(): Date {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

/**
 * The test question of S31 (D-140, SWR-APP-049): the field Provdag, which
 * opens the phone's own date picker, the date dialog on Android and the
 * calendar on iOS, from today on; and the checkbox for a learner who has not
 * booked the test yet, which empties the field and turns it off, as
 * new-learner-flow-v2.png draws it.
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
  const insets = useSafeAreaInsets();
  // The calendar on iOS, in a sheet, and the day that it shows.
  const [picking, setPicking] = useState(false);
  const [draft, setDraft] = useState(today);
  const label = t('newLearner.testLabel');
  const shown = notBooked || day === '' ? t('newLearner.testHint') : writtenDate(day, language);

  const open = () => {
    const first = today();
    const value = day === '' ? first : localDay(day);
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({
        value,
        mode: 'date',
        minimumDate: first,
        onValueChange: (_, date) => {
          onDay(dateOf(date));
        },
      });
      return;
    }
    setDraft(value);
    setPicking(true);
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
          onPress={open}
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
      {Platform.OS === 'ios' ? (
        <Modal
          visible={picking}
          transparent
          animationType="fade"
          onRequestClose={() => {
            setPicking(false);
          }}
        >
          <Pressable
            style={styles.scrim}
            accessibilityRole="button"
            accessibilityLabel={t('newLearner.testClose')}
            onPress={() => {
              setPicking(false);
            }}
          />
          <View
            style={[
              styles.sheet,
              {
                gap: spacing.m * fit,
                padding: spacing.m * fit,
                paddingBottom: insets.bottom + spacing.m * fit,
                borderTopLeftRadius: radius * fit,
                borderTopRightRadius: radius * fit,
              },
            ]}
          >
            <DateTimePicker
              value={draft}
              mode="date"
              display="inline"
              minimumDate={today()}
              locale={language}
              accentColor={colours.accent}
              onValueChange={(_, date) => {
                setDraft(date);
              }}
              testID="test-day-calendar"
            />
            <Button
              label={t('newLearner.testDone')}
              onPress={() => {
                onDay(dateOf(draft));
                setPicking(false);
              }}
            />
          </View>
        </Modal>
      ) : null}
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
  scrim: {
    flex: 1,
    backgroundColor: colours.overlay,
  },
  sheet: {
    backgroundColor: colours.surface,
  },
});
