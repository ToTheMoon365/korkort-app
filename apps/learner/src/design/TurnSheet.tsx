// A sheet (C31) with a page beside its first one, such as the terms of the
// guarantee beside what the learner buys (S28, D-204). The first page gives
// the sheet its height. The page beside it comes in from the side, as a sign
// opens beside another (S47), the sheet goes down to the height that it
// needs, and the button at the foot keeps its place and its colour, where one
// label gives way to the other.
import { useEffect, useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from './AppText';
import { Aside, skipped } from './Aside';
import { grownButton } from './Button';
import { useFit } from './fit';
import { firstHalf, secondHalf, toPage } from './pageMotion';
import {
  mostSheetHeight,
  SheetFoot,
  SheetFrame,
  sheetGround,
  sheetRoom,
  type SheetLink,
} from './Sheet';
import { colours, pageMargin, spacing } from './tokens';

/** A page of the sheet: its title, its content, and what stands at the foot for it. */
export interface SheetPage {
  title: string;
  content: ReactNode;
  /** The main button. */
  button: ReactNode;
  quiet?: SheetLink | undefined;
}

interface PagesProps {
  first: SheetPage;
  /** The page beside it, or undefined while the first one shows. */
  beside: SheetPage | undefined;
}

export function TurnSheet({
  open,
  onClose,
  onBack,
  testID,
  ...pages
}: PagesProps & {
  open: boolean;
  /** Closes the sheet: after a tap on the dimmed screen, and the phone's Back on the first page. */
  onClose: () => void;
  /** Goes back to the first page: the phone's Back on the page beside it. */
  onBack: () => void;
  testID: string;
}) {
  return (
    <SheetFrame
      open={open}
      onClose={onClose}
      onBack={pages.beside === undefined ? onClose : onBack}
      style={styles.through}
      testID={testID}
    >
      <Pages {...pages} />
    </SheetFrame>
  );
}

function Pages({ first, beside }: PagesProps) {
  const window = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const fit = useFit();
  const reduceMotion = useReducedMotion();
  const [foot, setFoot] = useState(0);
  // The page that stood beside the first stays there, out of sight, so that it can leave as it came.
  const [last, setLast] = useState(beside);
  if (beside !== undefined && beside !== last) setLast(beside);
  const onFirst = beside === undefined;
  /** The way from the first page, 0, to the one beside it, 1. */
  const move = useSharedValue(0);
  useEffect(() => {
    move.set(toPage(onFirst ? 0 : 1, reduceMotion));
  }, [move, onFirst, reduceMotion]);

  /** The height of the sheet, and what the page beside the first one needs of it, once it is known. */
  const height = useSharedValue(0);
  const needed = useSharedValue(-1);
  const ground = useAnimatedStyle(() => {
    const spare = needed.get() < 0 ? 0 : Math.max(0, height.get() - needed.get());
    const share = reduceMotion ? Math.round(move.get()) : move.get();
    return { transform: [{ translateY: share * spare }] };
  });
  const leaves = useAnimatedStyle(() => ({ opacity: firstHalf(move.get()) }));
  const comes = useAnimatedStyle(() => ({ opacity: secondHalf(move.get()) }));
  const room = [sheetRoom(fit), { paddingBottom: foot + spacing.m * fit }];
  return (
    <View style={styles.through}>
      <Animated.View
        style={[
          sheetGround(fit),
          { maxHeight: mostSheetHeight(window.height, insets.top, fit) },
          ground,
        ]}
        onLayout={(event) => {
          height.set(event.nativeEvent.layout.height);
        }}
      >
        <Aside move={move} at={0} shown={onFirst} inFlow>
          <ScrollView
            contentContainerStyle={room}
            alwaysBounceVertical={false}
            overScrollMode="never"
          >
            <Title text={first.title} />
            {first.content}
          </ScrollView>
        </Aside>
        {last === undefined ? null : (
          <Aside move={move} at={1} shown={!onFirst}>
            <ScrollView
              contentContainerStyle={room}
              alwaysBounceVertical={false}
              overScrollMode="never"
              onContentSizeChange={(_, content) => {
                needed.set(content);
              }}
            >
              <Title text={last.title} />
              {last.content}
            </ScrollView>
          </Aside>
        )}
      </Animated.View>
      <View
        style={styles.foot}
        onLayout={(event) => {
          setFoot(event.nativeEvent.layout.height);
        }}
      >
        {/* The ground of the button, which stays while one button fades out and the other in. */}
        <View
          style={[
            grownButton(fit),
            styles.button,
            { start: pageMargin * fit, end: pageMargin * fit },
          ]}
        />
        <Animated.View {...skipped(onFirst)} style={[!onFirst && styles.untouched, leaves]}>
          <SheetFoot quiet={first.quiet}>{first.button}</SheetFoot>
        </Animated.View>
        {last === undefined ? null : (
          <Animated.View
            {...skipped(!onFirst)}
            style={[styles.over, onFirst && styles.untouched, comes]}
          >
            <SheetFoot quiet={last.quiet}>{last.button}</SheetFoot>
          </Animated.View>
        )}
      </View>
    </View>
  );
}

function Title({ text }: { text: string }) {
  return (
    <AppText variant="title" accessibilityRole="header">
      {text}
    </AppText>
  );
}

const styles = StyleSheet.create({
  // Where the sheet stands lower on its second page, the dimmed screen over it can be pressed.
  through: {
    pointerEvents: 'box-none',
  },
  untouched: {
    pointerEvents: 'none',
  },
  foot: {
    position: 'absolute',
    start: 0,
    end: 0,
    bottom: 0,
    backgroundColor: colours.background,
  },
  button: {
    position: 'absolute',
    top: 0,
    backgroundColor: colours.accent,
  },
  over: {
    ...StyleSheet.absoluteFill,
  },
});
