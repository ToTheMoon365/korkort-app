// A flag (C42, SWR-APP-203): a short word or count in the colour of its
// meaning on a light ground of the same colour, with a dot before it, or for
// a moment the symbol of its state (C33), so that the colour is never the
// only sign (D-166). Red marks only what is wrong, orange a gap or what to
// read again, green what is understood or done, and grey what is not done
// or paused, as plan.js in docs/06-ux/mockups/src/home draws them.
import type { MomentState } from '@teoriproffs/core';
import { StyleSheet, View } from 'react-native';

import { StateSymbol } from '../book/StateSymbol';
import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { fontSizes, meaningColours, type Meaning } from '../design/tokens';

/** The meaning of a moment's state, whose flag carries the state's own symbol. */
export const meaningOfState: Readonly<Record<MomentState, Meaning>> = {
  understood: 'good',
  'partly understood': 'gap',
  'not understood': 'wrong',
  'not done': 'quiet',
};

interface FlagProps {
  meaning: Meaning;
  text: string;
  /** The larger flag, such as Paus under the title of Din plan. */
  large?: boolean;
  /**
   * On a tile or in a row of a list: the dot and the words without the
   * ground, at the size of the line beside them (C42).
   */
  bare?: boolean;
  /** The state of a moment, whose symbol stands in place of the dot. */
  state?: MomentState;
  testID?: string;
}

export function Flag({ meaning, text, large = false, bare = false, state, testID }: FlagProps) {
  const fit = useFit();
  const look = meaningColours[meaning];
  const dot = (large ? 8 : 7) * fit;
  return (
    <View
      style={[
        styles.flag,
        bare
          ? { gap: 6 * fit }
          : {
              minHeight: (large ? 28 : 24) * fit,
              borderRadius: (large ? 14 : 12) * fit,
              paddingStart: (large ? 10 : 8) * fit,
              paddingEnd: (large ? 11 : 9) * fit,
              gap: 6 * fit,
              backgroundColor: look.ground,
            },
      ]}
      testID={testID}
    >
      {state === undefined ? (
        <View
          style={{ width: dot, height: dot, borderRadius: dot / 2, backgroundColor: look.mark }}
        />
      ) : (
        <StateSymbol state={state} size={13} />
      )}
      <AppText
        style={[
          styles.text,
          { color: look.ink, fontSize: bare ? fontSizes.small : large ? 14 : 13 },
        ]}
      >
        {text}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  flag: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
  },
  text: {
    fontWeight: '600',
  },
});
