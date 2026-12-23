import { useTranslation } from 'react-i18next';
import { StyleSheet } from 'react-native';

import { AppText } from './AppText';
import { useFit } from './fit';
import { PassBar } from './PassBar';
import { meaningColours } from './tokens';
import { whiteTrack } from './WhiteCard';

/**
 * A test area's share of right answers in a row of a white card (C19): its
 * bar against the pass mark, and the share in percent in the colour of its
 * meaning, as Dina områden shows them on Övning (S43) and in the result of an
 * exam (S14). The row says both in words to screen readers.
 */
export function ShareMeter({
  share,
  pass,
  testID,
}: {
  /** The share, from 0 to 1. */
  share: number;
  /** The pass mark's share of the scored questions, from 0 to 1. */
  pass: number;
  testID: string;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  return (
    <>
      <PassBar share={share} pass={pass} style={styles.bar} testID={testID} />
      <AppText
        style={[
          styles.percent,
          {
            minWidth: 42 * fit,
            color: (share >= pass ? meaningColours.good : meaningColours.gap).ink,
          },
        ]}
      >
        {t('practice.page.percent', { percent: Math.round(100 * share) })}
      </AppText>
    </>
  );
}

const styles = StyleSheet.create({
  bar: {
    flex: 1,
    backgroundColor: whiteTrack,
  },
  percent: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '600',
    textAlign: 'right',
  },
});
