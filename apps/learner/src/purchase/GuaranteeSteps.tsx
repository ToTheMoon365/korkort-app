import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { Steps } from '../design/Steps';
import { colours } from '../design/tokens';
import { WhiteCard } from '../design/WhiteCard';

import { guaranteeDays, guaranteeWindow } from './guarantee';
import { day } from './wayLook';

/** When the guarantee holds and what the learner does to get it, in three steps (SWR-APP-307). */
export function GuaranteeSteps() {
  const { t } = useTranslation();
  const fit = useFit();
  return (
    <>
      <WhiteCard padded testID="guarantee-steps">
        {/* The card has no title, so the first step stands as far from its top as the last from its foot. */}
        <View style={{ paddingTop: 9 * fit }}>
          <Steps
            steps={[
              {
                name: t('purchase.sure.said'),
                line: t('purchase.sure.saidLine', { days: guaranteeWindow }),
              },
              { name: t('purchase.sure.result'), line: t('purchase.sure.resultLine') },
              {
                name: t('purchase.sure.more', { days: guaranteeDays }),
                line: t('purchase.sure.moreLine'),
              },
            ]}
            look={{ round: '#3b6ea8', line: day.pill }}
          />
        </View>
      </WhiteCard>
      <AppText style={[styles.note, { marginTop: 14 * fit }]}>{t('purchase.sure.note')}</AppText>
    </>
  );
}

const styles = StyleSheet.create({
  note: {
    color: colours.mutedText,
    fontSize: 15,
    lineHeight: 22,
  },
});
