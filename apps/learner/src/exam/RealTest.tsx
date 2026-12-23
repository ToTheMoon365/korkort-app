import { useRouter } from 'expo-router';
import { useState, useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { dayAndMonth, daysUntil, localDay } from '../dates';
import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { colours } from '../design/tokens';
import { CardRow, WhiteCard } from '../design/WhiteCard';
import { useLanguage } from '../i18n/LanguageProvider';
import { learnerAnswers } from '../newLearner/answers';
import { CalendarDrawing } from '../plan/CalendarDrawing';
import { DayLeaf } from '../plan/DayLeaf';
import { TestDaySheet } from '../plan/TestDaySheet';

import { examLook } from './examLook';

/**
 * Ditt riktiga prov on Prov (S33, SWR-APP-244): the planned day of the real
 * test on the leaf of a calendar with the days left until it. A tap opens the
 * calendar, where the learner chooses, changes or removes the day
 * (SWR-APP-049). From the day itself on, the tap opens the report of how it
 * went (SWR-APP-056).
 */
export function RealTest({ today }: { today: string }) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const router = useRouter();
  const fit = useFit();
  const { test } = useSyncExternalStore(learnerAnswers.subscribe, learnerAnswers.get);
  const [choosing, setChoosing] = useState(false);
  const days = test === '' ? undefined : daysUntil(test, localDay(today));
  const over = days !== undefined && days < 0;
  const line =
    days === undefined
      ? t('exam.page.testNone')
      : days > 0
        ? t('exam.page.testIn', { date: dayAndMonth(test, language), count: days })
        : t(over ? 'exam.page.testAfter' : 'exam.page.testToday');
  return (
    <>
      <WhiteCard>
        <CardRow
          ink={examLook.ink}
          art={
            test === '' ? (
              <View style={[styles.art, { borderRadius: 12 * fit }]}>
                <CalendarDrawing size={44 * fit} colours={examLook} />
              </View>
            ) : (
              <DayLeaf day={test} size={44 * fit} colours={examLook} />
            )
          }
          name={t('exam.page.realTest')}
          line={over ? <AppText style={styles.tell}>{line}</AppText> : line}
          spoken={line}
          onPress={() => {
            if (days === undefined || days > 0) setChoosing(true);
            else router.push('/result-report');
          }}
          testID="exam-real-test"
        />
      </WhiteCard>
      <TestDaySheet
        open={choosing}
        onClose={() => {
          setChoosing(false);
        }}
      />
    </>
  );
}

const styles = StyleSheet.create({
  art: {
    overflow: 'hidden',
  },
  tell: {
    color: colours.accent,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600',
  },
});
