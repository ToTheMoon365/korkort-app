// Two road signs side by side, each with its name and what it means (D-189,
// D-196), so that the learner sees the difference: from the sheet of a sign
// that is easy to mix up with another (S47), and after a wrong choice in a
// round, where they are Du valde and Rätt svar (S19, SWR-APP-046).
import type { StoredRoadSign } from '@teoriproffs/local-store';
import { StyleSheet, View } from 'react-native';

import { AppText } from '../design/AppText';
import { ContentText } from '../design/ContentText';
import { useFit } from '../design/fit';
import { textIn } from '../i18n/contentText';
import type { Language } from '../i18n/languages';

import { SignTile } from './SignPicture';

interface PairedSign {
  sign: StoredRoadSign;
  /** What the sign is here, such as Du valde, in the colour that says it. */
  label?: { text: string; colour: string };
}

interface SignPairProps {
  signs: readonly [PairedSign, PairedSign];
  language: Language;
  /** The ground of the tiles, when the pair stands on a colour. */
  ground?: string;
  testID: string;
}

export function SignPair({ signs, language, ground, testID }: SignPairProps) {
  const fit = useFit();
  return (
    <View style={[styles.pair, { gap: 12 * fit, marginTop: 14 * fit }]} testID={testID}>
      {signs.map(({ sign, label }) => {
        const name = textIn(sign.name, language);
        const meaning = textIn(sign.meaning, language);
        return (
          <View key={sign.id} style={styles.side} testID={`${testID}-${sign.id}`}>
            {label === undefined ? null : (
              <AppText style={[styles.label, { color: label.colour, marginBottom: 8 * fit }]}>
                {label.text}
              </AppText>
            )}
            <SignTile sign={sign} room={[128, 92]} height={118} radius={18} ground={ground} />
            <ContentText language={name.language} style={[styles.name, { marginTop: 10 * fit }]}>
              {name.text}
            </ContentText>
            <ContentText
              language={meaning.language}
              style={[styles.meaning, { marginTop: 4 * fit }]}
            >
              {meaning.text}
            </ContentText>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  pair: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  side: {
    flex: 1,
    minWidth: 0,
  },
  label: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600',
  },
  name: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '600',
    alignSelf: 'stretch',
  },
  meaning: {
    fontSize: 14,
    lineHeight: 20,
    alignSelf: 'stretch',
  },
});
