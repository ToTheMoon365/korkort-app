import { useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { writtenDate } from '../dates';
import { useLanguage } from '../i18n/LanguageProvider';
import { controller } from '../legal/controller';
import { legalDocument, type LegalDocumentId } from '../legal/documents';
import { ReadingPage, ReadingText, ReadingTitle } from '../settings/ReadingPage';

/**
 * S26, the privacy notice or the terms of use, with their version and date
 * (SWR-APP-082, SWR-APP-083), in the type of a lesson. The route's `document`
 * parameter is `terms` for the terms of use; anything else opens the privacy
 * notice. During the pilot, both are in Swedish only, which another interface
 * language says. The settings lead here, and so do the sign-in and the offer.
 */
export function LegalScreen() {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const params = useLocalSearchParams<{ document?: string; from?: string }>();
  const id: LegalDocumentId = params.document === 'terms' ? 'terms' : 'privacy';
  const document = legalDocument(id, controller());

  return (
    <ReadingPage fromSettings={params.from === 'settings'} testID="legal">
      <ReadingTitle
        label={t('legal.version', {
          version: document.version,
          date: writtenDate(document.date, language),
        })}
        title={t(id === 'terms' ? 'legal.termsOfUse' : 'legal.privacyNotice')}
        intro={language === 'sv' ? undefined : t('legal.onlySwedish')}
      />
      <ReadingText sections={document.sections} />
    </ReadingPage>
  );
}
