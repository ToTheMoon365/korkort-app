import type { StoredQuestion } from '@kortklar/local-store';
import { useRouter } from 'expo-router';
import Flag from 'lucide-react-native/icons/flag';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet } from 'react-native';

import { AppText } from '../design/AppText';
import { Icon } from '../design/Icon';
import { colours, minTouchSize, radius, spacing } from '../design/tokens';
import type { Language } from '../i18n/languages';

interface ReportButtonProps {
  question: StoredQuestion;
  /** The content language in which the question shows, which the report names (SWR-APP-054). */
  language: Language;
}

/** Opens the error report of the question (SWR-APP-053). */
export function ReportButton({ question, language }: ReportButtonProps) {
  const { t } = useTranslation();
  const router = useRouter();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => {
        router.push({
          pathname: '/report',
          params: { package: question.package, question: question.id, language },
        });
      }}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}
      testID="report-error"
    >
      <Icon icon={Flag} colour={colours.mutedText} />
      <AppText>{t('report.open')}</AppText>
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
});
