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
import { BackButton } from '../design/BackButton';
import { Button } from '../design/Button';
import { ContentText } from '../design/ContentText';
import { Icon } from '../design/Icon';
import { Screen } from '../design/Screen';
import { colours, radius, spacing } from '../design/tokens';
import { textIn } from '../i18n/contentText';
import { useLanguage } from '../i18n/LanguageProvider';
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
    return (
      <Screen>
        <BackButton label={t('common.back')} />
        <AppText style={styles.message}>{t('exam.notFound')}</AppText>
      </Screen>
    );
  }
  const { exam, outcome, testAreas } = result;
  const colour = outcome.passed ? colours.correct : colours.incorrect;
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
        {inOrder(outcome.areas, testAreas).map((area) => (
          <AreaResult
            key={area.testArea}
            area={area}
            name={testAreas.find((candidate) => candidate.id === area.testArea)?.name}
          />
        ))}
      </ScrollView>
      <View style={styles.actions}>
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
}

/** One test area: its name, the correct answers among its questions, and a bar of the share. */
function AreaResult({ area, name }: AreaResultProps) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const shown = name === undefined ? undefined : textIn(name, language);
  const percent = area.questions === 0 ? 0 : Math.round((100 * area.correct) / area.questions);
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
      <View style={styles.track} accessible={false} importantForAccessibility="no-hide-descendants">
        <View style={[styles.fill, { width: `${String(percent)}%` }]} />
      </View>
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
    fontWeight: '700',
    marginTop: spacing.s,
  },
  area: {
    gap: spacing.xs,
  },
  areaName: {
    alignSelf: 'flex-start',
    fontWeight: '600',
  },
  track: {
    height: 8,
    borderRadius: 4,
    backgroundColor: colours.divider,
    overflow: 'hidden',
  },
  fill: {
    height: 8,
    backgroundColor: colours.accent,
  },
  actions: {
    gap: spacing.s,
    paddingVertical: spacing.m,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colours.divider,
  },
  message: {
    marginTop: spacing.l,
  },
});
