import { useEffect, useState, type ReactNode } from 'react';
import {
  Modal,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
  type LayoutChangeEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { useLanguage } from '../i18n/LanguageProvider';

import { AppText } from './AppText';
import { Button } from './Button';
import { useFit } from './fit';
import { Pressable } from './Pressable';
import { PressGround } from './PressGround';
import { colours, minTouchSize, pageMargin, radius, spacing } from './tokens';
import { useOpenWindow } from './windowTurn';

/** The sheet comes up on the curve of the system's sheets (expo-animation skill)… */
const rise = { duration: 320, easing: Easing.bezier(0.32, 0.72, 0, 1) } as const;
/** How a panel comes up from the foot as the sheet does, such as the feedback of a check (S41). */
export const sheetRise = rise;
/**
 * …and goes down from rest, speeding up and then slowing, as the system's
 * sheets do when the dimmed screen is tapped. On the rising curve it fell a
 * fifth of the way in its first frame, which looked like a jump (D-141).
 */
const fall = { duration: 280, easing: Easing.bezier(0.42, 0, 0.58, 1) } as const;
/** How long the sheet takes to go out, after which the screen below can take the focus again. */
export const sheetLeaving = fall.duration;
/** The round top corners of the sheet. */
const corner = 2 * radius;

/**
 * Moves the sheet in or out, from 0, closed, to 1, open, and calls `closed`
 * when it has gone out. A worklet at the top, so that the React Compiler
 * leaves it.
 */
function sheetMotion(open: boolean, closed: () => void): number {
  const finish = (finished?: boolean) => {
    'worklet';
    if (finished === true && !open) scheduleOnRN(closed);
  };
  return withTiming(
    open ? 1 : 0,
    { ...(open ? rise : fall), reduceMotion: ReduceMotion.Never },
    finish,
  );
}

interface SheetFrameProps {
  open: boolean;
  /** Closes the sheet: after a tap on the dimmed screen. */
  onClose: () => void;
  /** What the phone's Back does, when it does not close the sheet at once, such as going back in it. */
  onBack?: (() => void) | undefined;
  /** The look of what comes up, such as its ground and its most height. */
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
  testID?: string | undefined;
}

/**
 * What every sheet of the app shares (C31): it comes up from the bottom over
 * the dimmed screen and goes back down, and a tap on the dimmed screen, the
 * phone's Back and the screen reader's escape gesture close it. With reduced
 * motion, it only fades.
 */
export function SheetFrame({
  open,
  onClose,
  onBack = onClose,
  style,
  children,
  testID,
}: SheetFrameProps) {
  const { height } = useWindowDimensions();
  const { direction } = useLanguage();
  const reduceMotion = useReducedMotion();
  // The sheet stays until it has gone out, after it was told to close.
  const [shown, setShown] = useState(open);
  if (open && !shown) setShown(true);
  useOpenWindow(shown);
  const on = useSharedValue(0);
  const sheetHeight = useSharedValue(height);

  useEffect(() => {
    on.set(
      sheetMotion(open, () => {
        setShown(false);
      }),
    );
  }, [open, on]);

  const scrimStyle = useAnimatedStyle(() => ({ opacity: on.get() }));
  const sheetStyle = useAnimatedStyle(() => ({
    opacity: reduceMotion ? on.get() : 1,
    transform: [{ translateY: reduceMotion ? 0 : (1 - on.get()) * sheetHeight.get() }],
  }));

  return (
    <Modal
      visible={shown}
      transparent
      animationType="none"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onBack}
    >
      <View style={[styles.root, { direction }]} testID={testID}>
        <Animated.View style={[styles.scrim, scrimStyle]}>
          {/* Screen readers close the sheet with its button, Back or the escape gesture. */}
          <Pressable
            style={styles.fill}
            accessible={false}
            importantForAccessibility="no"
            onPress={onClose}
            testID={testID === undefined ? undefined : `${testID}-scrim`}
          />
        </Animated.View>
        <Animated.View
          style={[style, sheetStyle]}
          onLayout={(event: LayoutChangeEvent) => {
            sheetHeight.set(event.nativeEvent.layout.height);
          }}
          accessibilityViewIsModal
          onAccessibilityEscape={onBack}
        >
          {children}
        </Animated.View>
      </View>
    </Modal>
  );
}

/** The most room that a sheet takes in height, which leaves the top of the screen under it in view. */
export function mostSheetHeight(window: number, top: number, fit: number): number {
  return window - top - spacing.l * fit;
}

/** The round top corners of a sheet, on the milk white of the screens. */
export function sheetGround(fit: number): ViewStyle {
  return {
    borderTopLeftRadius: corner * fit,
    borderTopRightRadius: corner * fit,
    backgroundColor: colours.background,
    overflow: 'hidden',
  };
}

/** The sheet's main button, whose label never breaks with `oneLine`, but gets smaller. */
interface SheetAction {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  oneLine?: boolean;
  testID?: string;
}

/**
 * A quiet link under the button, where the screen below has its own: in the
 * middle in the accent, or at the start in the muted text as a skip.
 */
export interface SheetLink {
  label: string;
  onPress: () => void;
  testID?: string;
  at?: 'middle' | 'start';
}

/** The phone's own bottom edge, without the keyboard, which Android counts into it while it is up. */
function useBareEdge(): number {
  const { bottom } = useSafeAreaInsets();
  const [least, setLeast] = useState(bottom);
  if (bottom < least) setLeast(bottom);
  return Math.min(bottom, least);
}

/**
 * The foot of a sheet: its main button where the screen below has its own,
 * and under it the room of a quiet link, also in a sheet that has none.
 */
export function SheetFoot({
  children,
  quiet,
  note,
  still = false,
}: {
  /** The main button. */
  children: ReactNode;
  quiet?: SheetLink | undefined;
  /** A short note under the link, in the middle. */
  note?: string | undefined;
  /** Whether it stands still while the keyboard comes over it, and does not go up with it. */
  still?: boolean;
}) {
  const insets = useSafeAreaInsets();
  const bare = useBareEdge();
  const fit = useFit();
  const atStart = quiet?.at === 'start';
  return (
    <View
      style={{
        paddingHorizontal: pageMargin * fit,
        paddingBottom: (still ? bare : insets.bottom) + spacing.s * fit,
      }}
    >
      {children}
      <View
        style={[
          styles.quiet,
          atStart && styles.start,
          { minHeight: minTouchSize * fit, marginTop: spacing.s * fit },
        ]}
      >
        {quiet === undefined ? null : (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={quiet.label}
            onPress={quiet.onPress}
            style={[
              styles.link,
              {
                minHeight: minTouchSize * fit,
                minWidth: minTouchSize * fit,
                paddingHorizontal: (atStart ? spacing.xs : spacing.m) * fit,
              },
            ]}
            testID={quiet.testID}
          >
            {({ pressed }) => (
              <>
                <PressGround
                  pressed={pressed}
                  start={atStart ? -spacing.s : 0}
                  end={atStart ? -spacing.s : 0}
                />
                <AppText variant="label" style={atStart ? styles.muted : styles.accent}>
                  {quiet.label}
                </AppText>
              </>
            )}
          </Pressable>
        )}
      </View>
      {note === undefined ? null : (
        <AppText style={[styles.note, { marginTop: 2 * fit }]} testID="sheet-note">
          {note}
        </AppText>
      )}
    </View>
  );
}

/** The room round the content of a sheet, over its foot. */
export function sheetRoom(fit: number): ViewStyle {
  return {
    paddingTop: spacing.l * fit,
    paddingHorizontal: pageMargin * fit,
    paddingBottom: spacing.m * fit,
  };
}

/**
 * A sheet of the app's own (C31), such as the calendar of the test day or why
 * S31 asks: it comes up from the bottom over a dimmed screen, on the milk
 * white of the screens, with a title, its content, and at the bottom its
 * main button and a quiet link where the screen below has its own, so that
 * the button takes the place of the screen's button and the link the place
 * and look of the screen's link. When the sheet has no link, the link's room
 * stays. A tap on the dimmed screen, the phone's Back
 * and the screen reader's escape gesture close it, as the main button does.
 * Its content scrolls when it is taller than the screen, as at a large text
 * size. A drawing may stand above the title or beside it, one row under it,
 * and a note under the link, as in the sheet of a step of Din plan (C43).
 * With reduced motion, it only fades.
 */
export function Sheet({
  open,
  onClose,
  title,
  line,
  beside,
  figure,
  art,
  action,
  quiet,
  note,
  still = false,
  children,
  testID,
}: {
  open: boolean;
  /** Closes the sheet: after a tap on the dimmed screen or the phone's Back. */
  onClose: () => void;
  title: string;
  /** One short row under the title. */
  line?: string;
  /** What stands beside the title and its row, such as the learner's card in the settings (S24). */
  beside?: ReactNode;
  /** A figure at the end of the title's line, such as the share of a test area (S48). */
  figure?: ReactNode;
  /** A drawing above the title. */
  art?: ReactNode;
  action: SheetAction;
  quiet?: SheetLink;
  /** A short note under the link, in the middle. */
  note?: string;
  /** Whether the sheet stands still while the keyboard comes over it, for one whose field stands high enough. */
  still?: boolean;
  children?: ReactNode;
  testID?: string;
}) {
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const fit = useFit();
  const head = (
    <AppText variant="title" accessibilityRole="header" style={styles.title}>
      {title}
    </AppText>
  );
  return (
    <SheetFrame
      open={open}
      onClose={onClose}
      style={[sheetGround(fit), { maxHeight: mostSheetHeight(height, insets.top, fit) }]}
      testID={testID}
    >
      <ScrollView
        style={styles.content}
        contentContainerStyle={sheetRoom(fit)}
        alwaysBounceVertical={false}
        overScrollMode="never"
        // A press on a choice counts while the keyboard is up, and the keyboard stays.
        keyboardShouldPersistTaps="handled"
      >
        {art === undefined ? null : <View style={{ marginBottom: 14 * fit }}>{art}</View>}
        {beside === undefined ? (
          <>
            <View style={[styles.head, { gap: 12 * fit }]}>
              {head}
              {figure}
            </View>
            {line === undefined ? null : <AppText style={{ marginTop: 6 * fit }}>{line}</AppText>}
          </>
        ) : (
          <View
            style={[styles.beside, { minHeight: 100 * fit, marginTop: -4 * fit, gap: 12 * fit }]}
          >
            <View style={styles.besideText}>
              {head}
              {line === undefined ? null : <AppText style={{ marginTop: 2 * fit }}>{line}</AppText>}
            </View>
            {beside}
          </View>
        )}
        {children}
      </ScrollView>
      <SheetFoot quiet={quiet} note={note} still={still}>
        <Button
          label={action.label}
          onPress={action.onPress}
          disabled={action.disabled}
          oneLine={action.oneLine}
          testID={action.testID}
        />
      </SheetFoot>
    </SheetFrame>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  scrim: {
    ...StyleSheet.absoluteFill,
    backgroundColor: colours.overlay,
  },
  fill: {
    flex: 1,
  },
  content: {
    flexGrow: 0,
  },
  head: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
  },
  title: {
    flexShrink: 1,
  },
  beside: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  besideText: {
    flex: 1,
  },
  quiet: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  start: {
    alignItems: 'flex-start',
  },
  link: {
    justifyContent: 'center',
  },
  accent: {
    color: colours.accent,
    textAlign: 'center',
  },
  muted: {
    color: colours.mutedText,
  },
  note: {
    fontSize: 14,
    lineHeight: 20,
    color: colours.mutedText,
    textAlign: 'center',
  },
});
