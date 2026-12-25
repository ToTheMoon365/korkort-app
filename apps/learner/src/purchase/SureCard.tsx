import ChevronRight from 'lucide-react-native/icons/chevron-right';
import { useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { dayAndMonth } from '../dates';
import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { Icon } from '../design/Icon';
import { Pressable } from '../design/Pressable';
import { colours, pageMargin, partSizes } from '../design/tokens';
import { RowGround, WhiteCard } from '../design/WhiteCard';
import { headColours } from '../home/headField';
import { useLanguage } from '../i18n/LanguageProvider';
import { initialOf, learnerAnswers } from '../newLearner/answers';
import { LearnerCard } from '../newLearner/LearnerCard';

import { guaranteeDays } from './guarantee';

/**
 * The learner's card in dp at a fit of 1: as wide as in the design, and
 * narrower on a narrow phone, where each sentence beside it keeps to one row.
 */
const licence = { widest: 96, narrowest: 68, apart: 14, outside: 8, sentence: 210 } as const;

/**
 * The guarantee on the learner's own card, with the check that waits for them
 * (SWR-APP-307): who was provklar and does not pass gets more days without
 * paying, until they pass. Its terms open in a sheet.
 */
export function SureCard({ onHow }: { onHow: () => void }) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const { width } = useWindowDimensions();
  const fit = useFit();
  const room = width / fit - 2 * pageMargin - 2 * 16;
  const left = room - licence.sentence - licence.apart + licence.outside;
  const card = Math.max(licence.narrowest, Math.min(licence.widest, left));
  const { name, picture, test } = useSyncExternalStore(
    learnerAnswers.subscribe,
    learnerAnswers.get,
  );
  return (
    <WhiteCard title={t('purchase.sure.title')} padded testID="sure-card">
      <View style={[styles.promise, { gap: licence.apart * fit, paddingBottom: 12 * fit }]}>
        <View
          style={{ marginStart: -licence.outside * fit }}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          <LearnerCard
            width={card * fit}
            name={name}
            letter={initialOf(name)}
            picture={picture}
            licence={{ mark: 'B', name: t('welcome.packages.car'), vehicle: 'car' }}
            test={
              test === '' ? '' : t('newLearner.testOnCard', { day: dayAndMonth(test, language) })
            }
            check={1}
          />
        </View>
        <AppText style={styles.text}>
          {`${t('purchase.sure.text', { days: guaranteeDays })}\n${t('purchase.sure.until')}`}
        </AppText>
      </View>
      <View style={[styles.line, { height: fit, marginHorizontal: -16 * fit }]} />
      <Pressable
        accessibilityRole="button"
        onPress={onHow}
        style={[styles.how, { minHeight: 48 * fit, marginBottom: -10 * fit }]}
        testID="sure-how"
      >
        {({ pressed }) => (
          <>
            <RowGround pressed={pressed} lines />
            <AppText style={styles.howText}>{t('purchase.sure.how')}</AppText>
            <Icon icon={ChevronRight} directional colour={headColours.ink} size={18} />
          </>
        )}
      </Pressable>
    </WhiteCard>
  );
}

const styles = StyleSheet.create({
  promise: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  text: {
    flex: 1,
    fontSize: partSizes.moment,
    lineHeight: 22,
  },
  line: {
    backgroundColor: '#f0ebe3',
  },
  how: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  howText: {
    flexShrink: 1,
    color: colours.accent,
    fontSize: partSizes.moment,
    fontWeight: '600',
  },
});
