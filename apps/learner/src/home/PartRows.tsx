// The doors of the parts on Home (C37, D-163), as rowsCardC in doors2.js
// draws them: one white card with a row for each part, in the order that the
// learner uses them, each with its drawing on a tile in the part's colour,
// its name, a line made for the learner, with a flag in the colour of its
// meaning where the line has one (D-173), and a chevron in the part's ink, or
// a lock when the part needs an account or access. A hairline parts the rows.
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import Lock from 'lucide-react-native/icons/lock';
import { Fragment } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { Icon } from '../design/Icon';
import { Pressable } from '../design/Pressable';
import { PressGround } from '../design/PressGround';
import { colours, fontSizes, meaningColours, partSizes, type Meaning } from '../design/tokens';
import { Flag } from '../plan/Flag';

import { Gone } from './Gone';
import { PartDrawing } from './PartDrawing';
import { partColours, type Part } from './parts';

/** A door of a part other than Din plan, which has a card of its own (PlanCard). */
export interface PartRow {
  part: Exclude<Part, 'plan'>;
  /** The part's name, such as Teorikunskap. */
  name: string;
  /** A line made for the learner, such as how many moments they have understood. */
  line: string;
  /**
   * The word that ends the line in the colour of its meaning, such as godkänd
   * after Senaste provet on Prov's door (SWR-APP-251).
   */
  outcome?: { meaning: Meaning; word: string } | undefined;
  /**
   * A flag after the line in the colour of its meaning (C42), such as the
   * moments to read again on Teorikunskap's door (D-173).
   */
  flag?: { meaning: Meaning; text: string };
  locked: boolean;
  /** What TalkBack reads, which for a locked part says where its lock leads. */
  label: string;
  onPress: () => void;
}

/** The hairline between the rows, in the milk white's own shade. */
const hairline = '#eee8de';

/** The rows of the parts in one white card. */
export function PartRows({ rows }: { rows: readonly PartRow[] }) {
  const fit = useFit();
  return (
    <View style={[styles.shadow, { borderRadius: 24 * fit }]}>
      <View style={[styles.card, { borderRadius: 24 * fit, paddingVertical: 8 * fit }]}>
        {rows.map((row, index) => {
          const look = partColours[row.part];
          return (
            <Fragment key={row.part}>
              {index === 0 ? null : (
                <View style={[styles.hairline, { marginStart: 72 * fit, marginEnd: 14 * fit }]} />
              )}
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={row.label}
                onPress={row.onPress}
                style={[
                  styles.row,
                  // More air between the rows than the sheet drew (the PO, 2026-12-21).
                  {
                    minHeight: 78 * fit,
                    paddingStart: 12 * fit,
                    paddingEnd: 14 * fit,
                    paddingVertical: 14 * fit,
                    gap: 14 * fit,
                  },
                ]}
                testID={`door-${row.part}`}
              >
                {({ pressed }) => (
                  <>
                    <PressGround pressed={pressed} start={8} end={8} top={3} bottom={3} />
                    <View
                      style={[
                        styles.tile,
                        { width: 46 * fit, height: 46 * fit, borderRadius: 13 * fit },
                      ]}
                    >
                      <PartDrawing part={row.part} size={46 * fit} />
                    </View>
                    <View style={styles.words}>
                      <AppText style={styles.name}>{row.name}</AppText>
                      <View style={[styles.lines, { columnGap: 10 * fit }]}>
                        {row.line === '' ? null : (
                          <AppText style={styles.line} testID={`door-${row.part}-line`}>
                            {row.line}
                            {row.outcome === undefined ? null : (
                              <AppText
                                style={[
                                  styles.outcome,
                                  { color: meaningColours[row.outcome.meaning].ink },
                                ]}
                              >
                                {row.outcome.word}
                              </AppText>
                            )}
                          </AppText>
                        )}
                        {row.flag === undefined ? null : (
                          <Flag
                            meaning={row.flag.meaning}
                            text={row.flag.text}
                            bare
                            testID={`door-${row.part}-flag`}
                          />
                        )}
                      </View>
                    </View>
                    <Icon
                      icon={row.locked ? Lock : ChevronRight}
                      directional={!row.locked}
                      colour={look.ink}
                      size={20}
                      strokeWidth={2.2}
                      testID={`door-${row.part}-chevron`}
                    />
                  </>
                )}
              </Pressable>
            </Fragment>
          );
        })}
      </View>
      <Gone colour={colours.surface} style={{ borderRadius: 24 * fit }} />
    </View>
  );
}

const styles = StyleSheet.create({
  shadow: {
    backgroundColor: colours.surface,
    boxShadow: '0 1px 2px rgba(30, 42, 59, 0.05), 0 8px 22px rgba(30, 42, 59, 0.07)',
  },
  card: {
    overflow: 'hidden',
    backgroundColor: colours.surface,
  },
  hairline: {
    height: 1,
    backgroundColor: hairline,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  tile: {
    overflow: 'hidden',
  },
  words: {
    flex: 1,
  },
  lines: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
  },
  name: {
    fontSize: partSizes.lesson,
    fontWeight: '600',
    color: colours.text,
  },
  line: {
    fontSize: fontSizes.small,
    color: colours.mutedText,
  },
  outcome: {
    fontSize: fontSizes.small,
    fontWeight: '600',
  },
});
