import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet } from 'react-native';

import { AppText } from './AppText';
import { BackButton } from './BackButton';
import { Screen } from './Screen';
import { spacing } from './tokens';

interface MessageScreenProps {
  message: string;
  /** The label of the back button, "Tillbaka" unless the screen closes something. */
  back?: string;
  /** Whether the message is the outcome of an action, which a screen reader announces. */
  outcome?: boolean;
}

/**
 * A screen that shows only a message, such as a question that is missing or
 * a report that was sent. The message scrolls, so that it stays readable at
 * any text size (SWR-APP-073).
 */
export function MessageScreen({ message, back, outcome = false }: MessageScreenProps) {
  const { t } = useTranslation();
  return (
    <Screen>
      <BackButton label={back ?? t('common.back')} />
      <ScrollView contentContainerStyle={styles.content}>
        {outcome ? (
          <AppText accessibilityRole="header" accessibilityLiveRegion="polite">
            {message}
          </AppText>
        ) : (
          <AppText>{message}</AppText>
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingTop: spacing.m,
    paddingBottom: spacing.xl,
  },
});
