// The head of Framsteg (C57, SWR-APP-286, SWR-APP-287, D-200), as progress.js
// in docs/06-ux/mockups/src/home draws it: the head of Home, grown down over
// the page, with the same blue, the same arc and the learner's card in its
// ring at the same place. It says how many right answers the learner would
// have in an exam today, how far that is from the pass mark, and how many
// times of ten the learner would pass.
//
// When the page scrolls, the words go up with it and under the bar, each line
// as it comes there; the ring goes up into the bar first, where the likely
// score stands small beside it; and the arc flattens until the blue is the
// slim bar that Home has too (C36).
//
// Opened from the head of Home, the page grows out of it (growth.ts): the
// edge, the ring and the likely score go from where Home has them to where
// they stand here, and each line comes in once the edge has given it room.
import type { TFunction } from 'i18next';
import { useEffect, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import {
  StyleSheet,
  useWindowDimensions,
  View,
  type LayoutChangeEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedProps,
  useAnimatedStyle,
  useDerivedValue,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';

import { shortDayAndMonth } from '../dates';
import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { fontSizes, pageMargin, partSizes } from '../design/tokens';
import { VerdictMark } from '../exam/VerdictMark';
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
  heightOf,
  heightsAt,
  heightsBetween,
  ringGreen,
  sentenceRoom,
  shrunk,
  weightsAt,
  type Heights,
} from '../home/headField';
import { HeadRing, type HeadLearner } from '../home/HeadRing';
import { likelyScoreFrom, ringShare } from '../home/home';
import { leastHeadHeight } from '../home/HomeHead';
import type { Curve } from '../home/road';
import type { Language } from '../i18n/languages';
import { useLanguage } from '../i18n/LanguageProvider';

import { cardsIn, headIn, roomFor, scoreMoved, type Growth } from './growth';
import type { ProgressFacts } from './progressFacts';
import { minutesFor, type Chance } from './progressPage';

/** The measures of the head in dp at a fit of 1, under the status bar. */
const measures = {
  /** The top of the title, under the back button. */
  words: 62,
  /** The height of the words as drawn, until they are laid out. */
  wordsHeight: 230,
  /** The room under the words, down to the foot of the head's arc. */
  underWords: 72,
  /**
   * The top of the likely score, of the bar and of the chance within the words. What stands between the title
   * and the bar is as high in every state, so that the bar keeps its place.
   */
  score: 38,
  middle: 98,
  bar: 158,
  chance: 184,
  /** The slim bar, the middle of its back button and its tag, and where the two end. */
  slimBar: 56,
  barMiddle: 26,
  tagEnd: 46,
  /** The ring in the bar, from the end side, and how far the page scrolls while it goes there. */
  barRingFromEnd: 44,
  ringTravel: 113,
  /** The small score in the bar, from the end side. */
  smallFromEnd: 74,
  /** How far a line goes while it fades out under the bar. */
  fade: 16,
  /** The parts of the chance, their space, and the line where the learner is provklar. */
  part: 11,
  partGap: 5,
} as const;

/** The height of the likely score here, and its size against the one on Home, where it is a little smaller. */
const score = { size: 48, line: 54, onHome: partSizes.score / 48 } as const;

/** The empty parts of a bar on the blue. */
const empty = 'rgba(255, 255, 255, 0.5)';

/** How far down the page's cards begin, under the head's arc at its start side. */
const underArc = 12;

/** The room that the page keeps for the head as drawn, until its words are laid out. */
export function headRoom(top: number, fit: number): number {
  const [, , , low] = headMeasures.arc;
  return Math.round(
    top + (measures.words + measures.wordsHeight + measures.underWords - low + underArc) * fit,
  );
}

/** What the head says, on the page and to screen readers. */
export interface HeadWords {
  /** The number on top, and what it is out of. */
  number?: { value: string; of: string };
  /** The sentence in the number's place, in the free version or while the package cannot show a score. */
  sentence?: string;
  status?: string;
  range?: string;
  /** The two lines under the bar, of which one stands out. */
  chance?: readonly { text: string; strong: boolean }[];
  /** All of it for screen readers. */
  spoken: string;
}

export function headWords(
  t: TFunction,
  { standing, status, chance, needed }: ProgressFacts,
  language: Language,
): HeadWords {
  const say = (words: Omit<HeadWords, 'spoken'>, first?: string): HeadWords => ({
    ...words,
    spoken: [
      first ??
        (words.number === undefined ? words.sentence : `${words.number.value} ${words.number.of}.`),
      words.status === undefined ? undefined : `${words.status}.`,
      words.chance?.map(({ text }) => text).join(' '),
    ]
      .filter((text) => text !== undefined)
      .join(' '),
  });
  switch (standing.kind) {
    case 'premium':
      return say({
        sentence: t('home.withPremium'),
        chance: t('progress.chance.free')
          .split('\n')
          .map((text) => ({ text, strong: false })),
      });
    case 'unknown':
      return say({ sentence: t('home.noScore') });
    case 'first':
      return say({
        number: {
          value: String(standing.answered),
          of: t('progress.first.of', { total: likelyScoreFrom }),
        },
        status: t('progress.first.left', { count: standing.left }),
        chance: [
          {
            text: t('progress.first.minutes', { count: minutesFor(standing.left) }),
            strong: true,
          },
          { text: t('progress.first.then'), strong: false },
        ],
      });
    case 'score':
      return say(
        {
          number: {
            value: String(standing.expected),
            of: t('home.scoreOf', { scored: standing.scored }),
          },
          status: statusText(t, status, language),
          range: t('home.scoreLine', {
            low: standing.low,
            high: standing.high,
            passMark: standing.passMark,
          }),
          chance:
            chance === undefined
              ? [
                  { text: t('progress.chance.needed', { count: needed }), strong: true },
                  { text: t('progress.chance.neededThen'), strong: false },
                ]
              : [
                  { text: t('progress.chance.today'), strong: false },
                  { text: chanceText(t, chance), strong: true },
                ],
        },
        t('home.scoreSpoken', {
          score: standing.expected,
          scored: standing.scored,
          low: standing.low,
          high: standing.high,
          passMark: standing.passMark,
        }),
      );
  }
}

/** Where the likely score is against the pass mark, in words (SWR-APP-287). */
function statusText(
  t: TFunction,
  status: ProgressFacts['status'],
  language: Language,
): string | undefined {
  switch (status?.kind) {
    case undefined:
      return undefined;
    case 'left':
      return t('progress.status.left', { count: status.count });
    case 'over':
      return status.count === 0
        ? t('progress.status.atPass')
        : t('progress.status.over', { count: status.count });
    case 'provklar':
      return t('progress.status.provklar', { day: shortDayAndMonth(status.since, language) });
  }
}

/** The chance to pass, as times of ten (SWR-APP-286). */
function chanceText(t: TFunction, { words, times }: Chance): string {
  if (words === 'less') return t('progress.chance.less');
  if (words === 'more') return t('progress.chance.more');
  return t('progress.chance.times', { count: times });
}

interface ProgressHeadProps extends HeadLearner {
  facts: ProgressFacts;
  words: HeadWords;
  /** How far the page has scrolled, in dp, which shrinks the head into the bar. */
  scroll: SharedValue<number>;
  /** How far the page has grown out of Home. */
  growth: Growth;
  /** Gets the room that the page keeps for the head over its cards. */
  onHeight: (height: number) => void;
}

/** The head of Framsteg, over the top of the page, which takes the touches and speaks for it. */
export function ProgressHead({
  name,
  picture,
  test,
  facts,
  words,
  scroll,
  growth,
  onHeight,
}: ProgressHeadProps) {
  const { t } = useTranslation();
  const { direction } = useLanguage();
  const rtl = direction === 'rtl';
  const fit = useFit();
  const { width } = useWindowDimensions();
  const { top } = useSafeAreaInsets();
  const { standing } = facts;

  // The head grows with its words, so that the arc stays under them at any text size.
  const [wordsHeight, setWordsHeight] = useState(measures.wordsHeight * fit);
  const wordsTop = top + measures.words * fit;
  const headHeight = Math.round(wordsTop + wordsHeight + measures.underWords * fit);
  const rest = arcOf(width, headHeight, fit);
  const bar = barOf(width, top + measures.slimBar * fit, fit);
  const room = Math.round(rest[3][1] + underArc * fit);
  useEffect(() => {
    onHeight(room);
  }, [onHeight, room]);

  // The arc's low end goes up as fast as the cards, so the head follows the finger.
  const collapse = Math.max(1, rest[3][1] - bar[3][1]);
  // The ring stands where Home has it, so that the two pages are one head.
  const ringMiddle = arcAt(
    arcOf(width, Math.round(top + leastHeadHeight * fit), fit),
    width - headMeasures.ringFromEnd * fit,
  );
  const barMiddle = top + measures.barMiddle * fit;
  const collar = headMeasures.collar * fit;
  const { home, shape } = growth;
  const edge = useDerivedValue(() => {
    const page = heightsAt(shrunk(scroll.get(), collapse), rest, bar);
    const from = home.get();
    return from === undefined ? page : heightsBetween(from.edge, page, shape.get());
  });
  const fieldProps = useAnimatedProps(() => ({ d: fieldTo(edge.get(), rest) }));
  // The contour lines belong to the head at rest, as on Home, and come as it settles there.
  const contourStyle = useAnimatedStyle(() => ({
    opacity: Math.min(
      interpolate(scroll.get(), [0, 16 * fit], [1, 0], Extrapolation.CLAMP),
      interpolate(shape.get(), [0.94, 1], [0, 1], Extrapolation.CLAMP),
    ),
  }));
  const bandProps = useAnimatedProps(() => ({ d: bandFrom(edge.get(), rest) }));
  const ringStyle = useAnimatedStyle(() => {
    const at = shrunk(scroll.get(), measures.ringTravel * fit);
    const here = {
      along: (headMeasures.ringFromEnd - measures.barRingFromEnd) * fit * (rtl ? -1 : 1) * at,
      middle: between(ringMiddle, barMiddle, at),
      scale: between(1, headMeasures.barCollar / headMeasures.collar, at),
    };
    const from = home.get()?.ring ?? here;
    const to = shape.get();
    return {
      transform: [
        { translateX: between(from.along, here.along, to) },
        { translateY: between(from.middle, here.middle, to) - ringMiddle },
        { scale: between(from.scale, here.scale, to) },
      ],
    };
  });
  const wordsStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: -Math.max(0, scroll.get()) }],
  }));

  // Where the two groups of lines begin within the words: the likely score, and the chance.
  const [scoreTop, setScoreTop] = useState(measures.score * fit);
  const [chanceTop, setChanceTop] = useState(measures.chance * fit);
  const fade = measures.fade * fit;
  const barred = top + measures.tagEnd * fit;
  const [barTop, setBarTop] = useState(measures.bar * fit);
  const roomFrom = (y: number): LineRoom => ({
    scroll,
    top: wordsTop + y,
    under: barred,
    fade,
    growth,
    rest,
    start: pageMargin * fit,
  });
  // The small score comes as the large one has gone under the bar.
  const smallFrom = wordsTop + scoreTop - barred - fade / 2;
  const smallStyle = useAnimatedStyle(() => ({
    opacity:
      interpolate(scroll.get(), [smallFrom, smallFrom + fade], [0, 1], Extrapolation.CLAMP) *
      headIn(growth),
  }));
  // The lock on the ring is not on Home.
  const lockStyle = useAnimatedStyle(() => ({ opacity: cardsIn(growth) }));

  // The words beside the ring keep clear of it, and those under it have the whole width.
  const whole = width - 2 * pageMargin * fit;
  const besideRing =
    whole - (headMeasures.ringFromEnd - pageMargin + headMeasures.collar / 2 + 12) * fit;
  const [provklar, setProvklar] = useState(0);
  const parts = partsOf(facts);
  return (
    <View
      style={[styles.head, { height: headHeight }]}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      testID="progress-head"
    >
      <HeadField width={width} height={headHeight} mirrored={rtl} fieldProps={fieldProps} />
      <Animated.View style={[styles.lines, contourStyle]}>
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
      <Animated.View
        style={[styles.words, { top: wordsTop, start: pageMargin * fit, width: whole }, wordsStyle]}
        onLayout={(event) => {
          setWordsHeight(event.nativeEvent.layout.height);
        }}
        testID="progress-words"
      >
        <Line room={roomFrom(0)} style={{ maxWidth: besideRing }}>
          <AppText style={styles.title}>{t('home.first.title')}</AppText>
        </Line>
        <View
          style={{ minHeight: measures.middle * fit, marginTop: 2 * fit }}
          onLayout={(event) => {
            setScoreTop(event.nativeEvent.layout.y);
          }}
        >
          {words.number === undefined ? null : (
            <ScoreLine
              room={roomFrom(scoreTop)}
              edge={edge}
              style={[styles.number, { gap: 7 * fit, maxWidth: besideRing }]}
              testID="progress-number"
            >
              <AppText style={styles.score}>{words.number.value}</AppText>
              <AppText style={styles.of}>{words.number.of}</AppText>
            </ScoreLine>
          )}
          {words.sentence === undefined ? null : (
            <Line
              room={roomFrom(scoreTop)}
              style={{ marginTop: 10 * fit, maxWidth: besideRing + sentenceRoom * fit }}
            >
              <AppText style={styles.sentence} testID="progress-sentence">
                {words.sentence}
              </AppText>
            </Line>
          )}
          {words.status === undefined ? null : (
            <Line
              room={roomFrom(scoreTop)}
              style={[styles.status, { gap: 7 * fit, maxWidth: besideRing + 17 * fit }]}
              testID="progress-status"
            >
              {facts.status?.kind === 'provklar' ? <VerdictMark passed size={18} /> : null}
              <AppText style={styles.statusText}>{words.status}</AppText>
            </Line>
          )}
          {words.range === undefined ? null : (
            <Line room={roomFrom(scoreTop)} style={{ marginTop: fit }}>
              <AppText style={styles.range} testID="progress-range">
                {words.range}
              </AppText>
            </Line>
          )}
        </View>
        {words.chance === undefined ? null : (
          <>
            {parts === undefined ? (
              <Line room={roomFrom(0)} style={[styles.whole, { marginTop: 22 * fit }]}>
                <AnswersBar share={answersShare(facts)} />
              </Line>
            ) : (
              <Line
                room={{ ...roomFrom(0), growth: undefined }}
                style={[styles.whole, { marginTop: 22 * fit }]}
                onTop={setBarTop}
              >
                <TenParts
                  done={parts}
                  width={whole}
                  room={roomFrom(barTop)}
                  label={provklar}
                  onLabel={setProvklar}
                />
              </Line>
            )}
            <View
              style={{
                marginTop: 15 * fit,
                maxWidth:
                  parts === undefined ? whole : provklarPlace(whole, provklar).start - 10 * fit,
              }}
              onLayout={(event) => {
                setChanceTop(event.nativeEvent.layout.y);
              }}
              testID="progress-chance"
            >
              {words.chance.map(({ text, strong }) => (
                <Line key={text} room={roomFrom(chanceTop)}>
                  <AppText style={[styles.chance, strong && styles.strong]}>{text}</AppText>
                </Line>
              ))}
            </View>
          </>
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
        <HeadRing
          name={name}
          picture={picture}
          test={test}
          standing={standing}
          ring={ringShare(standing)}
        />
        {standing.kind === 'premium' ? (
          <Animated.View style={[styles.lock, { top: -2 * fit, start: -2 * fit }, lockStyle]}>
            <RingLock />
          </Animated.View>
        ) : null}
      </Animated.View>
      {words.number === undefined ? null : (
        <Animated.View
          style={[
            styles.small,
            {
              top: barMiddle - 12 * fit,
              end: measures.smallFromEnd * fit,
              height: 24 * fit,
              gap: 4 * fit,
            },
            smallStyle,
          ]}
          testID="progress-small"
        >
          <AppText style={styles.smallScore}>{words.number.value}</AppText>
          <AppText style={styles.smallOf}>{words.number.of}</AppText>
        </Animated.View>
      )}
    </View>
  );
}

/** The green parts of the ten, none of them in the free version, or undefined while the head shows the way there. */
function partsOf({ standing, chance }: ProgressFacts): number | undefined {
  return standing.kind === 'premium' ? 0 : chance?.parts;
}

/** How far the answers have come to the first picture, and then to the chance to pass, from 0 to 1. */
function answersShare({ standing, answered, needed }: ProgressFacts): number {
  return standing.kind === 'first' ? answered / likelyScoreFrom : answered / (answered + needed);
}

/** Where the lines of the head go out as the page scrolls, and come in as it grows out of Home. */
interface LineRoom {
  scroll: SharedValue<number>;
  /** The top of the group of the lines on the screen. */
  top: number;
  /** Where the back button and the tag of the bar end, which no line may cross. */
  under: number;
  /** How far a line goes while it fades out, and how far the edge goes while the line fades in. */
  fade: number;
  /** How far the page has grown out of Home, or undefined for what comes in by itself. */
  growth: Growth | undefined;
  /** The edge of the blue at rest, and where the words begin. */
  rest: Curve;
  start: number;
}

/** A line within its group, as laid out. */
interface Box {
  y: number;
  width: number;
  height: number;
}

/** What the edge of the blue has to give a line room: how much its points weigh over the line's end, and where it ends. */
function placeOf({ top, rest, start }: LineRoom, box: Box): Place {
  const weights = weightsAt(rest, start + box.width);
  return { bottom: top + box.y + box.height, weights, edge: heightOf(edgeOf(rest), weights) };
}
interface Place {
  bottom: number;
  weights: Heights;
  edge: number;
}

/** How much of a line shows while the page has scrolled, from 0 to 1. */
function underBar({ scroll, top, under, fade }: LineRoom, box: Box | undefined): number {
  'worklet';
  return box === undefined
    ? 1
    : Math.min(1, Math.max(0, (top + box.y - Math.max(0, scroll.get()) - under) / fade));
}

/** How much of a line shows while the page grows out of Home, from 0 to 1. */
function outOfHome({ growth, fade }: LineRoom, place: Place | undefined): number {
  'worklet';
  const from = growth?.home.get();
  if (growth === undefined || from === undefined) return 1;
  const shown = headIn(growth);
  if (place === undefined) return shown;
  const edge = { home: heightOf(from.edge, place.weights), page: place.edge };
  return Math.min(shown, roomFor(place.bottom, edge, growth.shape.get(), fade));
}

interface LineProps {
  room: LineRoom;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
  /** Gets the top of the line within its group. */
  onTop?: (y: number) => void;
  testID?: string;
}

/** A line of the head's words, which fades out as it comes to the bar. */
function Line({ room, style, children, onTop, testID }: LineProps) {
  const [box, setBox] = useState<Box>();
  const place = box === undefined ? undefined : placeOf(room, box);
  const shown = useAnimatedStyle(() => ({
    opacity: Math.min(underBar(room, box), outOfHome(room, place)),
  }));
  return (
    <Animated.View
      style={[styles.line, style, shown]}
      onLayout={(event: LayoutChangeEvent) => {
        setBox(event.nativeEvent.layout);
        onTop?.(event.nativeEvent.layout.y);
      }}
      testID={testID}
    >
      {children}
    </Animated.View>
  );
}

/**
 * The likely score, which Home has too, a little smaller and in another place,
 * and so never goes out between the two. Only where the head of Home is a bar,
 * without its score, does it come in and go out with the edge of the blue.
 */
function ScoreLine({
  room,
  edge,
  style,
  children,
  testID,
}: LineProps & { edge: SharedValue<Heights> }) {
  const fit = useFit();
  const { fontScale } = useWindowDimensions();
  const { direction } = useLanguage();
  const [box, setBox] = useState<Box>();
  const place = box === undefined ? undefined : placeOf(room, box);
  const height = box?.height ?? score.line * fit * fontScale;
  const middle = room.top + (box?.y ?? 0) + height / 2;
  const { scroll, growth, fade } = room;
  const placed = useAnimatedStyle(() => {
    const from = growth?.home.get()?.score;
    const here = underBar(room, box);
    if (growth === undefined || from === undefined) {
      return {
        opacity: Math.min(here, outOfHome(room, place)),
        transform: [{ translateY: 0 }, { scale: 1 }],
      };
    }
    const moved = scoreMoved(growth);
    const away = (from.middle - (middle - Math.max(0, scroll.get()))) * (1 - moved);
    const bottom = middle - Math.max(0, scroll.get()) + away + height / 2;
    const field = place === undefined ? bottom + fade : heightOf(edge.get(), place.weights);
    return {
      opacity: Math.min(
        between(from.shown, here, moved),
        interpolate(field - bottom, [0, fade], [0, 1], Extrapolation.CLAMP),
      ),
      transform: [{ translateY: away }, { scale: between(from.scale * score.onHome, 1, moved) }],
    };
  });
  return (
    <Animated.View
      style={[
        styles.line,
        style,
        { transformOrigin: direction === 'rtl' ? 'right center' : 'left center' },
        placed,
      ]}
      onLayout={(event: LayoutChangeEvent) => {
        setBox(event.nativeEvent.layout);
      }}
      testID={testID}
    >
      {children}
    </Animated.View>
  );
}

/** The way to the first picture or to the chance: how many of the answers that it needs the learner has given. */
function AnswersBar({ share }: { share: number }) {
  const fit = useFit();
  const corner = { borderRadius: (measures.part / 2) * fit };
  return (
    <View style={[styles.track, corner, { height: measures.part * fit }]}>
      <View
        style={[styles.fill, corner, { width: `${String(Math.min(100, 100 * share))}%` }]}
        testID="progress-answers"
      />
    </View>
  );
}

/** Where the word of the line of provklar stands: its middle under the line, but never past the end of the parts. */
function provklarPlace(width: number, label: number): { start: number; line: number } {
  const line = 0.9 * width;
  return { start: Math.min(line - label / 2, width - label), line };
}

/**
 * Ten parts, one for each time of ten (C58, SWR-APP-286), with those that the
 * learner would pass today in green. The tenth never fills, because nobody can
 * promise it, and the line before it says where the learner is provklar.
 */
function TenParts({
  done,
  width,
  room,
  label,
  onLabel,
}: {
  done: number;
  width: number;
  /** The room of the parts, which come in one after the other. */
  room: LineRoom;
  /** The width of the word under the line, which `onLabel` gets once it is laid out. */
  label: number;
  onLabel: (width: number) => void;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  const place = provklarPlace(width, label);
  const height = measures.part * fit;
  const gap = measures.partGap * fit;
  return (
    <View style={[styles.parts, { width, height, gap }]} testID="progress-parts">
      {Array.from({ length: 10 }, (_, index) => (
        <ComingIn
          key={index}
          room={room}
          box={{ y: 0, width: ((index + 1) * (width + gap)) / 10 - gap, height }}
          style={[styles.part, { borderRadius: height / 2 }, index < done && styles.done]}
          testID={index < done ? 'progress-part-done' : 'progress-part'}
        />
      ))}
      <ComingIn
        room={room}
        box={{ y: 0, width: place.line, height: 16 * fit }}
        style={[
          styles.ready,
          {
            start: place.line - 0.75 * fit,
            top: -5 * fit,
            width: 1.5 * fit,
            height: 21 * fit,
            borderRadius: fit,
          },
        ]}
      />
      <ComingIn
        room={room}
        box={{ y: 0, width: place.start + label, height: 38 * fit }}
        style={[styles.readyPlace, { start: place.start, top: 20 * fit }]}
      >
        <AppText
          style={[styles.readyText, label === 0 && styles.off]}
          onLayout={(event) => {
            onLabel(event.nativeEvent.layout.width);
          }}
        >
          {t('plan.title.provklar')}
        </AppText>
      </ComingIn>
    </View>
  );
}

/** A part of the row that comes in as the edge of the blue gives it room. */
function ComingIn({
  room,
  box,
  style,
  children,
  testID,
}: {
  room: LineRoom;
  box: Box;
  style: StyleProp<ViewStyle>;
  children?: ReactNode;
  testID?: string;
}) {
  const place = placeOf(room, box);
  const shown = useAnimatedStyle(() => ({ opacity: outOfHome(room, place) }));
  return (
    <Animated.View style={[style, shown]} testID={testID}>
      {children}
    </Animated.View>
  );
}

/** The lock at the corner of the ring in the free version, whose score comes with premium (SWR-APP-293). */
function RingLock() {
  const fit = useFit();
  const size = 34 * fit;
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" testID="progress-lock">
      <Circle cx={12} cy={12} r={12} fill="#ffffff" />
      <Circle cx={12} cy={12} r={10} fill={headColours.ink} />
      <Path
        d="M9.1 11h5.8a1.7 1.7 0 0 1 1.7 1.7v3.5a1.7 1.7 0 0 1-1.7 1.7H9.1a1.7 1.7 0 0 1-1.7-1.7v-3.5A1.7 1.7 0 0 1 9.1 11Z"
        fill="#ffffff"
      />
      <Path d="M9.3 11V9.3a2.7 2.7 0 0 1 5.4 0V11" fill="none" stroke="#ffffff" strokeWidth={1.9} />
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
  lines: {
    position: 'absolute',
    top: 0,
    start: 0,
  },
  words: {
    position: 'absolute',
  },
  line: {
    alignSelf: 'flex-start',
  },
  whole: {
    alignSelf: 'stretch',
  },
  title: {
    fontSize: partSizes.page,
    fontWeight: '600',
  },
  number: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  score: {
    fontSize: score.size,
    lineHeight: score.line,
    fontWeight: '600',
    letterSpacing: -1,
  },
  of: {
    flexShrink: 1,
    color: headColours.ink,
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '600',
  },
  sentence: {
    fontSize: 18,
    fontWeight: '600',
  },
  status: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusText: {
    flexShrink: 1,
    fontSize: partSizes.lesson,
    lineHeight: 23,
    fontWeight: '600',
  },
  range: {
    color: headColours.ink,
    fontSize: fontSizes.small,
  },
  chance: {
    lineHeight: 23,
  },
  strong: {
    fontWeight: '600',
  },
  track: {
    backgroundColor: empty,
  },
  fill: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    start: 0,
    backgroundColor: ringGreen,
  },
  parts: {
    flexDirection: 'row',
  },
  part: {
    flex: 1,
    backgroundColor: empty,
  },
  done: {
    backgroundColor: ringGreen,
  },
  ready: {
    position: 'absolute',
    backgroundColor: headColours.ink,
  },
  readyPlace: {
    position: 'absolute',
  },
  readyText: {
    color: headColours.ink,
    fontSize: partSizes.source,
  },
  off: {
    opacity: 0,
  },
  collar: collarStyle,
  lock: {
    position: 'absolute',
    boxShadow: '0 1px 2px rgba(30, 42, 59, 0.25)',
    borderRadius: 999,
  },
  small: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  smallScore: {
    fontSize: fontSizes.question,
    lineHeight: 24,
    fontWeight: '600',
  },
  smallOf: {
    color: headColours.ink,
    fontSize: fontSizes.small,
    lineHeight: 24,
    fontWeight: '600',
  },
});
