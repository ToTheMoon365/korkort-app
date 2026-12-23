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
import Settings from 'lucide-react-native/icons/settings';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View, useWindowDimensions, type LayoutChangeEvent } from 'react-native';
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { ClipPath, Defs, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { AppText } from '../design/AppText';
import { contours } from '../design/contours';
import { useFit } from '../design/fit';
import { Icon } from '../design/Icon';
import { Pressable } from '../design/Pressable';
import {
  brandColours,
  colours,
  fontSizes,
  meaningColours,
  minTouchSize,
  partSizes,
} from '../design/tokens';
import { dayAndMonth } from '../dates';
import { useLanguage } from '../i18n/LanguageProvider';
import { initialOf } from '../newLearner/answers';
import type { AvatarId } from '../newLearner/avatars';
import { CardRing, cardInRing } from '../newLearner/CardRing';
import { LearnerCard } from '../newLearner/LearnerCard';

import type { Standing, TestDay } from './home';
import { pointOn, type Curve } from './road';

const AnimatedPath = Animated.createAnimatedComponent(Path);

/**
 * The head's colours: the wave's blue and its contour lines (D-131), the
 * blue ink of the lines under the greeting, 5.3 to 1 on the blue, and the
 * ring's track. Dark text has 6.6 to 1 on the blue.
 */
const headColours = {
  field: brandColours.wave,
  line: brandColours.contour,
  ink: '#1b3a60',
  track: '#d6e4f4',
} as const;

/** The green of the ring's arc, and of the pass mark once the likely score has passed it. */
const ringGreen = meaningColours.good.mark;

/**
 * The head's measures in dp at a fit of 1, under the status bar, from
 * heads.js: the words' top, the head's least height and the room under the
 * words; the arc's ends and control points over the head's foot, where the
 * doors begin; the bar's edge, from its end side to its start side, and its
 * least height; the ring's middle from the end side, at rest and in the bar;
 * and the collar and the ring, at rest and in the bar.
 */
const measures = {
  wordsTop: 8,
  least: 214,
  underWords: 72,
  arc: [104, 94, 24, 22],
  bar: [0, 1, 3.5, 4],
  barHeight: 52,
  ringFromEnd: 71,
  barRingFromEnd: 88,
  collar: 102,
  barCollar: 40,
  ring: 92,
} as const;

/** How large the greeting is in the bar, a fifth smaller than at rest. */
const helloInBar = 0.78;

/** The head's least height under the status bar, in dp at a fit of 1. */
export const leastHeadHeight = measures.least;

/** The arc's edge at rest in a head `width` wide and `height` tall, from the end side to the start side, as drawn left to right. */
function arcOf(width: number, height: number, fit: number): Curve {
  const [end, endControl, startControl, start] = measures.arc;
  return [
    [width, height - end * fit],
    [(width * 296) / 393, height - endControl * fit],
    [(width * 168) / 393, height - startControl * fit],
    [0, height - start * fit],
  ];
}

/** The bar's edge, `bottom` dp from the top of the screen at its end side and a little lower at its start side. */
function barOf(width: number, bottom: number, fit: number): Curve {
  const [end, endControl, startControl, start] = measures.bar;
  return [
    [width, bottom + end * fit],
    [(width * 296) / 393, bottom + endControl * fit],
    [(width * 168) / 393, bottom + startControl * fit],
    [0, bottom + start * fit],
  ];
}

/** The y of the arc at `x`, where the arc only falls from the end side to the start side. */
function arcAt(curve: Curve, x: number): number {
  let low = 0;
  let high = 1;
  for (let step = 0; step < 32; step += 1) {
    const middle = (low + high) / 2;
    if (pointOn(curve, middle)[0] > x) low = middle;
    else high = middle;
  }
  return pointOn(curve, (low + high) / 2)[1];
}

/** How far the head has shrunk, from 0 at rest to 1 as a bar, after `scroll` dp of the `collapse` that it takes. */
function shrunk(scroll: number, collapse: number): number {
  'worklet';
  return Math.min(1, Math.max(0, scroll / collapse));
}

/** The blue field down to the edge between the arc at rest and the bar, at `at` from 0 to 1. */
function fieldAt(at: number, width: number, rest: Curve, bar: Curve): string {
  'worklet';
  const y = (index: 0 | 1 | 2 | 3) => rest[index][1] + (bar[index][1] - rest[index][1]) * at;
  return (
    `M0 0H${String(width)}V${String(y(0))}` +
    `C${String(rest[1][0])} ${String(y(1))} ${String(rest[2][0])} ${String(y(2))} 0 ${String(y(3))}Z`
  );
}

/**
 * The band between the edge at `at` and the edge at rest, which the contour
 * lines would still fill while they fade out, since they keep the field at
 * rest. It takes the page's colour there.
 */
function bandAt(at: number, width: number, rest: Curve, bar: Curve): string {
  'worklet';
  const y = (index: 0 | 1 | 2 | 3) => rest[index][1] + (bar[index][1] - rest[index][1]) * at;
  const x1 = String(rest[1][0]);
  const x2 = String(rest[2][0]);
  return (
    `M0 ${String(y(3))}C${x2} ${String(y(2))} ${x1} ${String(y(1))} ${String(width)} ${String(y(0))}` +
    `V${String(rest[0][1])}C${x1} ${String(rest[1][1])} ${x2} ${String(rest[2][1])} 0 ${String(rest[3][1])}Z`
  );
}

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

interface HomeHeadProps {
  name: string;
  picture: AvatarId | '';
  /** The day of the test, such as 2027-03-14, or an empty string. */
  test: string;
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
}

/**
 * The head of Home (S01, C36), over the top of the page. A tap on it opens
 * Progress, and the gear opens Settings.
 */
export function HomeHead({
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
}: HomeHeadProps) {
  const { t } = useTranslation();
  const { direction, language } = useLanguage();
  const rtl = direction === 'rtl';
  const fit = useFit();
  const { width } = useWindowDimensions();
  const { top } = useSafeAreaInsets();
  const filled = useSharedValue(ring);
  useEffect(() => {
    filled.set(ring);
  }, [filled, ring]);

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
      top + measures.least * fit,
      top + (measures.wordsTop + measures.underWords) * fit + wordsHeight,
    ),
  );
  useEffect(() => {
    onHeight(headHeight);
  }, [onHeight, headHeight]);

  const barHeight = Math.max(measures.barHeight * fit, helloHeight * helloInBar + 12 * fit);
  const barMiddle = top + barHeight / 2;
  const rest = arcOf(width, headHeight, fit);
  const bar = barOf(width, top + barHeight, fit);
  // The arc's low end moves up as fast as the doors, so the head follows the finger.
  const collapse = Math.max(1, rest[3][1] - bar[3][1]);
  const ringMiddle = arcAt(rest, width - measures.ringFromEnd * fit);
  const collar = measures.collar * fit;
  const ringBox = measures.ring * fit;
  const place = cardInRing(0, 0, ringBox);
  const wordsTop = top + measures.wordsTop * fit;
  const wordsWidth = width - (20 + measures.ringFromEnd + measures.collar / 2 + 12) * fit;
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
    d: fieldAt(shrunk(scroll.get(), collapse), width, rest, bar),
  }));
  // The contour lines belong to the head at rest: they fade out as soon as it
  // shrinks, so the bar is plain blue, and they never lie outside the field.
  const contourStyle = useAnimatedStyle(() => ({
    opacity: interpolate(scroll.get(), [0, 16 * fit], [1, 0], Extrapolation.CLAMP),
  }));
  const bandProps = useAnimatedProps(() => ({
    d: bandAt(shrunk(scroll.get(), collapse), width, rest, bar),
  }));
  const pressable = useAnimatedStyle(() => ({
    height: rest[3][1] + (bar[3][1] - rest[3][1]) * shrunk(scroll.get(), collapse),
  }));
  const ringStyle = useAnimatedStyle(() => {
    const at = shrunk(scroll.get(), collapse);
    const along = (measures.ringFromEnd - measures.barRingFromEnd) * fit * (rtl ? -1 : 1);
    return {
      transform: [
        { translateX: along * at },
        { translateY: (barMiddle - ringMiddle) * at },
        { scale: 1 + (measures.barCollar / measures.collar - 1) * at },
      ],
    };
  });
  // The words shrink with their room, and the greeting stays in the bar (D-171).
  const wordsStyle = useAnimatedStyle(() => {
    const { lift, scale } = wordsAt(shrunk(scroll.get(), collapse), room);
    return { transform: [{ translateY: lift }, { scale }] };
  });
  const daysStyle = useAnimatedStyle(() => ({
    opacity: lineShown(shrunk(scroll.get(), collapse), room, 1),
  }));
  const scoreStyle = useAnimatedStyle(() => ({
    opacity: lineShown(shrunk(scroll.get(), collapse), room, 2),
  }));
  const lastStyle = useAnimatedStyle(() => ({
    opacity: lineShown(shrunk(scroll.get(), collapse), room, 3),
  }));
  const gearStyle = useAnimatedStyle(() => ({
    transform: [
      {
        translateY:
          (barMiddle - (top + (measures.barHeight / 2) * fit)) * shrunk(scroll.get(), collapse),
      },
    ],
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
      : standing.kind === 'first'
        ? firstPicture(t, standing.left, standing.answered)
        : t('home.noScore');
  const mark =
    standing.kind === 'score'
      ? {
          at: standing.passMark / standing.scored,
          colour: standing.expected >= standing.passMark ? ringGreen : headColours.ink,
        }
      : undefined;
  const of = standing.kind === 'score' ? ` ${t('home.scoreOf', { scored: standing.scored })}` : '';

  return (
    <View style={[styles.head, { height: headHeight }]} pointerEvents="box-none" testID="standing">
      <Field width={width} height={headHeight} mirrored={rtl} fieldProps={fieldProps} />
      <Animated.View style={[styles.field, contourStyle]} pointerEvents="none">
        <Lines
          width={width}
          height={headHeight}
          top={top}
          fit={fit}
          mirrored={rtl}
          field={fieldAt(0, width, rest, bar)}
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
            <View style={styles.line} onLayout={layoutOf('hello')} testID="standing-hello">
              <AppText style={styles.hello}>{hello}</AppText>
            </View>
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
                style={[styles.line, { marginTop: 10 * fit }, lastStyle]}
                onLayout={layoutOf('last')}
                testID="standing-last"
              >
                <AppText
                  style={styles.first}
                  testID={standing.kind === 'first' ? 'standing-first' : 'standing-unknown'}
                >
                  {standing.kind === 'first'
                    ? firstPicture(t, standing.left, standing.answered)
                    : t('home.noScore')}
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
                end: (measures.ringFromEnd - measures.collar / 2) * fit,
                width: collar,
                height: collar,
                borderRadius: collar / 2,
              },
            ]}
          >
            <View style={{ width: ringBox, height: ringBox }}>
              <CardRing
                size={ringBox}
                filled={filled}
                colours={{ disc: colours.surface, track: headColours.track, arc: ringGreen }}
                mark={mark}
              />
              <View style={[styles.cardInRing, { left: place.x, top: place.y }]}>
                <LearnerCard
                  width={place.width}
                  name={name}
                  letter={initialOf(name)}
                  picture={picture}
                  licence={{ mark: 'B', name: t('welcome.packages.car'), vehicle: 'car' }}
                  test={
                    test === ''
                      ? ''
                      : t('newLearner.testOnCard', { day: dayAndMonth(test, language) })
                  }
                />
              </View>
            </View>
          </Animated.View>
        </Pressable>
      </Animated.View>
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

/** What the head says before the 20th answer: how many answers are left until the first picture. */
function firstPicture(
  t: (key: 'home.firstPicture' | 'home.firstPictureLeft', options: { count: number }) => string,
  left: number,
  answered: number,
): string {
  return answered === 0
    ? t('home.firstPicture', { count: left })
    : t('home.firstPictureLeft', { count: left });
}

/**
 * The wave's contour lines, drawn in a box of 390 by 330, moved down by
 * `shift` and scaled by `scale` into the field's own space. Their clip and
 * their fade then lie in the same space as the lines on every platform.
 */
function linesIn(scale: number, shift: number): string {
  let index = 0;
  return contours.replace(/-?\d+(?:\.\d+)?/gu, (value) => {
    const moved = Number(value) * scale + (index % 2 === 0 ? 0 : shift);
    index += 1;
    return String(Math.round(moved * 10) / 10);
  });
}

/**
 * The blue field down to its edge. Mirrored when the interface reads from
 * right to left, so that the arc rises to the ring.
 */
function Field({
  width,
  height,
  mirrored,
  fieldProps,
}: {
  width: number;
  height: number;
  mirrored: boolean;
  fieldProps: Partial<{ d: string }>;
}) {
  return (
    <Svg
      width={width}
      height={height}
      style={[styles.field, mirrored && styles.mirrored]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
    >
      <AnimatedPath animatedProps={fieldProps} fill={headColours.field} />
    </Svg>
  );
}

/**
 * The wave's contour lines on the field at rest, as the sign-in's wave draws
 * them (BrandWave): inside the field, and calm behind the words, where the
 * field's blue lies over them and gives way towards the end side.
 */
function Lines({
  width,
  height,
  top,
  fit,
  mirrored,
  field,
  bandProps,
}: {
  width: number;
  height: number;
  top: number;
  fit: number;
  mirrored: boolean;
  /** The field at rest, which the lines stay inside. */
  field: string;
  /** The band that the field has left as it shrinks, in the page's colour. */
  bandProps: Partial<{ d: string }>;
}) {
  // The contour lines lie as the sheets draw them under a status bar of 26 dp.
  const lines = linesIn(width / 393, top - 26 * fit);
  return (
    <Svg
      width={width}
      height={height}
      style={mirrored && styles.mirrored}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
    >
      <Defs>
        <ClipPath id="headLinesField">
          <Path d={field} />
        </ClipPath>
        <LinearGradient id="headLinesCalm" x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0.34" stopColor={headColours.field} stopOpacity={1} />
          <Stop offset="0.66" stopColor={headColours.field} stopOpacity={0} />
        </LinearGradient>
      </Defs>
      <G clipPath="url(#headLinesField)">
        <Path d={lines} fill="none" stroke={headColours.line} strokeWidth={1.3} />
        <Rect width={width} height={height} fill="url(#headLinesCalm)" />
      </G>
      <AnimatedPath animatedProps={bandProps} fill={colours.background} />
    </Svg>
  );
}

const styles = StyleSheet.create({
  head: {
    position: 'absolute',
    top: 0,
    start: 0,
    end: 0,
  },
  field: {
    position: 'absolute',
    top: 0,
    start: 0,
  },
  mirrored: {
    transform: [{ scaleX: -1 }],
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
  collar: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colours.surface,
    boxShadow: '0 1px 2px rgba(30, 42, 59, 0.08), 0 8px 20px rgba(30, 42, 59, 0.12)',
  },
  cardInRing: {
    position: 'absolute',
  },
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
