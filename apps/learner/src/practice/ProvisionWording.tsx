// The wording of the law (S10), in the sheet over an answered question
// (SWR-APP-221) and in the sheet of a road sign (S47, D-196): each section
// under the name of its statute, in the official Swedish wording, which the
// learner can select and copy, on a line in the part's colour.
import type { Provision } from '@teoriproffs/content-schema';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { AppText } from '../design/AppText';
import { ContentText } from '../design/ContentText';
import { useFit } from '../design/fit';
import { colours } from '../design/tokens';
import type { PartColours } from '../home/parts';
import { useLanguage } from '../i18n/LanguageProvider';

/** With more than one provision, each section heads its own wording. With one, the page's title says it. */
export function ProvisionWording({
  provisions,
  look,
}: {
  provisions: readonly Provision[];
  look: PartColours;
}) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const fit = useFit();
  const several = provisions.length > 1;
  const notes = [
    ...new Set(
      provisions.map((provision) =>
        t('provision.retrieved', { date: provision.retrieved, source: hostOf(provision.source) }),
      ),
    ),
  ];
  return (
    <>
      {language === 'sv' || provisions.length === 0 ? null : (
        <AppText style={[styles.note, { marginTop: 8 * fit }]}>
          {t('provision.swedishOnly')}
        </AppText>
      )}
      {provisions.map((provision, index) => (
        <View key={provision.id} style={{ marginTop: (index === 0 ? 2 : 18) * fit }}>
          {several ? (
            <ContentText language="sv" accessibilityRole="header" style={styles.section}>
              {provision.section}
            </ContentText>
          ) : null}
          <ContentText language="sv" style={styles.statute}>
            {`${provision.name} (${provision.number})`}
          </ContentText>
          <ContentText
            language="sv"
            selectable
            style={[
              styles.law,
              {
                marginTop: 12 * fit,
                paddingStart: 14 * fit,
                paddingVertical: 2 * fit,
                borderColor: look.line,
              },
            ]}
            testID="provision-wording"
          >
            {provision.wording}
          </ContentText>
        </View>
      ))}
      {notes.map((note) => (
        <AppText key={note} style={[styles.note, { marginTop: 12 * fit }]}>
          {note}
        </AppText>
      ))}
    </>
  );
}

/** The host of a web address, such as data.riksdagen.se. */
function hostOf(address: string): string {
  const match = /^https:\/\/([^/]+)/.exec(address);
  return match?.[1] ?? address;
}

const styles = StyleSheet.create({
  section: {
    fontSize: 17,
    lineHeight: 24,
    fontWeight: '600',
  },
  statute: {
    color: colours.mutedText,
    fontSize: 14,
    lineHeight: 20,
  },
  law: {
    borderStartWidth: 3,
    fontSize: 17,
    lineHeight: 26,
    alignSelf: 'stretch',
  },
  note: {
    color: colours.mutedText,
    fontSize: 14,
    lineHeight: 20,
  },
});
