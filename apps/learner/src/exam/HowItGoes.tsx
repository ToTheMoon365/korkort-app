import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { colours, fontSizes } from '../design/tokens';
import { WhiteCard } from '../design/WhiteCard';

import { examLook, filledColour } from './examLook';

/**
 * How an exam goes, on Prov before the learner's first one (SWR-APP-243): the
 * questions, the submission with its result, and the practice of the
 * mistakes, as three numbered steps down a line, where Dina prov will stand.
 */
export function HowItGoes({ questions }: { questions: number }) {
  const { t } = useTranslation();
  const steps = [
    { name: t('exam.page.howAnswer', { questions }), line: t('exam.page.howAnswerLine') },
    { name: t('exam.page.howSubmit'), line: t('exam.page.howSubmitLine') },
    { name: t('exam.page.howPractise'), line: t('exam.page.howPractiseLine') },
  ];
  return (
    <WhiteCard title={t('exam.page.how')} padded testID="exam-how">
      {steps.map((step, place) => (
        <Step
          key={place}
          number={place + 1}
          name={step.name}
          line={step.line}
          last={place === steps.length - 1}
        />
      ))}
    </WhiteCard>
  );
}

function Step({
  number,
  name,
  line,
  last,
}: {
  number: number;
  name: string;
  line: string;
  last: boolean;
}) {
  const fit = useFit();
  const round = 28 * fit;
  return (
    <View
      accessible
      accessibilityLabel={`${String(number)}. ${name}. ${line}`}
      style={[styles.step, { gap: 14 * fit, paddingBottom: (last ? 0 : 14) * fit }]}
    >
      {last ? null : (
        <View
          style={[styles.line, { start: 13 * fit, top: 32 * fit, bottom: 2 * fit, width: 2 * fit }]}
        />
      )}
      <View style={[styles.round, { width: round, height: round, borderRadius: round / 2 }]}>
        <AppText style={styles.number}>{String(number)}</AppText>
      </View>
      <View style={styles.texts}>
        <AppText style={[styles.name, { marginTop: 3 * fit }]}>{name}</AppText>
        <AppText style={[styles.what, { marginTop: fit }]}>{line}</AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  step: {
    flexDirection: 'row',
  },
  line: {
    position: 'absolute',
    borderRadius: 1,
    backgroundColor: examLook.pill,
  },
  round: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: filledColour,
  },
  number: {
    color: colours.surface,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600',
  },
  texts: {
    flex: 1,
    minWidth: 0,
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
