import type { StoredQuestion } from '@kortklar/local-store';
import { useRouter } from 'expo-router';
import MessageCircleQuestion from 'lucide-react-native/icons/message-circle-question';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet } from 'react-native';

import { AppText } from '../design/AppText';
import { Icon } from '../design/Icon';
import { colours, minTouchSize, radius, spacing } from '../design/tokens';
import type { Language } from '../i18n/languages';

interface CoachButtonProps {
  question: StoredQuestion;
  /** The content language in which the question shows, in which the coach answers (SWR-APP-036). */
  language: Language;
}

/** Opens the coach about the question, from its explanation or the exam review (SWR-APP-035). */
export function CoachButton({ question, language }: CoachButtonProps) {
  const { t } = useTranslation();
  const router = useRouter();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => {
        router.push({
          pathname: '/coach',
          params: { package: question.package, question: question.id, language },
        });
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
    fontWeight: '700',
  },
});
