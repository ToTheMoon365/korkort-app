import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { colours } from '../design/tokens';
import { Hairline, WhiteCard } from '../design/WhiteCard';
import { ringGreen } from '../home/headField';
import { PartDrawing } from '../home/PartDrawing';
import { ProgressDrawing } from '../home/ProgressDrawing';
import { Marked } from '../practice/PracticeDrawings';

import { wayArt, WayRow } from './WayRow';

/** The parts of the chance to pass, as on Framsteg (C58), and from how many the app says provklar: nine of ten. */
const parts = 10;
const provklarFrom = 9;

/** How the app says when the learner is ready: what Din plan does each day, and what Framsteg shows. */
export function ReadyCard() {
  const { t } = useTranslation();
  const fit = useFit();
  const size = wayArt * fit;
  const plan = { name: t('home.parts.plan'), line: t('purchase.ready.plan') };
  const progress = { name: t('start.progress'), line: t('purchase.ready.progress') };
  return (
    <WhiteCard title={t('purchase.ready.title')} testID="ready-card">
      <WayRow
        art={
          <Marked size={size}>
            <PartDrawing part="plan" size={size} share={0.5} />
          </Marked>
        }
        {...plan}
        spoken={`${plan.name}. ${plan.line}.`}
        testID="ready-plan"
      />
      <Hairline />
      <WayRow
        art={
          <Marked size={size}>
            <ProgressDrawing size={size} />
          </Marked>
        }
        {...progress}
        spoken={`${progress.name}. ${progress.line}.`}
        testID="ready-progress"
      />
      <Chance />
    </WhiteCard>
  );
}

/** The ten parts of the chance to pass, green up to the line from which the app says provklar. */
function Chance() {
  const { t } = useTranslation();
  const fit = useFit();
  return (
    <View
      style={{ marginTop: 10 * fit, marginHorizontal: 16 * fit, marginBottom: 6 * fit }}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <View style={[styles.parts, { gap: 5 * fit }]}>
        {Array.from({ length: parts }, (_, index) => (
          <View
            key={index}
            style={[
              styles.part,
              { height: 11 * fit, borderRadius: 5.5 * fit },
              index < provklarFrom && styles.done,
            ]}
          />
        ))}
      </View>
      <View style={[styles.line, { top: -5 * fit, height: 21 * fit }]} />
      <View style={[styles.under, { marginTop: 9 * fit }]}>
        <AppText style={styles.word} numberOfLines={1}>
          {t('plan.title.provklar')}
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  parts: {
    flexDirection: 'row',
  },
  part: {
    flex: 1,
    backgroundColor: '#ebe5da',
  },
  done: {
    backgroundColor: ringGreen,
  },
  line: {
    position: 'absolute',
    start: '90%',
    width: 1.5,
    marginStart: -0.75,
    borderRadius: 1,
    backgroundColor: colours.text,
  },
  // The word stands in the middle under the line, or ends with the parts when it is wider than its place there.
  under: {
    alignSelf: 'flex-end',
    minWidth: '20%',
    alignItems: 'center',
  },
  word: {
    fontSize: 13,
    lineHeight: 18,
  },
});
