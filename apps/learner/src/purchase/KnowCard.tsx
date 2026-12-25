import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { colours, fontSizes } from '../design/tokens';
import { WhiteCard } from '../design/WhiteCard';

import { devicesPerAccount } from './guarantee';

/** What is good to know before a purchase: what stays, on how many devices, and who should ask first. */
export function KnowCard() {
  const { t } = useTranslation();
  const fit = useFit();
  const facts = [
    { name: t('purchase.know.kept'), line: t('purchase.know.keptLine') },
    {
      name: t('purchase.know.devices'),
      line: t('purchase.know.devicesLine', { devices: devicesPerAccount }),
    },
    { name: t('purchase.know.young'), line: t('purchase.know.youngLine') },
  ];
  return (
    <WhiteCard title={t('purchase.know.title')} padded testID="know-card">
      {facts.map(({ name, line }, place) => (
        <View
          key={name}
          accessible
          accessibilityLabel={`${name.replace(/[?.]$/u, '')}. ${line}`}
          style={[
            { paddingTop: (place === 0 ? 0 : 10) * fit, paddingBottom: 10 * fit },
            place > 0 && styles.line,
          ]}
        >
          <AppText style={styles.name}>{name}</AppText>
          <AppText style={styles.what}>{line}</AppText>
        </View>
      ))}
    </WhiteCard>
  );
}

const styles = StyleSheet.create({
  line: {
    borderTopWidth: 1,
    borderTopColor: '#f0ebe3',
  },
  name: {
    fontSize: fontSizes.body,
    lineHeight: 22,
    fontWeight: '600',
  },
  what: {
    color: colours.mutedText,
    fontSize: 14,
    lineHeight: 20,
  },
});
