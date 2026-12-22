import type { StoredQuestion } from '@kortklar/local-store';
import { useRouter } from 'expo-router';
import MessageCircleQuestion from 'lucide-react-native/icons/message-circle-question';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet } from 'react-native';

import { LockedButton } from '../access/LockedButton';
import { studyLock } from '../access/locks';
import { useAccess } from '../access/useAccess';
import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { Icon } from '../design/Icon';
import { colours, minTouchSize, radius, spacing } from '../design/tokens';
import type { Language } from '../i18n/languages';

interface CoachButtonProps {
  question: StoredQuestion;
  /** The content language in which the question shows, in which the coach answers (SWR-APP-036). */
  language: Language;
  /** The ink of a part, in which the button stands as a white pill in the answer of a practice question (D-175). */
  ink?: string;
  /** The part that the coach opens from, whose tag and colours it takes: practice unless it is the exam. */
  part?: 'practice' | 'exam';
}

/**
 * Opens the coach about the question, from its explanation or the exam
 * review (SWR-APP-035). The coach needs an account with access to the
 * package (D-134), so without one it shows locked, and the sign-in then
 * opens the coach about the question (SWR-APP-152).
 */
export function CoachButton({ question, language, ink, part }: CoachButtonProps) {
  const fit = useFit();
  const { t } = useTranslation();
  const router = useRouter();
  const lock = studyLock(useAccess());
  const params = {
    package: question.package,
    question: question.id,
    language,
    ...(part === undefined ? {} : { part }),
  };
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
        styles.button,
        ink !== undefined && [
          styles.pill,
          {
            minHeight: 40 * fit,
            minWidth: minTouchSize * fit,
            borderRadius: 20 * fit,
            paddingStart: 12 * fit,
            paddingEnd: 16 * fit,
            gap: spacing.s * fit,
          },
        ],
        pressed && styles.pressed,
      ]}
      hitSlop={ink === undefined ? undefined : 4 * fit}
      testID="ask-coach"
    >
      <Icon
        icon={MessageCircleQuestion}
        colour={ink ?? colours.accent}
        size={ink === undefined ? undefined : 18}
      />
      <AppText style={[styles.label, ink !== undefined && { color: ink, fontSize: 15 }]}>
        {t('coach.open')}
      </AppText>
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
  pill: {
    minWidth: 0,
    backgroundColor: colours.surface,
    boxShadow: '0 1px 2px rgba(30, 42, 59, 0.06), 0 4px 12px rgba(30, 42, 59, 0.06)',
  },
  pressed: {
    backgroundColor: colours.pressed,
  },
  label: {
    color: colours.accent,
    fontWeight: '600',
  },
});
