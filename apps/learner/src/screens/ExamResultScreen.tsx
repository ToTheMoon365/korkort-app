import type { ContentPackage } from '@kortklar/content-schema';
import {
  examOutcome,
  installedRelease,
  storedExam,
  type AreaOutcome,
  type Database,
} from '@kortklar/local-store';
import { useLocalSearchParams, useRouter } from 'expo-router';
import CircleCheck from 'lucide-react-native/icons/circle-check';
import CircleX from 'lucide-react-native/icons/circle-x';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View } from 'react-native';

import { AppText } from '../design/AppText';
import { Button } from '../design/Button';
import { ContentText } from '../design/ContentText';
import { Icon } from '../design/Icon';
import { MessageScreen } from '../design/MessageScreen';
import { Screen } from '../design/Screen';
import { colours, radius, spacing } from '../design/tokens';
import { textIn } from '../i18n/contentText';
import { useLanguage } from '../i18n/LanguageProvider';
import { AreaBar, PassLine } from '../progress/TestArea';
import { useStore } from '../store/StoreProvider';

/** What the result shows of a submitted exam. */
function resultOf(db: Database, examId: string | string[] | undefined) {
  if (typeof examId !== 'string') return undefined;
  const exam = storedExam(db, examId);
  const outcome = examOutcome(db, examId);
  if (exam === undefined || outcome === undefined) return undefined;
  const testAreas = installedRelease(db, exam.package)?.definition.testAreas ?? [];
  return { exam, outcome, testAreas };
}

/**
 * The result of a submitted exam (SWR-APP-020): pass or fail, the correct
 * scored answers with the pass mark, and the share of correct answers per
 * test area, from which the learner goes through every question
 * (SWR-APP-021).
 */
export function ExamResultScreen() {
  const { t } = useTranslation();
  const db = useStore();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [result] = useState(() => resultOf(db, id));

  if (result === undefined) {
    return <MessageScreen message={t('exam.notFound')} />;
  }
  const { exam, outcome, testAreas } = result;
  const colour = outcome.passed ? colours.correct : colours.incorrect;
  // The pass mark's share of the scored questions, which each area's bar marks (SWR-APP-212).
  const pass = outcome.passMark / outcome.scored;
  const timeRanOut = exam.submittedAt !== undefined && exam.submittedAt >= exam.endsAt;

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content}>
        <View
          style={[
            styles.verdict,
            outcome.passed ? styles.passedBackground : styles.failedBackground,
          ]}
        >
          <Icon icon={outcome.passed ? CircleCheck : CircleX} colour={colour} />
          <AppText variant="title" accessibilityRole="header" style={{ color: colour }}>
            {outcome.passed ? t('exam.passed') : t('exam.failed')}
          </AppText>
        </View>
        {timeRanOut && <AppText>{t('exam.timeRanOut')}</AppText>}
        <View style={styles.facts}>
          <AppText testID="exam-score">
            {t('exam.score', { correct: outcome.correctScored, scored: outcome.scored })}
          </AppText>
          <AppText>{t('exam.passMark', { passMark: outcome.passMark })}</AppText>
        </View>
        <AppText accessibilityRole="header" style={styles.heading}>
          {t('exam.perArea')}
        </AppText>
        <PassLine pass={pass} testID="pass-line-exam" />
        {inOrder(outcome.areas, testAreas).map((area) => (
          <AreaResult
            key={area.testArea}
            area={area}
            name={testAreas.find((candidate) => candidate.id === area.testArea)?.name}
            pass={pass}
          />
        ))}
      </ScrollView>
      <View style={styles.actions} testID="action-bar">
        <Button
          label={t('exam.review')}
          onPress={() => {
            router.push({ pathname: '/exam/review', params: { id: exam.id } });
          }}
          testID="review-exam"
        />
        <Button
          variant="secondary"
          label={t('exam.done')}
          onPress={() => {
            router.dismissTo('/');
          }}
          testID="exam-done"
        />
      </View>
    </Screen>
  );
}

/** The test areas in the order of the package, and any other test area after them. */
function inOrder(
  areas: readonly AreaOutcome[],
  testAreas: ContentPackage['testAreas'],
): AreaOutcome[] {
  const position = (area: AreaOutcome) => {
    const index = testAreas.findIndex((candidate) => candidate.id === area.testArea);
    return index === -1 ? testAreas.length : index;
  };
  return [...areas].sort((a, b) => position(a) - position(b));
}

interface AreaResultProps {
  area: AreaOutcome;
  name: ContentPackage['testAreas'][number]['name'] | undefined;
  /** The pass mark's share of the scored questions, from 0 to 1. */
  pass: number;
}

/**
 * One test area: its name, the correct answers among its questions, and a bar
 * of the share against the pass mark (SWR-APP-212).
 */
function AreaResult({ area, name, pass }: AreaResultProps) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const shown = name === undefined ? undefined : textIn(name, language);
  const share = area.questions === 0 ? 0 : area.correct / area.questions;
  const percent = Math.round(100 * share);
  return (
    <View style={styles.area} testID={`area-${area.testArea}`}>
      {shown === undefined ? (
        <AppText style={styles.areaName}>{area.testArea}</AppText>
      ) : (
        <ContentText language={shown.language} style={styles.areaName}>
          {shown.text}
        </ContentText>
      )}
      <AppText variant="muted">
        {t('exam.areaScore', { correct: area.correct, questions: area.questions, percent })}
      </AppText>
      <AreaBar share={share} pass={pass} />
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: spacing.m,
    paddingTop: spacing.l,
    paddingBottom: spacing.l,
  },
  verdict: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.s,
    padding: spacing.m,
    borderRadius: radius,
  },
  passedBackground: {
    backgroundColor: colours.correctBackground,
  },
  failedBackground: {
    backgroundColor: colours.incorrectBackground,
  },
  facts: {
    gap: spacing.xs,
  },
  heading: {
    fontWeight: '600',
    marginTop: spacing.s,
  },
  area: {
    gap: spacing.xs,
  },
  areaName: {
    alignSelf: 'flex-start',
    fontWeight: '600',
  },
  actions: {
    gap: spacing.s,
    paddingVertical: spacing.m,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colours.divider,
  },
});
