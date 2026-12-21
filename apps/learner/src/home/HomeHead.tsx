// The head of Home (C36, D-163), as heads.js in docs/06-ux/mockups/src/home
// draws it: the blue of the brand's wave from edge to edge and up behind the
// status bar, with one arc that rises to the end side; the greeting, the days
// to the test and where the learner stands; and the learner's card in its
// ring on a white collar on the arc's edge, with the pass mark on the ring.
//
// When Home scrolls, the head shrinks into a slim blue bar at the top, in
// step with the finger (the PO, 2026-12-21): the arc flattens, the ring and
// the likely score grow smaller and move into the bar, where they stay, and
// the greeting and the lines under it fade out on the way. The greeting and
// the days to the test go up as fast as the score, so that it never passes
// over them while they fade (the PO, 2026-12-22). The arc's low end
// keeps the same room over Din plan's card until the head is a bar, and the
// doors then pass under the bar.
import Settings from 'lucide-react-native/icons/settings';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Pressable,
  StyleSheet,
  View,
  useWindowDimensions,
  type LayoutRectangle,
} from 'react-native';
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
import {
  brandColours,
  colours,
  fontSizes,
  lineHeightFor,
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
const ringGreen = '#16a34a';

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

/** The score and its points in the bar, as large as the type scale's small sizes allow. */
const barSizes = { score: 24, of: 15 } as const;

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

/** Where a text lies in the head: the row it stands in, and its place in the row. */
interface Place {
  row: LayoutRectangle;
  text: LayoutRectangle;
}
const nowhere: Place = {
  row: { x: 0, y: 0, width: 0, height: 0 },
  text: { x: 0, y: 0, width: 0, height: 0 },
};

/**
 * Moves a text of the score from its place at rest, in a row `restTop` dp
 * from the top, to its place in the bar, in a row `barTop` dp from the top,
 * and makes it smaller on the way, at `at` from 0 to 1. The text keeps its
 * start edge and its top while it shrinks, and the two places draw the same
 * letters at two sizes, so it lands on its place in the bar.
 */
function intoBar(
  at: number,
  rest: Place,
  bar: Place,
  restTop: number,
  barTop: number,
  rtl: boolean,
) {
  'worklet';
  if (rest.text.height === 0 || bar.text.height === 0) {
    return [{ translateX: 0 }, { translateY: 0 }, { scale: 1 }];
  }
  const startOf = ({ row, text }: Place) => row.x + text.x + (rtl ? text.width : 0);
  return [
    { translateX: (startOf(bar) - startOf(rest)) * at },
    { translateY: (barTop + bar.row.y + bar.text.y - (restTop + rest.row.y + rest.text.y)) * at },
    { scale: 1 + (bar.text.height / rest.text.height - 1) * at },
  ];
}

/** Where the score's two texts lie at rest and in the bar. */
export interface ScorePlaces {
  number: Place;
  of: Place;
  barNumber: Place;
  barOf: Place;
}
const unmeasured: ScorePlaces = {
  number: nowhere,
  of: nowhere,
  barNumber: nowhere,
  barOf: nowhere,
};

/**
 * Gathers where the score's texts lie as they are laid out, and gives each
 * whole set of places to `give`. A shared value set on the JavaScript thread
 * reaches the UI thread later, so a place must never be added to what the
 * shared value gives back there: that loses the places set just before, and
 * the score then stopped under the bar (the PO, 2026-12-22).
 */
export function gatherPlaces(give: (places: ScorePlaces) => void) {
  let places = unmeasured;
  return (key: keyof ScorePlaces, part: keyof Place) => (layout: LayoutRectangle) => {
    places = { ...places, [key]: { ...places[key], [part]: layout } };
    give(places);
  };
}

/**
 * How far the top of the score goes up from its place at rest, in a row
 * `restTop` dp from the top, to its place in the bar, `barTop` dp from the
 * top: at least the 8 dp that the words over it go up as they fade. The
 * greeting and the days to the test go up as far, so that the score never
 * passes over them while they fade (the PO, 2026-12-22).
 */
export function scoreRise(
  { number, barNumber }: Pick<ScorePlaces, 'number' | 'barNumber'>,
  restTop: number,
  barTop: number,
  fit: number,
): number {
  'worklet';
  const least = -8 * fit;
  if (number.text.height === 0 || barNumber.text.height === 0) return least;
  return Math.min(
    least,
    barTop + barNumber.row.y + barNumber.text.y - (restTop + number.row.y + number.text.y),
  );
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
  // and the bar with the score.
  const [wordsHeight, setWordsHeight] = useState(134 * fit);
  const [helloHeight, setHelloHeight] = useState(36 * fit);
  const [barRowHeight, setBarRowHeight] = useState(30 * fit);
  const headHeight = Math.round(
    Math.max(
      top + measures.least * fit,
      top + (measures.wordsTop + measures.underWords) * fit + wordsHeight,
    ),
  );
  useEffect(() => {
    onHeight(headHeight);
  }, [onHeight, headHeight]);

  const barHeight = Math.max(measures.barHeight * fit, barRowHeight + 12 * fit);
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

  // Where the score's two texts lie at rest and in the bar, measured once they
  // are laid out, gathered on the JavaScript thread and given whole to the UI thread.
  const score = useSharedValue<ScorePlaces>(unmeasured);
  const [measure] = useState(() =>
    gatherPlaces((places) => {
      score.set(places);
    }),
  );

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
  const numberStyle = useAnimatedStyle(() => {
    const { number, barNumber } = score.get();
    return {
      transform: intoBar(shrunk(scroll.get(), collapse), number, barNumber, wordsTop, top, rtl),
    };
  });
  const ofStyle = useAnimatedStyle(() => {
    const { of, barOf: inBar } = score.get();
    return {
      transform: intoBar(shrunk(scroll.get(), collapse), of, inBar, wordsTop, top, rtl),
    };
  });
  // The greeting stays in the bar while there is no score, a little smaller.
  const helloStyle = useAnimatedStyle(() => {
    const at = shrunk(scroll.get(), collapse);
    if (standing.kind !== 'score') {
      return {
        opacity: 1,
        transform: [
          { translateY: (barMiddle - (wordsTop + helloHeight / 2)) * at },
          { scale: 1 - 0.22 * at },
        ],
      };
    }
    // With a score, the greeting goes up with it and fades, before it goes under the status bar.
    return {
      opacity: interpolate(at, [0, 0.3], [1, 0], Extrapolation.CLAMP),
      transform: [{ translateY: scoreRise(score.get(), wordsTop, top, fit) * at }, { scale: 1 }],
    };
  });
  const daysStyle = useAnimatedStyle(() => {
    const at = shrunk(scroll.get(), collapse);
    return {
      opacity: interpolate(at, [0, 0.35], [1, 0], Extrapolation.CLAMP),
      transform: [
        {
          translateY:
            standing.kind === 'score'
              ? scoreRise(score.get(), wordsTop, top, fit) * at
              : interpolate(at, [0, 0.35], [0, -8 * fit], Extrapolation.CLAMP),
        },
      ],
    };
  });
  const linesStyle = useAnimatedStyle(() => {
    const at = shrunk(scroll.get(), collapse);
    return {
      opacity: interpolate(at, [0, 0.25], [1, 0], Extrapolation.CLAMP),
      transform: [{ translateY: interpolate(at, [0, 0.25], [0, -8 * fit], Extrapolation.CLAMP) }],
    };
  });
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
  // The texts keep their start edge and their top while they shrink.
  const origin = rtl ? 'right top' : 'left top';
  // The score's letters at the bar's sizes, in lines as much smaller as the letters.
  const numberLine = lineHeightFor(partSizes.score, direction);
  const ofLine = lineHeightFor(partSizes.lesson, direction);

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
      {standing.kind === 'score' ? (
        // The score's places in the bar, which the score shrinks into. Only its places show.
        <View
          style={[styles.barRow, { top, start: 20 * fit, width: wordsWidth, height: barHeight }]}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          pointerEvents="none"
        >
          <View
            style={styles.scoreRow}
            onLayout={(event) => {
              const layout = event.nativeEvent.layout;
              setBarRowHeight(layout.height);
              measure('barNumber', 'row')(layout);
              measure('barOf', 'row')(layout);
            }}
          >
            <AppText
              style={[
                styles.score,
                styles.hidden,
                {
                  fontSize: barSizes.score,
                  lineHeight: (numberLine * barSizes.score) / partSizes.score,
                  letterSpacing: (-1 * barSizes.score) / partSizes.score,
                },
              ]}
              onLayout={(event) => {
                measure('barNumber', 'text')(event.nativeEvent.layout);
              }}
            >
              {String(standing.expected)}
            </AppText>
            <AppText
              style={[
                styles.of,
                styles.hidden,
                {
                  fontSize: barSizes.of,
                  lineHeight: (ofLine * barSizes.of) / partSizes.lesson,
                  marginStart: (3 * fit * barSizes.of) / partSizes.lesson,
                },
              ]}
              onLayout={(event) => {
                measure('barOf', 'text')(event.nativeEvent.layout);
              }}
            >
              {of}
            </AppText>
          </View>
        </View>
      ) : null}
      <Animated.View style={[styles.pressable, pressable]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${hello}. ${days}. ${spoken}`}
          accessibilityHint={openHint}
          onPress={onOpen}
          style={[styles.open, { minHeight: minTouchSize * fit }]}
          testID="standing-open"
        >
          <View
            style={[styles.words, { top: wordsTop, start: 20 * fit, width: wordsWidth }]}
            onLayout={(event) => {
              setWordsHeight(event.nativeEvent.layout.height);
            }}
          >
            <Animated.View
              style={[helloStyle, { transformOrigin: rtl ? 'right center' : 'left center' }]}
              onLayout={(event) => {
                setHelloHeight(event.nativeEvent.layout.height);
              }}
            >
              <AppText style={styles.hello}>{hello}</AppText>
            </Animated.View>
            <Animated.View style={daysStyle}>
              <AppText style={[styles.days, { color: headColours.ink }]}>{days}</AppText>
            </Animated.View>
            {standing.kind === 'score' ? (
              <>
                <View
                  style={[styles.scoreRow, { marginTop: 6 * fit }]}
                  onLayout={(event) => {
                    measure('number', 'row')(event.nativeEvent.layout);
                    measure('of', 'row')(event.nativeEvent.layout);
                  }}
                  testID="standing-score"
                >
                  <Animated.View
                    style={[numberStyle, { transformOrigin: origin }]}
                    onLayout={(event) => {
                      measure('number', 'text')(event.nativeEvent.layout);
                    }}
                  >
                    <AppText style={styles.score}>{String(standing.expected)}</AppText>
                  </Animated.View>
                  <Animated.View
                    style={[ofStyle, { transformOrigin: origin, marginStart: 3 * fit }]}
                    onLayout={(event) => {
                      measure('of', 'text')(event.nativeEvent.layout);
                    }}
                  >
                    <AppText style={[styles.of, { color: headColours.ink }]}>{of}</AppText>
                  </Animated.View>
                </View>
                <Animated.View style={linesStyle}>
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
              <Animated.View style={[linesStyle, { marginTop: 10 * fit }]}>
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
          </View>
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
  barRow: {
    position: 'absolute',
    justifyContent: 'center',
  },
  hidden: {
    opacity: 0,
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
