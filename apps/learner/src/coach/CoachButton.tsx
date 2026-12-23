import type { StoredQuestion } from '@kortklar/local-store';
import { useRouter } from 'expo-router';
import MessageCircleQuestion from 'lucide-react-native/icons/message-circle-question';
import { useTranslation } from 'react-i18next';
import { StyleSheet } from 'react-native';

import { LockedButton } from '../access/LockedButton';
import { studyLock } from '../access/locks';
import { useAccess } from '../access/useAccess';
import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { Icon } from '../design/Icon';
import { Pressable } from '../design/Pressable';
import { colours, minTouchSize, spacing } from '../design/tokens';
import type { Language } from '../i18n/languages';

interface CoachButtonProps {
  question: StoredQuestion;
  /** The content language in which the question shows, in which the coach answers (SWR-APP-036). */
  language: Language;
  /** The ink of the part, in which the button stands as a white pill on the answer of a question (D-175). */
  ink: string;
  /** The part that the coach opens from, whose tag and colours it takes. */
  part: 'practice' | 'exam';
}

/**
 * Opens the coach about the question, from its explanation in practice or in
 * the review of an exam (SWR-APP-035). The coach needs an account with access
 * to the package (D-134), so without one it shows locked, and the sign-in
 * then opens the coach about the question (SWR-APP-152).
 */
export function CoachButton({ question, language, ink, part }: CoachButtonProps) {
  const fit = useFit();
  const { t } = useTranslation();
  const router = useRouter();
  const lock = studyLock(useAccess());
  const params = { package: question.package, question: question.id, language, part };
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
      style={({ pressed }) => [
        styles.pill,
        {
          minHeight: 40 * fit,
          minWidth: minTouchSize * fit,
          borderRadius: 20 * fit,
          paddingStart: 12 * fit,
          paddingEnd: 16 * fit,
          gap: spacing.s * fit,
        },
        pressed && styles.pressed,
      ]}
      hitSlop={4 * fit}
      testID="ask-coach"
    >
      <Icon icon={MessageCircleQuestion} colour={ink} size={18} />
      <AppText style={[styles.label, { color: ink }]}>{t('coach.open')}</AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colours.surface,
    boxShadow: '0 1px 2px rgba(30, 42, 59, 0.06), 0 4px 12px rgba(30, 42, 59, 0.06)',
  },
  pressed: {
    backgroundColor: colours.pressed,
  },
  label: {
    fontSize: 15,
    fontWeight: '600',
  },
});
