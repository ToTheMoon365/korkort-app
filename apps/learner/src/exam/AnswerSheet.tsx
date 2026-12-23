// The answer sheet of an exam (C18, exam.js in docs/06-ux/mockups/src/home,
// D-184), which Prov's drawing on Home shows: a bubble for each question with
// its number, in rows of seven, so that the whole exam shows at once. During
// the exam a bubble fills in when its question has an answer, and a marked
// question has a flag on its corner. After it, the same sheet comes back
// corrected: the wrong answers stand out in red, and the right ones step back
// in a pale green. A legend names the kinds, and screen readers hear each
// question with its state, so that colour is never the only sign.
import { Pressable, StyleSheet, View, type ViewStyle } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { examStepHaptic } from '../design/haptics';
import { colours, meaningColours } from '../design/tokens';

import { filledColour } from './examLook';

/** How a question stands: during the exam answered or open, and corrected right, wrong or without an answer. */
type BubbleState = 'answered' | 'open' | 'right' | 'wrong' | 'none';

/** The bubbles of a row, and their size in dp at a fit of 1. */
const inRow = 7;
const bubbleSize = 38;
/** The room between two rows, half of which belongs to the touch target of each. */
const rowGap = 6;

interface Look {
  fill: string;
  ink: string;
  /** The line round a bubble without an answer. */
  ring?: { width: number; colour: string };
}

const looks: Readonly<Record<BubbleState, Look>> = {
  answered: { fill: filledColour, ink: colours.surface },
  open: { fill: colours.surface, ink: colours.text, ring: { width: 1.6, colour: '#a9a3b8' } },
  right: { fill: '#dcefe2', ink: meaningColours.good.ink },
  wrong: { fill: meaningColours.wrong.mark, ink: colours.surface },
  none: {
    fill: colours.surface,
    ink: meaningColours.wrong.ink,
    ring: { width: 1.8, colour: meaningColours.wrong.mark },
  },
};

/** The fill and the ring of a bubble or of its dot in the legend. */
function looksOf(state: BubbleState, size: number): ViewStyle {
  const { fill, ring } = looks[state];
  return {
    width: size,
    height: size,
    borderRadius: size / 2,
    backgroundColor: fill,
    ...(ring === undefined ? {} : { borderWidth: ring.width, borderColor: ring.colour }),
  };
}

interface SheetQuestion {
  id: string;
  state: BubbleState;
  marked?: boolean;
  /** What screen readers call the question, with its state. */
  spoken: string;
}

interface AnswerSheetProps {
  questions: readonly SheetQuestion[];
  /** The kinds of bubbles that the sheet has, with their names. */
  legend: readonly { state: BubbleState | 'marked'; name: string }[];
  /** The place of the question that the learner came from, counted from 0. */
  current?: number;
  onOpen: (index: number) => void;
}

export function AnswerSheet({ questions, legend, current, onOpen }: AnswerSheetProps) {
  const fit = useFit();
  const rows = Array.from({ length: Math.ceil(questions.length / inRow) }, (_, row) =>
    questions.slice(row * inRow, (row + 1) * inRow),
  );
  return (
    <View
      style={[
        styles.card,
        {
          marginTop: 14 * fit,
          paddingTop: 12 * fit,
          paddingHorizontal: 14 * fit,
          paddingBottom: 14 * fit,
          borderRadius: 24 * fit,
        },
      ]}
      testID="answer-sheet"
    >
      {/* Screen readers hear the state with each question, so they skip the legend. */}
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={[styles.legend, { columnGap: 18 * fit, paddingHorizontal: 3 * fit }]}
        testID="answer-sheet-legend"
      >
        {legend.map(({ state, name }) => (
          <View key={state} style={[styles.kind, { gap: 6 * fit }]}>
            {state === 'marked' ? (
              <CornerFlag size={15 * fit} />
            ) : (
              <View style={looksOf(state, 13 * fit)} />
            )}
            <AppText style={styles.kindName}>{name}</AppText>
          </View>
        ))}
      </View>
      <View style={{ marginTop: 10 * fit, gap: rowGap * fit }}>
        {rows.map((row, at) => (
          <View key={row[0]?.id} style={styles.row}>
            {row.map((question, place) => (
              <Bubble
                key={question.id}
                question={question}
                number={at * inRow + place + 1}
                current={at * inRow + place === current}
                onOpen={onOpen}
              />
            ))}
            {/* The bubbles of a last row that is not full stand under those above it. */}
            {Array.from({ length: inRow - row.length }, (_, place) => (
              <View key={`empty-${String(place)}`} style={{ width: bubbleSize * fit }} />
            ))}
          </View>
        ))}
      </View>
    </View>
  );
}

function Bubble({
  question,
  number,
  current,
  onOpen,
}: {
  question: SheetQuestion;
  number: number;
  current: boolean;
  onOpen: (index: number) => void;
}) {
  const fit = useFit();
  const size = bubbleSize * fit;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={question.spoken}
      accessibilityState={current ? { selected: true } : undefined}
      hitSlop={{
        top: (rowGap / 2) * fit,
        bottom: (rowGap / 2) * fit,
        left: 4 * fit,
        right: 4 * fit,
      }}
      onPress={() => {
        examStepHaptic();
        onOpen(number - 1);
      }}
      style={{ width: size, height: size }}
      testID={`sheet-${String(number)}`}
    >
      {({ pressed }) => (
        <>
          <View style={[styles.bubble, looksOf(question.state, size), pressed && styles.pressed]}>
            <AppText style={[styles.number, { color: looks[question.state].ink }]}>
              {String(number)}
            </AppText>
          </View>
          {current ? (
            <View
              style={[
                styles.current,
                {
                  top: -3.5 * fit,
                  bottom: -3.5 * fit,
                  start: -3.5 * fit,
                  end: -3.5 * fit,
                  borderRadius: size,
                  borderWidth: 2 * fit,
                },
              ]}
              testID={`sheet-${String(number)}-current`}
            />
          ) : null}
          {question.marked === true ? (
            <View
              style={[styles.flag, { top: -4 * fit, end: -4 * fit }]}
              testID={`sheet-${String(number)}-marked`}
            >
              <CornerFlag size={18 * fit} />
            </View>
          ) : null}
        </>
      )}
    </Pressable>
  );
}

/** The flag of a marked question on the corner of its bubble, white on orange with a white edge. */
function CornerFlag({ size }: { size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Circle cx={12} cy={12} r={12} fill={colours.surface} />
      <Circle cx={12} cy={12} r={10.4} fill={meaningColours.gap.mark} />
      <Path
        d="M9 18V6.6C11 5.4 13 7.8 16.4 6.6V12.6C13 13.8 11 11.4 9 12.6"
        fill={colours.surface}
        stroke={colours.surface}
        strokeWidth={1.7}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </Svg>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colours.surface,
    boxShadow: '0 1px 2px rgba(30, 42, 59, 0.05), 0 8px 22px rgba(30, 42, 59, 0.07)',
  },
  legend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  kind: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  kindName: {
    color: colours.mutedText,
    fontSize: 13,
    lineHeight: 20,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  bubble: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.7,
  },
  number: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600',
    textAlign: 'center',
  },
  current: {
    position: 'absolute',
    borderColor: colours.text,
    pointerEvents: 'none',
  },
  flag: {
    position: 'absolute',
    borderRadius: 12,
    boxShadow: '0 1px 2px rgba(30, 42, 59, 0.22)',
    pointerEvents: 'none',
  },
});
