import { useTranslation } from 'react-i18next';
import { StyleSheet } from 'react-native';

import { AppText } from '../design/AppText';
import { LinkRow } from '../design/LinkRow';
import { spacing } from '../design/tokens';

/**
 * The section of the settings about the app itself: the privacy notice and
 * the terms of use (SWR-APP-083), and the open-source notices (SWR-APP-142).
 */
export function AboutSection() {
  const { t } = useTranslation();
  return (
    <>
      <AppText accessibilityRole="header" style={styles.sectionTitle}>
        {t('settings.about')}
      </AppText>
      <LinkRow
        href={{ pathname: '/legal', params: { document: 'privacy' } }}
        label={t('legal.privacyNotice')}
        testID="settings-privacy-notice"
      />
      <LinkRow
        href={{ pathname: '/legal', params: { document: 'terms' } }}
        label={t('legal.termsOfUse')}
        testID="settings-terms-of-use"
      />
      <LinkRow href="/open-source" label={t('settings.openSource')} testID="open-source" />
    </>
  );
}

const styles = StyleSheet.create({
  sectionTitle: {
    fontWeight: '600',
    marginBottom: spacing.xs,
  },
});
