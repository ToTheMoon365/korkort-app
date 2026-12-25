// The white cards of the parts' pages, as Övning (S43, S44) and Prov (S33,
// S14) have them (practice.css and exam.css in docs/06-ux/mockups/src/home,
// D-175, D-184): a card on the milk white with its name inside and, where its
// bars have a pass mark, the legend of the tick; rows with a drawing, a name,
// a line and a chevron in the part's ink, or a switch; rows with a name over
// a bar; and the hairline between two rows.
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import { createContext, use, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from './AppText';
import { useFit } from './fit';
import { Icon } from './Icon';
import { Pressable, type Feel } from './Pressable';
import { PressGround } from './PressGround';
import { Switch } from './Switch';
import { colours, fontSizes, minTouchSize } from './tokens';

/**
 * The track of a bar on a white card. It is the tint of a press, so that the
 * track still shows on the ground of a row that the learner presses.
 */
export const whiteTrack = colours.pressGround;

/** How far a card stands under what is over it, in dp at a fit of 1. */
export const cardGap = 12;

/** How far the content of a padded card stands from the card's sides, in dp at a fit of 1. */
const cardPadding = 16;

/**
 * How far the ground of a press keeps from the sides of a card, in dp at a fit
 * of 1, as the step of now does in Din plan.
 */
const groundInset = 8;

/** How far it keeps from the lines over and under a row, so that it never touches them. */
const groundApart = 3;

/** How far the rows of a card stand from its sides. */
const RowsFrom = createContext(0);

interface WhiteCardProps {
  /** The name of the card, or undefined for a card whose rows need none. */
  title?: string;
  /**
   * What a mark on the card is, at the end of the head, and what screen readers
   * hear for it. The mark is the tick on the card's bars, unless it has another.
   */
  legend?: { text: string; spoken: string; mark?: ReactNode };
  /** What stands at the end of the head instead of a legend, such as that everything is saved. */
  end?: ReactNode;
  /** Whether the content stands inside the card's padding, as bars do, or reaches its edges, as rows do. */
  padded?: boolean;
  /** A row of its own at the foot of the card, which reaches the card's lower edge. */
  foot?: ReactNode;
  children: ReactNode;
  testID?: string;
}

/** A white card, a gap under what stands over it. */
export function WhiteCard({
  title,
  legend,
  end,
  padded = false,
  foot,
  children,
  testID,
}: WhiteCardProps) {
  const fit = useFit();
  return (
    <View
      style={[
        styles.card,
        {
          marginTop: cardGap * fit,
          borderRadius: 24 * fit,
          paddingTop: (title === undefined ? 5 : 2) * fit,
          paddingBottom: foot === undefined ? (padded ? 10 : title === undefined ? 5 : 6) * fit : 0,
          paddingHorizontal: padded ? cardPadding * fit : 0,
        },
      ]}
      testID={testID}
    >
      {title === undefined ? null : (
        <View
          style={[
            styles.head,
            { minHeight: 48 * fit, gap: 12 * fit, paddingHorizontal: padded ? 0 : 16 * fit },
          ]}
        >
          <AppText accessibilityRole="header" style={styles.headText}>
            {title}
          </AppText>
          {legend === undefined ? null : (
            <View
              style={[styles.legend, { gap: 7 * fit }]}
              accessible
              accessibilityLabel={legend.spoken}
            >
              {legend.mark ?? (
                <View
                  style={[styles.tick, { width: 2 * fit, height: 14 * fit, borderRadius: fit }]}
                />
              )}
              <AppText style={styles.legendText}>{legend.text}</AppText>
            </View>
          )}
          {end}
        </View>
      )}
      <RowsFrom value={padded ? cardPadding : 0}>
        {children}
        {foot}
      </RowsFrom>
    </View>
  );
}

/**
 * The ground of a press on a row of a white card: as far from the card's sides
 * on every card, and apart from the lines that part the rows, where they do.
 */
export function RowGround({ pressed, lines = false }: { pressed: boolean; lines?: boolean }) {
  const inset = groundInset - use(RowsFrom);
  const apart = lines ? groundApart : 0;
  return <PressGround pressed={pressed} start={inset} end={inset} top={apart} bottom={apart} />;
}

interface CardRowProps {
  /** The drawing before the name, which rounds its own corners. */
  art: ReactNode;
  name: string;
  /** The line under the name: a text, or a flag. */
  line: ReactNode;
  /** What screen readers hear after the name, when the line is not a text. */
  spoken?: string;
  /** The part's ink, which draws the chevron. */
  ink: string;
  /** Whether what the row sets is on, for a row that is a switch itself and opens nothing (C65). */
  on?: boolean;
  /** The haptic of the press, unless the row gives that of its kind. */
  feel?: Feel;
  /** What a tap does. A row without it is grey and cannot be chosen. */
  onPress: (() => void) | undefined;
  testID: string;
}

/** A row of a white card: a drawing, a name with a line under it, and a chevron or a switch. */
export function CardRow({ art, name, line, spoken, ink, on, feel, onPress, testID }: CardRowProps) {
  const fit = useFit();
  const open = onPress !== undefined;
  const lineText = typeof line === 'string' ? line : spoken;
  return (
    <Pressable
      accessibilityRole={on === undefined ? 'button' : 'switch'}
      accessibilityLabel={lineText === undefined ? name : `${name}, ${lineText}`}
      accessibilityState={on === undefined ? { disabled: !open } : { checked: on }}
      feel={feel}
      disabled={!open}
      onPress={onPress}
      style={[
        styles.row,
        { minHeight: 66 * fit, gap: 14 * fit, paddingStart: 12 * fit, paddingEnd: 14 * fit },
      ]}
      testID={testID}
    >
      {({ pressed }) => (
        <>
          <RowGround pressed={pressed} lines />
          {art}
          <View style={styles.rowText}>
            <AppText style={[styles.name, !open && styles.muted]}>{name}</AppText>
            {typeof line === 'string' ? (
              <AppText style={styles.line} numberOfLines={1}>
                {line}
              </AppText>
            ) : (
              line
            )}
          </View>
          {on !== undefined ? (
            <Switch on={on} />
          ) : open ? (
            <Icon icon={ChevronRight} directional colour={ink} size={20} />
          ) : null}
        </>
      )}
    </Pressable>
  );
}

/** The hairline between two rows, from where their names start to where the rows' content ends. */
export function Hairline({ start = 70 }: { start?: number }) {
  const fit = useFit();
  const end = use(RowsFrom) > 0 ? 0 : 14;
  return (
    <View
      style={[styles.hairline, { marginStart: start * fit, marginEnd: end * fit, height: fit }]}
    />
  );
}

interface BarRowProps {
  /** The name over the bar, such as a test area's name or the day of an exam. */
  name: ReactNode;
  /** The bar with its figure. */
  meter: ReactNode;
  /** What screen readers hear for the row, which says the bar in words. */
  spoken: string;
  /** The part's ink, which draws the chevron of a row that opens something. */
  ink?: string;
  /** What a tap does. Without it the row only shows its bar. */
  onPress?: () => void;
  /** Whether a row that can open something has nothing to open now. */
  disabled?: boolean;
  testID: string;
}

/** A row of a white card with a name over its bar. */
export function BarRow({
  name,
  meter,
  spoken,
  ink,
  onPress,
  disabled = false,
  testID,
}: BarRowProps) {
  const fit = useFit();
  const size = {
    minHeight: minTouchSize * fit,
    paddingTop: 7 * fit,
    paddingBottom: 9 * fit,
  };
  const content = (
    <>
      <View style={[styles.barName, { gap: 8 * fit }]}>
        <View style={styles.rowText}>{name}</View>
        {onPress === undefined || disabled ? null : (
          <Icon icon={ChevronRight} directional colour={ink} size={18} />
        )}
      </View>
      <View style={[styles.meter, { gap: 12 * fit, minHeight: 20 * fit, marginTop: 7 * fit }]}>
        {meter}
      </View>
    </>
  );
  if (onPress === undefined) {
    return (
      <View accessible accessibilityLabel={spoken} style={size} testID={testID}>
        {content}
      </View>
    );
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={spoken}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={size}
      testID={testID}
    >
      {({ pressed }) => (
        <>
          <RowGround pressed={pressed} />
          {content}
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colours.surface,
    boxShadow: '0 1px 2px rgba(30, 42, 59, 0.05), 0 8px 22px rgba(30, 42, 59, 0.07)',
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headText: {
    flexShrink: 1,
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '600',
  },
  legend: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  tick: {
    backgroundColor: colours.text,
    opacity: 0.6,
  },
  legendText: {
    color: colours.mutedText,
    fontSize: 13,
    lineHeight: 18,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rowText: {
    flex: 1,
    minWidth: 0,
  },
  name: {
    fontSize: fontSizes.body,
    lineHeight: 22,
    fontWeight: '600',
  },
  muted: {
    color: colours.mutedText,
  },
  line: {
    color: colours.mutedText,
    fontSize: 14,
    lineHeight: 20,
  },
  hairline: {
    backgroundColor: '#f0ebe3',
  },
  barName: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  meter: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
