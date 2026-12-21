import type { Provision } from '@kortklar/content-schema';
import { useLocalSearchParams, useRouter } from 'expo-router';
import PartyPopper from 'lucide-react-native/icons/party-popper';
import X from 'lucide-react-native/icons/x';
import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import {
  AccessibilityInfo,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  type ScrollViewInstance,
} from 'react-native';

import { AccessGate } from '../access/AccessGate';
import { CoachButton } from '../coach/CoachButton';
import { AppText } from '../design/AppText';
import { Button } from '../design/Button';
import { Icon } from '../design/Icon';
import { Screen } from '../design/Screen';
import { colours, minTouchSize, spacing } from '../design/tokens';
import { Feedback } from '../practice/Feedback';
import { QuestionCard } from '../practice/QuestionCard';
import { QuestionLanguageSwitch, useQuestionLanguage } from '../practice/QuestionLanguageSwitch';
import { SaveToggle } from '../practice/SaveToggle';
import { ReportButton } from '../report/ReportButton';
import { ReadAloudButton } from '../readAloud/ReadAloudButton';
import { readAloudTexts } from '../readAloud/texts';
import { scopeFromParams, studyActivityOf, type PracticeScope } from '../practice/session';
import { usePracticeSession } from '../practice/usePracticeSession';
import { useStudyPackage } from '../practice/useStudyPackage';
import { useStudyActivity } from '../studyTime/StudyClockProvider';

/**
 * A practice session: one question at a time, with feedback, the
 * explanation and the legal basis after each answer (WP-007). The learner
 * selects an option and answers with the main button, so a slip of the
 * finger is not an answer, and ends the session whenever they like. Without
 * access to the package, it practises the free tier's questions, also when
 * a link opens it (SWR-APP-096).
 */
export function PracticeSessionScreen() {
  return (
    <AccessGate freeTier>
      <PracticeSessionOfPackage />
    </AccessGate>
  );
}

function PracticeSessionOfPackage() {
  const { t } = useTranslation();
  const release = useStudyPackage();
  const scope = scopeFromParams(useLocalSearchParams());

  if (release === undefined) {
    return (
      <Screen>
        <SessionBar answered={0} correct={0} />
        <AppText style={styles.message}>{t('start.noContent')}</AppText>
      </Screen>
    );
  }
  return <Session packageId={release.package} provisions={release.provisions} scope={scope} />;
}

interface SessionProps {
  packageId: string;
  provisions: readonly Provision[];
  scope: PracticeScope;
}

function Session({ packageId, provisions, scope }: SessionProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const session = usePracticeSession(packageId, scope);
  useStudyActivity({
    package: packageId,
    activity: studyActivityOf(scope),
    id: session.sessionId,
    questions: session.answered,
  });
  const scroll = useRef<ScrollViewInstance>(null);
  const { question, answer } = session;
  const shown = useQuestionLanguage(question);

  function submit() {
    const event = session.submit();
    if (event === undefined) return;
    AccessibilityInfo.announceForAccessibility(
      event.correct ? t('practice.correct') : t('practice.incorrect'),
    );
  }

  function next() {
    session.next();
    scroll.current?.scrollTo({ y: 0, animated: false });
  }

  if (question === undefined) {
    // A session of mistakes ends when each mistake is right, and a step of
    // Din plan when each of its questions is answered.
    const finished = (scope.kind === 'mistakes' || scope.kind === 'step') && session.size > 0;
    return (
      <Screen>
        <SessionBar answered={session.answered} correct={session.correct} />
        <ScrollView contentContainerStyle={styles.end}>
          {finished && scope.kind === 'mistakes' && (
            <Icon icon={PartyPopper} colour={colours.correct} />
          )}
          <AppText variant="title" accessibilityRole="header" style={styles.centred}>
            {finished
              ? t(scope.kind === 'step' ? 'practice.stepDone' : 'practice.mistakesDone')
              : t('practice.noQuestions')}
          </AppText>
          <Button
            label={t('common.back')}
            onPress={() => {
              router.back();
            }}
          />
        </ScrollView>
      </Screen>
    );
  }

  return (
    <Screen>
      <SessionBar answered={session.answered} correct={session.correct} />
      <ScrollView ref={scroll} contentContainerStyle={styles.content}>
        <QuestionLanguageSwitch question={shown} />
        <QuestionCard
          question={question}
          language={shown.language}
          selected={session.selected}
          answered={answer?.answer}
          onOpenImage={() => {
            router.push({
              pathname: '/image',
              params: { package: question.package, question: question.id },
            });
          }}
          onSelect={session.select}
        />
        {answer !== undefined && (
          <View
            style={styles.feedback}
            onLayout={(event) => {
              // Brings the feedback into view once, when it appears.
              scroll.current?.scrollTo({
                y: event.nativeEvent.layout.y - spacing.l,
                animated: true,
              });
            }}
          >
            <Feedback
              question={question}
              answer={answer}
              language={shown.language}
              provisions={provisions}
              onOpenProvision={(id) => {
                router.push({ pathname: '/practice/provision', params: { id } });
              }}
            />
            <CoachButton question={question} language={shown.language} />
          </View>
        )}
      </ScrollView>
      <View style={styles.actions} testID="action-bar">
        <View style={styles.tools}>
          <SaveToggle key={question.id} packageId={packageId} questionId={question.id} />
          <ReportButton question={question} language={shown.language} />
          <ReadAloudButton
            key={`${question.id}-${shown.language}-${answer?.answer ?? ''}`}
            {...readAloudTexts(question, shown.language, answer?.answer)}
          />
        </View>
        {answer === undefined ? (
          <Button
            label={t('practice.answer')}
            disabled={session.selected === undefined}
            onPress={submit}
            testID="answer"
          />
        ) : (
          <Button label={t('practice.next')} onPress={next} testID="next" />
        )}
      </View>
    </Screen>
  );
}

/** The top of the session: a way out, and the session's answers so far. */
function SessionBar({ answered, correct }: { answered: number; correct: number }) {
  const { t } = useTranslation();
  const router = useRouter();
  return (
    <View style={styles.bar} testID="session-bar">
      <Pressable
        accessibilityRole="button"
        onPress={() => {
          if (router.canGoBack()) router.back();
          else router.replace('/');
        }}
        style={({ pressed }) => [styles.close, pressed && styles.pressed]}
        testID="end-session"
      >
        <Icon icon={X} />
        <AppText>{t('practice.end')}</AppText>
      </Pressable>
      <AppText variant="muted" testID="session-counts">
        {t('practice.counts', { answered, correct })}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  /** At a large text size, the parts of the bar wrap to a second line. */
  bar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.m,
    marginTop: spacing.s,
  },
  close: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.s,
    minHeight: minTouchSize,
    minWidth: minTouchSize,
    paddingEnd: spacing.m,
  },
  pressed: {
    backgroundColor: colours.pressed,
  },
  content: {
    gap: spacing.l,
    paddingTop: spacing.m,
    paddingBottom: spacing.l,
  },
  feedback: {
    gap: spacing.m,
  },
  tools: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.s,
  },
  actions: {
    paddingVertical: spacing.m,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colours.divider,
  },
  message: {
    marginTop: spacing.l,
  },
  end: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.l,
  },
  centred: {
    textAlign: 'center',
  },
});
