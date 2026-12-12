import {
  answerEvents,
  publishedQuestions,
  queueReport,
  submittedExamIds,
  type InstalledRelease,
} from '@kortklar/local-store';
import { getRandomBytes } from 'expo-crypto';
import Minus from 'lucide-react-native/icons/minus';
import Plus from 'lucide-react-native/icons/plus';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { AppText } from '../design/AppText';
import { BackButton } from '../design/BackButton';
import { Button } from '../design/Button';
import { Icon } from '../design/Icon';
import { Screen } from '../design/Screen';
import { colours, fontSizes, minTouchSize, radius, spacing } from '../design/tokens';
import { useStudyPackage } from '../practice/useStudyPackage';
import { readinessOn } from '../progress/summary';
import { useStore } from '../store/StoreProvider';

const idBytes = 10;

/** A date such as 2027-03-31, in the device's time zone. */
function dateOf(time: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${String(time.getFullYear())}-${pad(time.getMonth() + 1)}-${pad(time.getDate())}`;
}

/** Whether the text is a real date such as 2027-03-31, today or earlier. */
export function isTestDate(text: string, today: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const time = new Date(`${text}T12:00:00`);
  return !Number.isNaN(time.getTime()) && dateOf(time) === text && text <= today;
}

/**
 * The report of an official theory test (SWR-APP-056): the date, the licence
 * category of the package, the attempt number and the result. The report
 * carries the readiness estimate at the end of the test date, and it waits on
 * the device until the next sync sends it (SWR-APP-054).
 */
export function ResultReportScreen() {
  const { t } = useTranslation();
  const release = useStudyPackage();
  if (release === undefined) {
    return (
      <Screen>
        <BackButton label={t('common.back')} />
        <AppText style={styles.message}>{t('start.noContent')}</AppText>
      </Screen>
    );
  }
  return <ResultForm release={release} />;
}

function ResultForm({ release }: { release: InstalledRelease }) {
  const { t } = useTranslation();
  const db = useStore();
  const [today] = useState(() => dateOf(new Date()));
  const [testDate, setTestDate] = useState(today);
  const [attempt, setAttempt] = useState(1);
  const [passed, setPassed] = useState<boolean>();
  const [sent, setSent] = useState(false);
  const validDate = isTestDate(testDate, today);
  const { licenceCategory } = release.definition;

  if (sent) {
    return (
      <Screen>
        <BackButton label={t('common.back')} />
        <AppText accessibilityRole="header" accessibilityLiveRegion="polite" style={styles.message}>
          {t('resultReport.sent')}
        </AppText>
      </Screen>
    );
  }

  function send() {
    if (passed === undefined || !validDate) return;
    const readiness = readinessOn(
      {
        questions: publishedQuestions(db, release.package),
        events: answerEvents(db, release.package),
        examSessionIds: submittedExamIds(db, release.package),
        format: release.definition.examFormat,
      },
      new Date(`${testDate}T23:59:59.999`).getTime(),
    );
    queueReport(
      db,
      {
        kind: 'official-result',
        report: { testDate, licenceCategory, attempt, passed, readiness },
      },
      { now: Date.now(), random: getRandomBytes(idBytes) },
    );
    setSent(true);
  }

  return (
    <Screen>
      <BackButton label={t('common.back')} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <AppText variant="title" accessibilityRole="header">
          {t('resultReport.title')}
        </AppText>
        <AppText>{t('resultReport.intro')}</AppText>
        <AppText style={styles.label}>{t('resultReport.date')}</AppText>
        <TextInput
          accessibilityLabel={t('resultReport.date')}
          value={testDate}
          onChangeText={setTestDate}
          inputMode="numeric"
          maxLength={10}
          style={styles.input}
          testID="test-date"
        />
        {!validDate && (
          <AppText accessibilityLiveRegion="polite" style={styles.error}>
            {t('resultReport.invalidDate')}
          </AppText>
        )}
        <AppText>{t('resultReport.category', { category: licenceCategory })}</AppText>
        <View style={styles.row}>
          <StepButton
            label={t('resultReport.attemptDown')}
            icon={Minus}
            disabled={attempt <= 1}
            onPress={() => {
              setAttempt(attempt - 1);
            }}
          />
          <AppText testID="attempt">{t('resultReport.attempt', { number: attempt })}</AppText>
          <StepButton
            label={t('resultReport.attemptUp')}
            icon={Plus}
            disabled={attempt >= 99}
            onPress={() => {
              setAttempt(attempt + 1);
            }}
          />
        </View>
        <AppText style={styles.label}>{t('resultReport.result')}</AppText>
        <View
          accessibilityRole="radiogroup"
          accessibilityLabel={t('resultReport.result')}
          style={styles.row}
        >
          {[true, false].map((option) => (
            <Pressable
              key={String(option)}
              accessibilityRole="radio"
              accessibilityState={{ checked: option === passed }}
              onPress={() => {
                setPassed(option);
              }}
              style={[styles.choice, option === passed && styles.chosen]}
              testID={option ? 'result-passed' : 'result-failed'}
            >
              <AppText>{option ? t('resultReport.passed') : t('resultReport.failed')}</AppText>
            </Pressable>
          ))}
        </View>
        <Button
          label={t('report.send')}
          disabled={passed === undefined || !validDate}
          onPress={send}
          testID="send-result"
        />
      </ScrollView>
    </Screen>
  );
}

interface StepButtonProps {
  label: string;
  icon: typeof Plus;
  disabled: boolean;
  onPress: () => void;
}

function StepButton({ label, icon, disabled, onPress }: StepButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[styles.step, disabled && styles.disabled]}
    >
      <Icon icon={icon} colour={disabled ? colours.mutedText : colours.accent} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  message: {
    marginTop: spacing.m,
  },
  content: {
    gap: spacing.m,
    paddingBottom: spacing.xl,
  },
  label: {
    fontWeight: '700',
  },
  input: {
    minHeight: minTouchSize,
    paddingHorizontal: spacing.m,
    borderRadius: radius,
    borderWidth: 1,
    borderColor: colours.divider,
    fontSize: fontSizes.body,
    color: colours.text,
  },
  error: {
    color: colours.incorrect,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.m,
  },
  choice: {
    justifyContent: 'center',
    minHeight: minTouchSize,
    paddingHorizontal: spacing.m,
    borderRadius: radius,
    borderWidth: 1,
    borderColor: colours.divider,
  },
  chosen: {
    borderColor: colours.accent,
    backgroundColor: colours.selected,
  },
  step: {
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: minTouchSize,
    minHeight: minTouchSize,
    borderRadius: radius,
    borderWidth: 1,
    borderColor: colours.divider,
  },
  disabled: {
    opacity: 0.5,
  },
});
