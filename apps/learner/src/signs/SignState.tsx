// What the learner knows of a road sign, or of a group of signs, on the pages
// of Vägmärken (SWR-APP-270, D-196). A sign has the same four symbols as a
// moment of Teorikunskap (C33), with words of its own: Kan, På väg, Öva igen
// and Ny.
import type { MomentState, SignState } from '@teoriproffs/core';
import { useTranslation } from 'react-i18next';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { StateSymbol } from '../book/StateSymbol';
import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { colours, meaningColours, pageMargin, spacing } from '../design/tokens';

/** The states from what the learner knows to what is new, as the bar of a group has them. */
export const signStates: readonly SignState[] = ['known', 'started', 'missed', 'new'];

/** The state of a moment whose symbol a sign's state has. */
const symbols: Readonly<Record<SignState, MomentState>> = {
  known: 'understood',
  started: 'partly understood',
  missed: 'not understood',
  new: 'not done',
};

/** The colours of the states: green, orange, red and quiet. */
export const signStateColours = {
  known: meaningColours.good,
  started: meaningColours.gap,
  missed: meaningColours.wrong,
  new: meaningColours.quiet,
} as const;

/** The word of a state, such as Öva igen. */
export function useSignStateWord(): (state: SignState) => string {
  const { t } = useTranslation();
  return (state) => t(`signs.states.${state}`);
}

export function SignStateSymbol({ state, size }: { state: SignState; size: number }) {
  return <StateSymbol state={symbols[state]} size={size} />;
}

/** The symbol of a sign's state on the outer corner of its tile. A new sign has none. */
export function SignCorner({ state, size, out }: { state: SignState; size: number; out: number }) {
  const fit = useFit();
  if (state === 'new') return null;
  return (
    <View style={[styles.corner, { top: -out * fit, start: -out * fit }]}>
      <SignStateSymbol state={state} size={size} />
    </View>
  );
}

/** About how wide a letter of the counts is, in dp, to tell whether they all fit on one row of a card. */
const letterWidth = 7.3;

interface SignTallyProps {
  counts: Readonly<Record<SignState, number>>;
  /** The states to count, in their order. */
  states: readonly SignState[];
  /** Whether the counts stand from side to side of a card, two by two where one row is too narrow, or one after the other. */
  spread?: boolean;
  /** The room over them, in dp at a fit of 1. */
  over: number;
  testID: string;
}

/** How many signs are in each state, each with its symbol: 14 kan, 5 på väg, 3 öva igen, 24 nya. */
export function SignTally({ counts, states, spread = false, over, testID }: SignTallyProps) {
  const { t } = useTranslation();
  const fit = useFit();
  const { width, fontScale } = useWindowDimensions();
  const tally = states.map((state) => ({ state, word: t(`signs.tally.${state}`) }));
  const letters = tally
    .map(({ state, word }) => `${String(counts[state])} ${word}`)
    .join('').length;
  const needs = letters * letterWidth * fontScale + states.length * 18 + (states.length - 1) * 4;
  const inPairs = spread && needs > width / fit - 2 * (pageMargin + spacing.m);
  return (
    <View
      style={[
        styles.tally,
        spread && styles.spread,
        {
          marginTop: over * fit,
          columnGap: (inPairs ? 0 : spread ? 4 : 16) * fit,
          rowGap: 4 * fit,
        },
      ]}
      testID={testID}
    >
      {tally.map(({ state, word }) => (
        <View
          key={state}
          style={[styles.count, inPairs && styles.half, { gap: (spread ? 4 : 6) * fit }]}
        >
          <SignStateSymbol state={state} size={spread ? 14 : 16} />
          <AppText style={styles.words}>
            <AppText style={styles.number}>{counts[state]}</AppText>
            {` ${word}`}
          </AppText>
        </View>
      ))}
    </View>
  );
}

/** What screen readers hear for the counts, such as 14 kan, 5 på väg, 3 öva igen, 24 nya. */
export function useSpokenTally(): (
  counts: Readonly<Record<SignState, number>>,
  states?: readonly SignState[],
) => string {
  const { t } = useTranslation();
  return (counts, states = signStates) =>
    states.map((state) => `${String(counts[state])} ${t(`signs.tally.${state}`)}`).join(', ');
}

const styles = StyleSheet.create({
  corner: {
    position: 'absolute',
    borderRadius: 100,
    backgroundColor: colours.surface,
    boxShadow: '0 1px 3px rgba(30, 42, 59, 0.18)',
  },
  tally: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
  },
  spread: {
    justifyContent: 'space-between',
  },
  count: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  half: {
    width: '50%',
  },
  words: {
    fontSize: 14,
    lineHeight: 20,
  },
  number: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600',
  },
});
