import type { StoredQuestion } from '@kortklar/local-store';
import { useRouter } from 'expo-router';
import MessageCircleQuestion from 'lucide-react-native/icons/message-circle-question';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet } from 'react-native';

import { LockedButton } from '../access/LockedButton';
import { studyLock } from '../access/locks';
import { useAccess } from '../access/useAccess';
import { AppText } from '../design/AppText';
import { Icon } from '../design/Icon';
import { colours, minTouchSize, radius, spacing } from '../design/tokens';
import type { Language } from '../i18n/languages';

interface CoachButtonProps {
  question: StoredQuestion;
  /** The content language in which the question shows, in which the coach answers (SWR-APP-036). */
  language: Language;
}

/**
 * Opens the coach about the question, from its explanation or the exam
 * review (SWR-APP-035). The coach needs an account with access to the
 * package (D-134), so without one it shows locked, and the sign-in then
 * opens the coach about the question (SWR-APP-152).
 */
export function CoachButton({ question, language }: CoachButtonProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const lock = studyLock(useAccess());
  const params = { package: question.package, question: question.id, language };
  if (lock === 'hidden') return null;
  if (lock === 'locked') {
    return (
      <LockedButton
        label={t('coach.open')}
        target={{ pathname: '/coach', params }}
        testID="ask-coach-locked"
      />
    );
  }
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => {
        router.push({ pathname: '/coach', params });
      }}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}
      testID="ask-coach"
    >
      <Icon icon={MessageCircleQuestion} colour={colours.accent} />
      <AppText style={styles.label}>{t('coach.open')}</AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: spacing.s,
    minHeight: minTouchSize,
    minWidth: minTouchSize,
    paddingHorizontal: spacing.s,
    borderRadius: radius,
  },
  pressed: {
    backgroundColor: colours.pressed,
  },
  label: {
    color: colours.accent,
    fontWeight: '600',
  },
});
