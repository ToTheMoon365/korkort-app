import { useTranslation } from 'react-i18next';
import { StyleSheet } from 'react-native';

import { AppText } from '../design/AppText';
import { LinkRow } from '../design/LinkRow';
import { spacing } from '../design/tokens';

/** The section of the settings about the app itself. */
export function AboutSection() {
  const { t } = useTranslation();
  return (
    <>
      <AppText accessibilityRole="header" style={styles.sectionTitle}>
        {t('settings.about')}
      </AppText>
      <LinkRow href="/open-source" label={t('settings.openSource')} testID="open-source" />
    </>
  );
}

const styles = StyleSheet.create({
  sectionTitle: {
    fontWeight: '700',
    marginBottom: spacing.xs,
  },
});
