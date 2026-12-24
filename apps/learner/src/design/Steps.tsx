import { StyleSheet, View } from 'react-native';

import { AppText } from './AppText';
import { useFit } from './fit';
import { colours, fontSizes } from './tokens';

interface StepsProps {
  steps: readonly { name: string; line: string }[];
  /** The round of each number, and the line between them, in the part's colours. */
  look: { round: string; line: string };
}

/**
 * Numbered steps down a line in a white card, each with a name and a line
 * under it: how an exam goes on Prov (S33), and how the picture grows on
 * Framsteg (S16).
 */
export function Steps({ steps, look }: StepsProps) {
  return steps.map((step, place) => (
    <Step
      key={place}
      number={place + 1}
      name={step.name}
      line={step.line}
      last={place === steps.length - 1}
      look={look}
    />
  ));
}

function Step({
  number,
  name,
  line,
  last,
  look,
}: {
  number: number;
  name: string;
  line: string;
  last: boolean;
  look: StepsProps['look'];
}) {
  const fit = useFit();
  const round = 28 * fit;
  return (
    <View
      accessible
      accessibilityLabel={`${String(number)}. ${name}. ${line}`}
      style={[styles.step, { gap: 14 * fit, paddingBottom: (last ? 4 : 14) * fit }]}
    >
      {last ? null : (
        <View
          style={[
            styles.line,
            {
              start: 13 * fit,
              top: 32 * fit,
              bottom: 2 * fit,
              width: 2 * fit,
              backgroundColor: look.line,
            },
          ]}
        />
      )}
      <View
        style={[
          styles.round,
          { width: round, height: round, borderRadius: round / 2, backgroundColor: look.round },
        ]}
      >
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
  },
  round: {
    alignItems: 'center',
    justifyContent: 'center',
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
