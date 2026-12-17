import { mistakes } from '@kortklar/core';
import { answerEvents, savedQuestionIds, type Database } from '@kortklar/local-store';
import { useFocusEffect, useRouter } from 'expo-router';
import Bookmark from 'lucide-react-native/icons/bookmark';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import Layers from 'lucide-react-native/icons/layers';
import RotateCcw from 'lucide-react-native/icons/rotate-ccw';
import Target from 'lucide-react-native/icons/target';
import { useCallback, useState, type ComponentProps } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { AccessGate } from '../access/AccessGate';
import { LockedButton } from '../access/LockedButton';
import type { Offer } from '../access/offer';
import { useOffer } from '../access/useAccess';
import { AppText } from '../design/AppText';
import { BackButton } from '../design/BackButton';
import { ContentText } from '../design/ContentText';
import { Icon } from '../design/Icon';
import { MessageScreen } from '../design/MessageScreen';
import { Screen } from '../design/Screen';
import { colours, minTouchSize, radius, spacing } from '../design/tokens';
import { textIn } from '../i18n/contentText';
import { useLanguage } from '../i18n/LanguageProvider';
import { practiceQuestionsOf } from '../practice/offeredQuestions';
import { scopeParams, type PracticeScope } from '../practice/session';
import { useStudyPackage } from '../practice/useStudyPackage';
import { useStore } from '../store/StoreProvider';

/**
 * Where the learner chooses what to practise (SWR-APP-001): every test area
 * of the package, one test area, or the questions whose most recent answer
 * was wrong (SWR-APP-008). Each choice shows how many questions it holds.
 * Practice starts in a package that the learner has access to, and without
 * access its choices hold only the free tier's questions (SWR-APP-096).
 */
export function PracticeScopeScreen() {
  return (
    <AccessGate freeTier>
      <PracticeScope />
    </AccessGate>
  );
}

function PracticeScope() {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const db = useStore();
  const release = useStudyPackage();
  const offer = useOffer();
  const router = useRouter();

  // The answers change in a session, so the mistakes are counted again each
  // time the screen comes into view. They are read in state and effects, not
  // while rendering, because the React Compiler may reuse a value computed
  // while rendering. useFocusEffect needs a stable callback.
  const packageId = release?.package;
  const [mistakeCount, setMistakeCount] = useState(() =>
    packageId === undefined ? 0 : countMistakes(db, packageId, offer),
  );
  const [savedCount, setSavedCount] = useState(() =>
    packageId === undefined ? 0 : countSaved(db, packageId, offer),
  );
  useFocusEffect(
    useCallback(() => {
      if (packageId === undefined) return;
      setMistakeCount(countMistakes(db, packageId, offer));
      setSavedCount(countSaved(db, packageId, offer));
    }, [db, packageId, offer]),
  );

  if (release === undefined) {
    return <MessageScreen message={t('start.noContent')} />;
  }

  const questions = practiceQuestionsOf(db, release.package, offer);

  function start(scope: PracticeScope) {
    router.push({ pathname: '/practice/session', params: scopeParams(scope) });
  }

  return (
    <Screen>
      <BackButton label={t('common.back')} />
      <ScrollView contentContainerStyle={styles.content}>
        <AppText variant="title" accessibilityRole="header">
          {t('practice.title')}
        </AppText>
        <AppText variant="muted">{t('practice.choose')}</AppText>
        {offer === 'free tier' ? <AppText>{t('practice.freeTier')}</AppText> : null}
        <View style={styles.choices}>
          <Choice
            icon={Layers}
            title={t('practice.allAreas')}
            count={t('practice.questionCount', { count: questions.length })}
            disabled={questions.length === 0}
            onPress={() => {
              start({ kind: 'all' });
            }}
            testID="scope-all"
          />
          {release.definition.testAreas.map((area) => {
            const name = textIn(area.name, language);
            const count = questions.filter((question) => question.testArea === area.id).length;
            return (
              <Choice
                key={area.id}
                icon={Target}
                title={name.text}
                titleLanguage={name.language}
                count={t('practice.questionCount', { count })}
                disabled={count === 0}
                onPress={() => {
                  start({ kind: 'area', testArea: area.id });
                }}
                testID={`scope-area-${area.id}`}
              />
            );
          })}
          <Choice
            icon={RotateCcw}
            title={t('practice.mistakes')}
            count={
              mistakeCount === 0
                ? t('practice.noMistakes')
                : t('practice.questionCount', { count: mistakeCount })
            }
            disabled={mistakeCount === 0}
            onPress={() => {
              start({ kind: 'mistakes' });
            }}
            testID="scope-mistakes"
          />
          <Choice
            icon={Bookmark}
            title={t('practice.savedScope')}
            count={
              savedCount === 0
                ? t('practice.noSaved')
                : t('practice.questionCount', { count: savedCount })
            }
            disabled={savedCount === 0}
            onPress={() => {
              start({ kind: 'saved' });
            }}
            testID="scope-saved"
          />
          {offer === 'free tier' ? (
            // The rest of the package shows locked (SWR-APP-096), and the sign-in leads back here (SWR-APP-152).
            <LockedButton
              label={`${t('practice.wholePackage')}, ${t('practice.questionCount', {
                count: practiceQuestionsOf(db, release.package, 'everything').length,
              })}`}
              target={{ pathname: '/practice' }}
              testID="scope-locked"
            />
          ) : null}
        </View>
      </ScrollView>
    </Screen>
  );
}

/** The saved questions that the release on the device still has and the learner may practise (SWR-APP-007). */
function countSaved(db: Database, packageId: string, offer: Offer): number {
  const ids = new Set(practiceQuestionsOf(db, packageId, offer).map((question) => question.id));
  return savedQuestionIds(db, packageId).filter((id) => ids.has(id)).length;
}

/** The questions that the learner may practise whose most recent answer was wrong (SWR-APP-008). */
function countMistakes(db: Database, packageId: string, offer: Offer): number {
  const ids = practiceQuestionsOf(db, packageId, offer).map((question) => question.id);
  return mistakes(answerEvents(db, packageId), ids).length;
}

interface ChoiceProps {
  icon: ComponentProps<typeof Icon>['icon'];
  title: string;
  /** The language of a title that comes from the content, such as a test area's name. */
  titleLanguage?: ComponentProps<typeof ContentText>['language'];
  count: string;
  disabled: boolean;
  onPress: () => void;
  testID: string;
}

function Choice({ icon, title, titleLanguage, count, disabled, onPress, testID }: ChoiceProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}, ${count}`}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      testID={testID}
      style={({ pressed }) => [styles.choice, pressed && styles.pressed]}
    >
      <Icon icon={icon} colour={disabled ? colours.mutedText : colours.accent} />
      <View style={styles.choiceText}>
        {titleLanguage === undefined ? (
          <AppText style={styles.choiceTitle}>{title}</AppText>
        ) : (
          <ContentText language={titleLanguage} style={styles.choiceTitle}>
            {title}
          </ContentText>
        )}
        <AppText variant="muted">{count}</AppText>
      </View>
      {!disabled && <Icon icon={ChevronRight} directional colour={colours.mutedText} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: spacing.s,
    paddingTop: spacing.m,
    paddingBottom: spacing.xl,
  },
  choices: {
    gap: spacing.s,
    marginTop: spacing.m,
  },
  choice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.m,
    minHeight: minTouchSize,
    padding: spacing.m,
    borderRadius: radius,
    borderWidth: 1,
    borderColor: colours.border,
  },
  pressed: {
    backgroundColor: colours.pressed,
  },
  choiceText: {
    flex: 1,
    gap: spacing.xs,
  },
  choiceTitle: {
    fontWeight: '600',
    alignSelf: 'flex-start',
  },
});
