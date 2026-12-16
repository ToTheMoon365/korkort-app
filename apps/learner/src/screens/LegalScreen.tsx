import { useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View } from 'react-native';

import { AppText } from '../design/AppText';
import { BackButton } from '../design/BackButton';
import { ContentText } from '../design/ContentText';
import { Screen } from '../design/Screen';
import { fontSizes, spacing } from '../design/tokens';
import { useLanguage } from '../i18n/LanguageProvider';
import { controller } from '../legal/controller';
import { legalDocument, type LegalDocumentId } from '../legal/documents';

/**
 * The privacy notice or the terms of use (S26), with their version and date
 * (SWR-APP-082, SWR-APP-083). The route's `document` parameter is `terms`
 * for the terms of use; anything else opens the privacy notice. During the
 * pilot, both are in Swedish only, which another interface language says.
 */
export function LegalScreen() {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const params = useLocalSearchParams<{ document?: string }>();
  const id: LegalDocumentId = params.document === 'terms' ? 'terms' : 'privacy';
  const document = legalDocument(id, controller());

  return (
    <Screen>
      <BackButton label={t('common.back')} />
      <ScrollView contentContainerStyle={styles.content}>
        <AppText variant="title" accessibilityRole="header">
          {t(id === 'terms' ? 'legal.termsOfUse' : 'legal.privacyNotice')}
        </AppText>
        <AppText variant="muted">
          {t('legal.version', { version: document.version, date: document.date })}
        </AppText>
        {language !== 'sv' && (
          <AppText testID="legal-only-swedish">{t('legal.onlySwedish')}</AppText>
        )}
        {document.sections.map((section) => (
          <View key={section.heading} style={styles.section}>
            <ContentText language="sv" accessibilityRole="header" style={styles.heading}>
              {section.heading}
            </ContentText>
            {section.paragraphs.map((paragraph) => (
              <ContentText key={paragraph} language="sv">
                {paragraph}
              </ContentText>
            ))}
          </View>
        ))}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: spacing.m,
    paddingBottom: spacing.xl,
  },
  section: {
    gap: spacing.s,
  },
  heading: {
    fontSize: fontSizes.body,
    fontWeight: '600',
  },
});
