import { assembleExam, examShortfalls } from '@kortklar/core';
import {
  ongoingExam,
  publishedQuestions,
  startExam,
  type InstalledRelease,
} from '@kortklar/local-store';
import { getRandomBytes } from 'expo-crypto';
import { Redirect, useFocusEffect, useRouter } from 'expo-router';
import Circle from 'lucide-react-native/icons/circle';
import CircleDot from 'lucide-react-native/icons/circle-dot';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { AccessGate } from '../access/AccessGate';
import { LockedButton } from '../access/LockedButton';
import { freeExamQuestions } from '../access/offer';
import { useOffer, useWithoutAccount } from '../access/useAccess';
import { CoachConversationsLink } from '../coach/CoachConversationsLink';
import { readConversations } from '../coach/conversations';
import { AppText } from '../design/AppText';
import { BackButton } from '../design/BackButton';
import { Button } from '../design/Button';
import { Icon } from '../design/Icon';
import { MessageScreen } from '../design/MessageScreen';
import { Screen } from '../design/Screen';
import { colours, minTouchSize, radius, spacing } from '../design/tokens';
import { useStudyPackage } from '../practice/useStudyPackage';
import { useStore } from '../store/StoreProvider';

/** The random bytes that a UUID version 7 needs. */
const idBytes = 10;

/**
 * Where the learner starts an exam simulation that follows the exam format
 * of the package (SWR-APP-012). When the format lists extended time limits,
 * the learner chooses the normal limit or an extended one (SWR-APP-022).
 * The full exam starts only in a package that the learner has access to
 * (SWR-APP-100). Without access, the learner takes the free exam of the
 * package's free tier, which has its own format and questions (SWR-APP-096).
 */
export function ExamStartScreen() {
  return (
    <AccessGate freeTier>
      <ExamStartOfPackage />
    </AccessGate>
  );
}

function ExamStartOfPackage() {
  const { t } = useTranslation();
  const release = useStudyPackage();
  const offer = useOffer();
  if (release === undefined) {
    return <MessageScreen message={t('start.noContent')} />;
  }
  // A sign-in from the lock below leads back here, and the whole exam then starts afresh (SWR-APP-152).
  const free = offer === 'free tier';
  return <ExamStart key={free ? 'free' : 'whole'} release={release} free={free} />;
}

function ExamStart({ release, free }: { release: InstalledRelease; free: boolean }) {
  const { t } = useTranslation();
  const db = useStore();
  const router = useRouter();
  const withoutAccount = useWithoutAccount();
  const freeTier = free ? release.definition.freeTier : undefined;
  const format = freeTier?.examFormat ?? release.definition.examFormat;
  const [questions] = useState(() => {
    const all = publishedQuestions(db, release.package);
    return freeTier === undefined ? all : freeExamQuestions(all, freeTier);
  });
  const [ongoing] = useState(() => ongoingExam(db));
  // The page leads to the coach's conversations when there are any (SWR-APP-239).
  const [conversations, setConversations] = useState(
    () => readConversations(db, release.package).length,
  );
  useFocusEffect(
    useCallback(() => {
      setConversations(readConversations(db, release.package).length);
    }, [db, release.package]),
  );
  const [limit, setLimit] = useState(format.timeLimitMinutes);

  if (ongoing !== undefined) {
    // The device holds an exam in progress, so the learner continues it.
    return <Redirect href={{ pathname: '/exam/session', params: { id: ongoing.id } }} />;
  }

  const ready = examShortfalls(questions, format).length === 0;
  const limits = [format.timeLimitMinutes, ...format.extendedTimeLimitsMinutes];

  function start() {
    const exam = startExam(
      db,
      {
        package: release.package,
        assembled: assembleExam(questions, format, Math.random),
        timeLimitMinutes: limit,
        free: freeTier !== undefined,
        withoutAccount,
      },
      { now: Date.now(), random: getRandomBytes(idBytes) },
    );
    router.replace({ pathname: '/exam/session', params: { id: exam.id } });
  }

  return (
    <Screen>
      <BackButton label={t('common.back')} />
      <ScrollView contentContainerStyle={styles.content}>
        <AppText variant="title" accessibilityRole="header">
          {t('exam.title')}
        </AppText>
        {freeTier !== undefined ? <AppText>{t('exam.freeTier')}</AppText> : null}
        {ready ? (
          <>
            <View style={styles.facts}>
              <AppText>{t('exam.questions', { questions: format.questions })}</AppText>
              <AppText>{t('exam.scored', { scored: format.scored })}</AppText>
              <AppText>{t('exam.passMark', { passMark: format.passMark })}</AppText>
              {limits.length === 1 && (
                <AppText>
                  {t('exam.time', { time: t('exam.minutes', { count: format.timeLimitMinutes }) })}
                </AppText>
              )}
            </View>
            <AppText>{t('exam.rules')}</AppText>
            {limits.length > 1 && (
              <View
                accessibilityRole="radiogroup"
                accessibilityLabel={t('exam.timeChoice')}
                style={styles.choice}
              >
                <AppText accessibilityRole="header" style={styles.heading}>
                  {t('exam.timeChoice')}
                </AppText>
                <AppText variant="muted">{t('exam.timeHint')}</AppText>
                {limits.map((minutes, index) => (
                  <TimeOption
                    key={minutes}
                    label={t(index === 0 ? 'exam.normalTime' : 'exam.extendedTime', {
                      time: t('exam.minutes', { count: minutes }),
                    })}
                    selected={minutes === limit}
                    onSelect={() => {
                      setLimit(minutes);
                    }}
                  />
                ))}
              </View>
            )}
          </>
        ) : (
          <AppText>{t('exam.tooFewQuestions')}</AppText>
        )}
        {conversations > 0 && <CoachConversationsLink part="exam" count={conversations} />}
        {freeTier !== undefined ? (
          // The whole exam shows locked (SWR-APP-096).
          <LockedButton
            label={t('exam.wholeExam')}
            target={{ pathname: '/exam' }}
            testID="exam-locked"
          />
        ) : null}
      </ScrollView>
      {ready && (
        <View style={styles.actions} testID="action-bar">
          <Button label={t('exam.start')} onPress={start} testID="start-exam" />
        </View>
      )}
    </Screen>
  );
}

interface TimeOptionProps {
  label: string;
  selected: boolean;
  onSelect: () => void;
}

function TimeOption({ label, selected, onSelect }: TimeOptionProps) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={label}
      accessibilityState={{ checked: selected }}
      onPress={onSelect}
      style={({ pressed }) => [
        styles.option,
        selected ? styles.selected : styles.open,
        pressed && !selected && styles.pressed,
      ]}
    >
      <Icon
        icon={selected ? CircleDot : Circle}
        colour={selected ? colours.accent : colours.mutedText}
      />
      <AppText style={styles.optionLabel}>{label}</AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: spacing.m,
    paddingTop: spacing.m,
    paddingBottom: spacing.l,
  },
  facts: {
    gap: spacing.xs,
  },
  choice: {
    gap: spacing.s,
  },
  heading: {
    fontWeight: '600',
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.m,
    minHeight: minTouchSize,
    padding: spacing.m,
    borderRadius: radius,
    borderWidth: 2,
  },
  open: {
    borderColor: colours.border,
    backgroundColor: colours.background,
  },
  selected: {
    borderColor: colours.accent,
    backgroundColor: colours.selected,
  },
  pressed: {
    backgroundColor: colours.pressed,
  },
  optionLabel: {
    flex: 1,
  },
  actions: {
    paddingVertical: spacing.m,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colours.divider,
  },
});
