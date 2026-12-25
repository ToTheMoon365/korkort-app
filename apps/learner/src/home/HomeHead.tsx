// The head of Home (C36, D-163), as heads.js in docs/06-ux/mockups/src/home
// draws it: the blue of the brand's wave from edge to edge and up behind the
// status bar, with one arc that rises to the end side; the greeting, the days
// to the test and where the learner stands; and the learner's card in its
// ring on a white collar on the arc's edge, with the pass mark on the ring.
//
// When Home scrolls, the head shrinks into a slim blue bar at the top, in
// step with the finger (the PO, 2026-12-21): the arc flattens, and the ring
// grows smaller and moves into the bar, where it stays. The words shrink with
// the room that the blue leaves them, down to the greeting's size in the bar,
// and from there each line goes, from the bottom up, as the edge of the blue
// reaches it, until the greeting alone is left in the bar (the PO,
// 2026-12-22, D-171). The arc's low end keeps the same room over Din plan's
// card until the head is a bar, and the doors then pass under the bar.
//
// Framsteg and the settings grow out of the head and go back into it (C57,
// D-200, D-207): its words go out, but to Framsteg not the likely score, which
// stands in both, and to the settings not the lines of the blue.
import type { TFunction } from 'i18next';
import Settings from 'lucide-react-native/icons/settings';
import { useEffect, useImperativeHandle, useState, type ReactNode, type Ref } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View, useWindowDimensions, type LayoutChangeEvent } from 'react-native';
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedProps,
  useAnimatedStyle,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { Icon } from '../design/Icon';
import { Pressable } from '../design/Pressable';
import { colours, fontSizes, minTouchSize, partSizes } from '../design/tokens';
import { useLanguage } from '../i18n/LanguageProvider';
import type { OnCard } from '../newLearner/learnerOnCard';

import {
  arcAt,
  arcOf,
  bandFrom,
  barOf,
  between,
  collarStyle,
  edgeOf,
  fieldTo,
  headColours,
  HeadField,
  HeadLines,
  headMeasures,
  heightsAt,
  leastHeadHeight,
  sentenceRoom,
  shrunk,
} from './headField';
import { HeadRing } from './HeadRing';
import type { Standing, TestDay } from './home';
import { homeGone, homeOpens, wordsGone, type HeadFrame } from './homeFrame';

/** The words' top under the status bar, and the room under the words, in dp at a fit of 1. */
const wordMeasures = { top: 8, under: 72 } as const;

/** How far the tag of a tester stands from the end side, beside the gear, and in the bar beside the ring. */
const tagFromEnd = {
  rest: 70,
  bar: headMeasures.barRingFromEnd + headMeasures.barCollar / 2 + 8,
} as const;

/** How large the greeting is in the bar, a fifth smaller than at rest. */
const helloInBar = 0.78;

/** A line of the words, as laid out at rest within them. */
interface Line {
  y: number;
  height: number;
  width: number;
}
const noLine: Line = { y: 0, height: 0, width: 0 };

/** The room of a line of the words as the head shrinks. */
interface LineRoom {
  /** The line's bottom within the words at rest, or 0 while it is not laid out. */
  bottom: number;
  /** The edge of the blue under the line's end, at rest and in the bar. */
  rest: number;
  bar: number;
  /** The room kept between the line and the edge: 8 dp, or less where the arc passes closer at rest. */
  gap: number;
}

/** The room of the words: their top, how far they move to put the greeting in the bar's middle, and their lines. */
interface WordsRoom {
  top: number;
  lift: number;
  /** How far the edge moves over a line while the line fades out. */
  fade: number;
  lines: LineRoom[];
}

/** The lowest point that a line may reach at `at`, from 0 at rest to 1 as a bar. */
function limitOf(line: LineRoom, at: number): number {
  'worklet';
  return line.rest + (line.bar - line.rest) * at - line.gap;
}

/**
 * How the words fit the head at `at` (the PO, 2026-12-22, D-171): they move
 * towards the bar's middle and shrink with the room that the edge of the blue
 * leaves the tightest line, but no smaller than the greeting in the bar.
 */
function wordsAt(at: number, room: WordsRoom): { lift: number; scale: number } {
  'worklet';
  const lift = room.lift * at;
  let scale = 1;
  for (const line of room.lines) {
    if (line.bottom > 0) {
      scale = Math.min(scale, (limitOf(line, at) - room.fade - room.top - lift) / line.bottom);
    }
  }
  return { lift, scale: Math.max(helloInBar, scale) };
}

/** How much of the line `index` shows at `at`: all of it while it fits over the edge, and none once the edge has reached it. */
function lineShown(at: number, room: WordsRoom, index: number): number {
  'worklet';
  const line = room.lines[index];
  if (line === undefined || line.bottom <= 0) return 1;
  const { lift, scale } = wordsAt(at, room);
  const bottom = room.top + lift + scale * line.bottom;
  return Math.min(1, Math.max(0, (limitOf(line, at) - bottom) / room.fade));
}

/** Says how the head stands on the screen now, for a page that grows out of it (C57). */
export interface HomeHeadOnScreen {
  frame: () => HeadFrame;
}

interface HomeHeadProps extends OnCard {
  ref?: Ref<HomeHeadOnScreen>;
  testDay: TestDay;
  standing: Standing;
  /** How far the ring round the card has filled, from 0 to 1. */
  ring: number;
  /** How far Home has scrolled, in dp, which shrinks the head into the bar. */
  scroll: SharedValue<number>;
  /** Gets the head's height at rest, the room that Home keeps for it over the doors. */
  onHeight: (height: number) => void;
  /** Opens Progress (S16), or the sign-in when Progress is locked. */
  onOpen: () => void;
  /** The name that TalkBack reads for the head's action, which says where it leads. */
  openHint: string;
  onSettings: () => void;
  /** The tag of a tester beside the gear (C67), in a development build. */
  tag?: ReactNode;
}

/**
 * The head of Home (S01, C36), over the top of the page. A tap on it opens
 * Progress, and the gear opens Settings.
 */
export function HomeHead({
  ref,
  name,
  picture,
  test,
  testDay,
  standing,
  ring,
  scroll,
  onHeight,
  onOpen,
  openHint,
  onSettings,
  tag,
}: HomeHeadProps) {
  const { t } = useTranslation();
  const { direction } = useLanguage();
  const rtl = direction === 'rtl';
  const fit = useFit();
  const { width } = useWindowDimensions();
  const { top } = useSafeAreaInsets();

  // The head grows with its words, so that the arc stays under them at any text size,
  // and the bar with the greeting.
  const [wordsHeight, setWordsHeight] = useState(134 * fit);
  // The greeting, the days to the test, the likely score and the last line, as laid out at rest.
  const [lines, setLines] = useState({ hello: noLine, days: noLine, score: noLine, last: noLine });
  function layoutOf(name: keyof typeof lines) {
    return (event: LayoutChangeEvent) => {
      const { y, height, width: lineWidth } = event.nativeEvent.layout;
      setLines((now) => ({ ...now, [name]: { y, height, width: lineWidth } }));
    };
  }
  const helloHeight = lines.hello.height === 0 ? 36 * fit : lines.hello.height;
  const headHeight = Math.round(
    Math.max(
      top + leastHeadHeight * fit,
      top + (wordMeasures.top + wordMeasures.under) * fit + wordsHeight,
    ),
  );
  useEffect(() => {
    onHeight(headHeight);
  }, [onHeight, headHeight]);

  const barHeight = Math.max(headMeasures.barHeight * fit, helloHeight * helloInBar + 12 * fit);
  const barMiddle = top + barHeight / 2;
  const rest = arcOf(width, headHeight, fit);
  const bar = barOf(width, top + barHeight, fit);
  // The arc's low end moves up as fast as the doors, so the head follows the finger.
  const collapse = Math.max(1, rest[3][1] - bar[3][1]);
  const ringMiddle = arcAt(rest, width - headMeasures.ringFromEnd * fit);
  const collar = headMeasures.collar * fit;
  const wordsTop = top + wordMeasures.top * fit;
  const wordsWidth = width - (20 + headMeasures.ringFromEnd + headMeasures.collar / 2 + 12) * fit;
  const fade = 8 * fit;
  const roomOf = (line: Line): LineRoom => {
    if (line.height === 0) return { bottom: 0, rest: 0, bar: 0, gap: 0 };
    // The arc rises to the end side, so the edge comes closest to a line under its end.
    const end = Math.min(width, 20 * fit + line.width);
    const restEdge = arcAt(rest, end);
    const bottom = line.y + line.height;
    return {
      bottom,
      rest: restEdge,
      bar: arcAt(bar, end),
      gap: Math.min(8 * fit, restEdge - (wordsTop + bottom) - fade),
    };
  };
  const room: WordsRoom = {
    top: wordsTop,
    lift: barMiddle - (wordsTop + (helloInBar * helloHeight) / 2),
    fade,
    lines: [
      lines.hello,
      lines.days,
      standing.kind === 'score' ? lines.score : noLine,
      lines.last,
    ].map(roomOf),
  };

  const fieldProps = useAnimatedProps(() => ({
    d: fieldTo(heightsAt(shrunk(scroll.get(), collapse), rest, bar), rest),
  }));
  // The contour lines belong to the head at rest: they fade out as soon as it
  // shrinks, so the bar is plain blue, and they never lie outside the field.
  const contourStyle = useAnimatedStyle(() => ({
    opacity:
      interpolate(scroll.get(), [0, 16 * fit], [1, 0], Extrapolation.CLAMP) *
      (homeOpens.get() === 'settings' ? 1 : 1 - wordsGone(homeGone.get())),
  }));
  const bandProps = useAnimatedProps(() => ({
    d: bandFrom(heightsAt(shrunk(scroll.get(), collapse), rest, bar), rest),
  }));
  const pressable = useAnimatedStyle(() => ({
    height: rest[3][1] + (bar[3][1] - rest[3][1]) * shrunk(scroll.get(), collapse),
  }));
  const ringAlong = (headMeasures.ringFromEnd - headMeasures.barRingFromEnd) * fit * (rtl ? -1 : 1);
  const ringInBar = headMeasures.barCollar / headMeasures.collar;
  const ringStyle = useAnimatedStyle(() => {
    const at = shrunk(scroll.get(), collapse);
    return {
      transform: [
        { translateX: ringAlong * at },
        { translateY: (barMiddle - ringMiddle) * at },
        { scale: between(1, ringInBar, at) },
      ],
    };
  });
  // The words shrink with their room, and the greeting stays in the bar (D-171).
  const wordsStyle = useAnimatedStyle(() => {
    const { lift, scale } = wordsAt(shrunk(scroll.get(), collapse), room);
    return { transform: [{ translateY: lift }, { scale }] };
  });
  const helloStyle = useAnimatedStyle(() => ({ opacity: 1 - wordsGone(homeGone.get()) }));
  const daysStyle = useAnimatedStyle(() => ({
    opacity: lineShown(shrunk(scroll.get(), collapse), room, 1) * (1 - wordsGone(homeGone.get())),
  }));
  const scoreStyle = useAnimatedStyle(() => ({
    opacity:
      lineShown(shrunk(scroll.get(), collapse), room, 2) *
      (homeOpens.get() === 'settings' ? 1 - wordsGone(homeGone.get()) : 1),
  }));
  const lastStyle = useAnimatedStyle(() => ({
    opacity: lineShown(shrunk(scroll.get(), collapse), room, 3) * (1 - wordsGone(homeGone.get())),
  }));
  // The gear stands in the middle of the bar, which is higher with a large text.
  const gearDown = barMiddle - (top + (headMeasures.barHeight / 2) * fit);
  const gearStyle = useAnimatedStyle(() => ({
    opacity: 1 - wordsGone(homeGone.get()),
    transform: [{ translateY: gearDown * shrunk(scroll.get(), collapse) }],
  }));
  // The tag makes room for the ring, and has done so before the ring reaches the bar.
  const tagAlong = (tagFromEnd.bar - tagFromEnd.rest) * fit * (rtl ? 1 : -1);
  const tagStyle = useAnimatedStyle(() => {
    const at = shrunk(scroll.get(), collapse);
    return {
      opacity: 1 - wordsGone(homeGone.get()),
      transform: [{ translateX: tagAlong * Math.min(1, 1.5 * at) }, { translateY: gearDown * at }],
    };
  });

  useImperativeHandle(ref, () => ({
    frame: () => {
      const at = shrunk(scroll.get(), collapse);
      const { lift, scale } = wordsAt(at, room);
      const score = standing.kind === 'score' ? lines.score : noLine;
      return {
        edge: heightsAt(at, rest, bar),
        ring: {
          along: ringAlong * at,
          middle: between(ringMiddle, barMiddle, at),
          scale: between(1, ringInBar, at),
        },
        score:
          score.height === 0
            ? undefined
            : {
                middle: wordsTop + lift + scale * (score.y + score.height / 2),
                scale,
                shown: lineShown(at, room, 2),
              },
        lines: interpolate(scroll.get(), [0, 16 * fit], [1, 0], Extrapolation.CLAMP),
      };
    },
  }));

  const hello = name === '' ? t('home.helloNoName') : t('home.hello', { name });
  const days = (() => {
    switch (testDay.kind) {
      case 'none':
        return t('home.noTest');
      case 'today':
        return t('home.testToday');
      case 'passed':
        return t('home.testPassed');
      case 'days':
        return t('home.days', { count: testDay.days });
    }
  })();
  const spoken =
    standing.kind === 'score'
      ? t('home.scoreSpoken', {
          score: standing.expected,
          scored: standing.scored,
          low: standing.low,
          high: standing.high,
          passMark: standing.passMark,
        })
      : beforeScore(t, standing);
  const of = standing.kind === 'score' ? ` ${t('home.scoreOf', { scored: standing.scored })}` : '';

  return (
    <View style={[styles.head, { height: headHeight }]} pointerEvents="box-none" testID="standing">
      <HeadField width={width} height={headHeight} mirrored={rtl} fieldProps={fieldProps} />
      <Animated.View style={[styles.lines, contourStyle]} pointerEvents="none">
        <HeadLines
          width={width}
          height={headHeight}
          top={top}
          fit={fit}
          mirrored={rtl}
          field={fieldTo(edgeOf(rest), rest)}
          bandProps={bandProps}
        />
      </Animated.View>
      <Animated.View style={[styles.pressable, pressable]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${hello}. ${days}. ${spoken}`}
          accessibilityHint={openHint}
          onPress={onOpen}
          style={[styles.open, { minHeight: minTouchSize * fit }]}
          testID="standing-open"
        >
          <Animated.View
            style={[
              styles.words,
              {
                top: wordsTop,
                start: 20 * fit,
                width: wordsWidth,
                transformOrigin: rtl ? 'right top' : 'left top',
              },
              wordsStyle,
            ]}
            onLayout={(event) => {
              setWordsHeight(event.nativeEvent.layout.height);
            }}
            testID="standing-words"
          >
            <Animated.View
              style={[styles.line, helloStyle]}
              onLayout={layoutOf('hello')}
              testID="standing-hello"
            >
              <AppText style={styles.hello}>{hello}</AppText>
            </Animated.View>
            <Animated.View
              style={[styles.line, daysStyle]}
              onLayout={layoutOf('days')}
              testID="standing-days"
            >
              <AppText style={[styles.days, { color: headColours.ink }]}>{days}</AppText>
            </Animated.View>
            {standing.kind === 'score' ? (
              <>
                <Animated.View
                  style={[styles.scoreRow, styles.line, { marginTop: 6 * fit }, scoreStyle]}
                  onLayout={layoutOf('score')}
                  testID="standing-score"
                >
                  <AppText style={styles.score}>{String(standing.expected)}</AppText>
                  <AppText style={[styles.of, { color: headColours.ink, marginStart: 3 * fit }]}>
                    {of}
                  </AppText>
                </Animated.View>
                <Animated.View
                  style={[styles.line, lastStyle]}
                  onLayout={layoutOf('last')}
                  testID="standing-last"
                >
                  <AppText
                    style={[styles.range, { color: headColours.ink }]}
                    testID="standing-range"
                  >
                    {t('home.scoreLine', {
                      low: standing.low,
                      high: standing.high,
                      passMark: standing.passMark,
                    })}
                  </AppText>
                </Animated.View>
              </>
            ) : (
              <Animated.View
                style={[
                  styles.line,
                  { marginTop: 10 * fit, marginEnd: -sentenceRoom * fit },
                  lastStyle,
                ]}
                onLayout={layoutOf('last')}
                testID="standing-last"
              >
                <AppText style={styles.first} testID={`standing-${standing.kind}`}>
                  {beforeScore(t, standing)}
                </AppText>
              </Animated.View>
            )}
          </Animated.View>
          <Animated.View
            style={[
              styles.collar,
              ringStyle,
              {
                top: ringMiddle - collar / 2,
                end: (headMeasures.ringFromEnd - headMeasures.collar / 2) * fit,
                width: collar,
                height: collar,
                borderRadius: collar / 2,
              },
            ]}
          >
            <HeadRing name={name} picture={picture} test={test} standing={standing} ring={ring} />
          </Animated.View>
        </Pressable>
      </Animated.View>
      {tag === undefined ? null : (
        <Animated.View
          style={[
            styles.gearPlace,
            tagStyle,
            { top: top + 2 * fit, end: tagFromEnd.rest * fit, maxWidth: width / 2 },
          ]}
        >
          {tag}
        </Animated.View>
      )}
      <Animated.View style={[styles.gearPlace, gearStyle, { top: top + 2 * fit, end: 12 * fit }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('start.settings')}
          onPress={onSettings}
          style={[styles.gear, { width: minTouchSize * fit, height: minTouchSize * fit }]}
          testID="settings"
        >
          {({ pressed }) => (
            <View
              style={[
                styles.gearRound,
                { width: 40 * fit, height: 40 * fit, borderRadius: 20 * fit },
                pressed && styles.pressed,
              ]}
            >
              <Icon icon={Settings} size={22} />
            </View>
          )}
        </Pressable>
      </Animated.View>
    </View>
  );
}

/**
 * What the head says without a likely score: how many answers are left until
 * the first picture, or that Hela vägen shows it.
 */
function beforeScore(t: TFunction, standing: Exclude<Standing, { kind: 'score' }>): string {
  switch (standing.kind) {
    case 'first':
      return standing.answers === 0
        ? t('home.firstPicture', { count: standing.left })
        : t('home.firstPictureLeft', { count: standing.left });
    case 'free':
      return t('home.withWholeWay');
    case 'unknown':
      return t('home.noScore');
  }
}

const styles = StyleSheet.create({
  head: {
    position: 'absolute',
    top: 0,
    start: 0,
    end: 0,
  },
  lines: {
    position: 'absolute',
    top: 0,
    start: 0,
  },
  pressable: {
    position: 'absolute',
    top: 0,
    start: 0,
    end: 0,
  },
  open: {
    flex: 1,
  },
  words: {
    position: 'absolute',
  },
  line: {
    // As wide as its words, so that the edge of the blue is measured under their end.
    alignSelf: 'flex-start',
  },
  hello: {
    fontSize: partSizes.page,
    fontWeight: '600',
    color: colours.text,
  },
  days: {
    fontSize: partSizes.moment,
  },
  scoreRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  score: {
    fontSize: partSizes.score,
    fontWeight: '600',
    letterSpacing: -1,
    color: colours.text,
  },
  of: {
    fontSize: partSizes.lesson,
    fontWeight: '600',
    color: headColours.ink,
  },
  range: {
    fontSize: fontSizes.small,
  },
  first: {
    fontSize: 18,
    fontWeight: '600',
    color: colours.text,
  },
  collar: collarStyle,
  gearPlace: {
    position: 'absolute',
  },
  gear: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  gearRound: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colours.surface,
    boxShadow: '0 1px 2px rgba(30, 42, 59, 0.06), 0 4px 12px rgba(30, 42, 59, 0.06)',
  },
  pressed: {
    backgroundColor: colours.pressed,
  },
});
