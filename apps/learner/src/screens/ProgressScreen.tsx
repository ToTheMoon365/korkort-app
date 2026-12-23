import {
  answerEvents,
  publishedQuestions,
  submittedExamIds,
  type InstalledRelease,
} from '@teoriproffs/local-store';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet } from 'react-native';

import { ProgressGate } from '../access/AccessGate';
import { useOffer } from '../access/useAccess';
import { AppText } from '../design/AppText';
import { BackButton } from '../design/BackButton';
import { Button } from '../design/Button';
import { MessageScreen } from '../design/MessageScreen';
import { Screen } from '../design/Screen';
import { spacing } from '../design/tokens';
import { useStudyPackage } from '../practice/useStudyPackage';
import { AreaProgressList } from '../progress/AreaProgressList';
import { ReadinessView } from '../progress/ReadinessView';
import { progressSummary } from '../progress/summary';
import { useStore } from '../store/StoreProvider';
import { useSyncRevision } from '../sync/SyncProvider';

/**
 * How ready the learner is for the official test (SWR-APP-031 to
 * SWR-APP-033), and the progress in each test area (SWR-APP-034), from the
 * data on the device. The progress belongs to an account, so without one
 * the screen says so, with the way to sign in (D-134, SWR-APP-152).
 */
export function ProgressScreen() {
  return (
    <ProgressGate>
      <ProgressOfPackage />
    </ProgressGate>
  );
}

function ProgressOfPackage() {
  const { t } = useTranslation();
  const release = useStudyPackage();
  // A sync that brings answers from another device shows them at once (WP-026).
  const revision = useSyncRevision();
  if (release === undefined) {
    return <MessageScreen message={t('start.noContent')} />;
  }
  return <Progress key={revision} release={release} />;
}

function Progress({ release }: { release: InstalledRelease }) {
  const { t } = useTranslation();
  const router = useRouter();
  const db = useStore();
  const offer = useOffer();
  const [summary] = useState(() =>
    progressSummary({
      questions: publishedQuestions(db, release.package),
      events: answerEvents(db, release.package),
      examSessionIds: submittedExamIds(db, release.package),
      format: release.definition.examFormat,
      now: Date.now(),
    }),
  );
  const { testAreas } = release.definition;
  return (
    <Screen>
      <BackButton label={t('common.back')} />
      <ScrollView contentContainerStyle={styles.content}>
        <AppText variant="title" accessibilityRole="header">
          {t('progress.title')}
        </AppText>
        <ReadinessView
          summary={summary}
          testAreas={testAreas}
          onPremium={
            offer === 'free tier'
              ? () => {
                  router.push('/purchase');
                }
              : undefined
          }
        />
        <AreaProgressList areas={summary.areas} testAreas={testAreas} pass={summary.pass} />
        <Button
          variant="secondary"
          label={t('resultReport.open')}
          onPress={() => {
            router.push('/result-report');
          }}
          testID="report-result"
        />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: spacing.l,
    paddingTop: spacing.m,
    paddingBottom: spacing.l,
  },
});
