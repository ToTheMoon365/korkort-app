import { useRouter } from 'expo-router';
import { useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { daysUntil } from '../dates';
import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { colours } from '../design/tokens';
import { CardRow, WhiteCard } from '../design/WhiteCard';
import { learnerAnswers } from '../newLearner/answers';
import { CalendarDrawing } from '../plan/CalendarDrawing';
import { DayLeaf } from '../plan/DayLeaf';

import { progressLook as look } from './progressLook';

/**
 * Ditt riktiga prov on Framsteg, as on Prov (S33): the way to tell how the
 * real test went, from the planned day of the test on. A learner without a
 * planned day may have taken the test, so the row is there for them too
 * (SWR-APP-294).
 */
export function ReportRow() {
  const { t } = useTranslation();
  const router = useRouter();
  const fit = useFit();
  const { test } = useSyncExternalStore(learnerAnswers.subscribe, learnerAnswers.get);
  const days = test === '' ? undefined : daysUntil(test);
  if (days !== undefined && days > 0) return null;
  const line = t(days === 0 ? 'exam.page.testToday' : 'exam.page.testAfter');
  return (
    <WhiteCard>
      <CardRow
        ink={look.ink}
        art={
          test === '' ? (
            <View style={[styles.art, { borderRadius: 12 * fit }]}>
              <CalendarDrawing size={44 * fit} colours={look} />
            </View>
          ) : (
            <DayLeaf day={test} size={44 * fit} colours={look} />
          )
        }
        name={t('exam.page.realTest')}
        line={days === 0 ? line : <AppText style={styles.tell}>{line}</AppText>}
        spoken={line}
        onPress={() => {
          router.push('/result-report');
        }}
        testID="report-result"
      />
    </WhiteCard>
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
