import { formatSourceReference } from '@kortklar/content-schema';
import { useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet } from 'react-native';

import { AppText } from '../design/AppText';
import { BackButton } from '../design/BackButton';
import { ContentText } from '../design/ContentText';
import { Screen } from '../design/Screen';
import { fontSizes, spacing } from '../design/tokens';
import { useLanguage } from '../i18n/LanguageProvider';
import { useStudyPackage } from '../practice/useStudyPackage';

/**
 * The wording of a provision that a question cites (SWR-APP-011). It comes
 * from the release on the device, so it opens without a connection. The
 * wording is the official Swedish text in every language.
 */
export function ProvisionScreen() {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const release = useStudyPackage();
  const provision = release?.provisions.find((candidate) => candidate.id === id);

  if (provision === undefined) {
    return (
      <Screen>
        <BackButton label={t('common.back')} />
        <AppText style={styles.text}>{t('provision.missing')}</AppText>
      </Screen>
    );
  }

  return (
    <Screen>
      <BackButton label={t('common.back')} />
      <ScrollView contentContainerStyle={styles.content}>
        <ContentText language="sv" accessibilityRole="header" style={styles.title}>
          {formatSourceReference(provision)}
        </ContentText>
        {language !== 'sv' && <AppText variant="muted">{t('provision.swedishOnly')}</AppText>}
        <ContentText language="sv" selectable style={styles.text}>
          {provision.wording}
        </ContentText>
        <AppText variant="muted">
          {t('provision.retrieved', {
            date: provision.retrieved,
            source: hostOf(provision.source),
          })}
        </AppText>
      </ScrollView>
    </Screen>
  );
}

/** The host of a web address, such as data.riksdagen.se. */
function hostOf(address: string): string {
  const match = /^https:\/\/([^/]+)/.exec(address);
  return match?.[1] ?? address;
}

const styles = StyleSheet.create({
  content: {
    gap: spacing.m,
    paddingTop: spacing.m,
    paddingBottom: spacing.xl,
  },
  title: {
    fontSize: fontSizes.title,
    fontWeight: '700',
    alignSelf: 'stretch',
  },
  text: {
    alignSelf: 'stretch',
    lineHeight: 24,
  },
});
