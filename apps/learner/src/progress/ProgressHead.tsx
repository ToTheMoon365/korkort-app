// The head of Framsteg (C57, SWR-APP-286, SWR-APP-287, D-200), as progress.js
// in docs/06-ux/mockups/src/home draws it: the head of Home, grown down over
// the page (PageHead.tsx). It says how many right answers the learner would
// have in an exam today, how far that is from the pass mark, and how many
// times of ten the learner would pass. In the bar the likely score stands
// small beside the ring.
//
// Opened from the head of Home, the likely score goes from where Home has it
// to where it stands here.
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
  useAnimatedStyle,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';

import { shortDayAndMonth } from '../dates';
import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { fontSizes, pageMargin, partSizes } from '../design/tokens';
import { VerdictMark } from '../exam/VerdictMark';
import { cardsIn, headIn, scoreMoved, type Growth } from '../home/growth';
import {
  between,
  headColours,
  headMeasures,
  heightOf,
  ringGreen,
  sentenceRoom,
  type Heights,
} from '../home/headField';
import { HeadRing } from '../home/HeadRing';
import { likelyScoreFrom, ringShare } from '../home/home';
import {
  besideRing,
  HeadLine,
  HeadWordsBox,
  lineRoom,
  outOfHome,
  PageHeadBox,
  PageHeadField,
  pageHeadMeasures,
  PageRing,
  placeOf,
  underBar,
  usePageHead,
  type Box,
  type HeadLineProps,
  type LineRoom,
} from '../home/PageHead';
import type { Language } from '../i18n/languages';
import { useLanguage } from '../i18n/LanguageProvider';
import type { OnCard } from '../newLearner/learnerOnCard';

import type { ProgressFacts } from './progressFacts';
import { minutesFor, type Chance } from './progressPage';

/** The measures of the head in dp at a fit of 1. */
const measures = {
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
  /** The small score in the bar, from the end side. */
  smallFromEnd: 74,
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
    top +
      (pageHeadMeasures.words + measures.wordsHeight + measures.underWords - low + underArc) * fit,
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
    case 'free':
      return say({
        sentence: t('home.withWholeWay'),
        chance: t('progress.chance.free')
          .split('\n')
          .map((text) => ({ text, strong: false })),
      });
    case 'unknown':
      return say({ sentence: t('home.noScore') });
    case 'first':
      return say({
        number: {
          value: String(standing.answers),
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

interface ProgressHeadProps extends OnCard {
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
  const fit = useFit();
  const { width } = useWindowDimensions();
  const { top } = useSafeAreaInsets();
  const { standing } = facts;

  // The head grows with its words, so that the arc stays under them at any text size.
  const [wordsHeight, setWordsHeight] = useState(measures.wordsHeight * fit);
  const wordsTop = top + pageHeadMeasures.words * fit;
  const headHeight = Math.round(wordsTop + wordsHeight + measures.underWords * fit);
  const head = usePageHead({ height: headHeight, scroll, growth });
  const { rest, edge, barMiddle } = head;
  const room = Math.round(rest[3][1] + underArc * fit);
  useEffect(() => {
    onHeight(room);
  }, [onHeight, room]);

  // Where the two groups of lines begin within the words: the likely score, and the chance.
  const [scoreTop, setScoreTop] = useState(measures.score * fit);
  const [chanceTop, setChanceTop] = useState(measures.chance * fit);
  const [barTop, setBarTop] = useState(measures.bar * fit);
  const roomFrom = (y: number): LineRoom =>
    lineRoom(head, { top: wordsTop + y, statusBar: top, fit });
  // The small score comes as the large one has gone under the bar.
  const { under, fade } = roomFrom(0);
  const smallFrom = wordsTop + scoreTop - under - fade / 2;
  const smallStyle = useAnimatedStyle(() => ({
    opacity:
      interpolate(scroll.get(), [smallFrom, smallFrom + fade], [0, 1], Extrapolation.CLAMP) *
      headIn(growth),
  }));
  // The lock on the ring is not on Home.
  const lockStyle = useAnimatedStyle(() => ({ opacity: cardsIn(growth) }));

  // The words beside the ring keep clear of it, and those under it have the whole width.
  const whole = width - 2 * pageMargin * fit;
  const beside = besideRing(width, fit);
  const [provklar, setProvklar] = useState(0);
  const parts = partsOf(facts);
  return (
    <PageHeadBox height={headHeight} testID="progress-head">
      <PageHeadField head={head} />
      <HeadWordsBox
        head={head}
        top={wordsTop}
        width={whole}
        onHeight={setWordsHeight}
        testID="progress-words"
      >
        <HeadLine room={roomFrom(0)} style={{ maxWidth: beside }}>
          <AppText style={styles.title}>{t('home.first.title')}</AppText>
        </HeadLine>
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
              style={[styles.number, { gap: 7 * fit, maxWidth: beside }]}
              testID="progress-number"
            >
              <AppText style={styles.score}>{words.number.value}</AppText>
              <AppText style={styles.of}>{words.number.of}</AppText>
            </ScoreLine>
          )}
          {words.sentence === undefined ? null : (
            <HeadLine
              room={roomFrom(scoreTop)}
              style={{ marginTop: 10 * fit, maxWidth: beside + sentenceRoom * fit }}
            >
              <AppText style={styles.sentence} testID="progress-sentence">
                {words.sentence}
              </AppText>
            </HeadLine>
          )}
          {words.status === undefined ? null : (
            <HeadLine
              room={roomFrom(scoreTop)}
              style={[styles.status, { gap: 7 * fit, maxWidth: beside + 17 * fit }]}
              testID="progress-status"
            >
              {facts.status?.kind === 'provklar' ? <VerdictMark passed size={18} /> : null}
              <AppText style={styles.statusText}>{words.status}</AppText>
            </HeadLine>
          )}
          {words.range === undefined ? null : (
            <HeadLine room={roomFrom(scoreTop)} style={{ marginTop: fit }}>
              <AppText style={styles.range} testID="progress-range">
                {words.range}
              </AppText>
            </HeadLine>
          )}
        </View>
        {words.chance === undefined ? null : (
          <>
            {parts === undefined ? (
              <HeadLine room={roomFrom(0)} style={[styles.whole, { marginTop: 22 * fit }]}>
                <AnswersBar share={answersShare(facts)} />
              </HeadLine>
            ) : (
              <HeadLine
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
              </HeadLine>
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
                <HeadLine key={text} room={roomFrom(chanceTop)}>
                  <AppText style={[styles.chance, strong && styles.strong]}>{text}</AppText>
                </HeadLine>
              ))}
            </View>
          </>
        )}
      </HeadWordsBox>
      <PageRing head={head}>
        <HeadRing
          name={name}
          picture={picture}
          test={test}
          standing={standing}
          ring={ringShare(standing)}
        />
        {standing.kind === 'free' ? (
          <Animated.View style={[styles.lock, { top: -2 * fit, start: -2 * fit }, lockStyle]}>
            <RingLock />
          </Animated.View>
        ) : null}
      </PageRing>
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
    </PageHeadBox>
  );
}

/** The green parts of the ten, none of them in the free version, or undefined while the head shows the way there. */
function partsOf({ standing, chance }: ProgressFacts): number | undefined {
  return standing.kind === 'free' ? 0 : chance?.parts;
}

/** How far the answers have come to the first picture, and then to the chance to pass, from 0 to 1. */
function answersShare({ standing, answers, needed }: ProgressFacts): number {
  return standing.kind === 'first' ? answers / likelyScoreFrom : answers / (answers + needed);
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
}: HeadLineProps & { edge: SharedValue<Heights> }) {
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

/** The lock at the corner of the ring in the free version, whose score comes with Hela vägen (SWR-APP-293). */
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
