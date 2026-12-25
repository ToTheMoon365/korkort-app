import type { LucideIcon } from 'lucide-react-native';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import LayoutGrid from 'lucide-react-native/icons/layout-grid';
import Signpost from 'lucide-react-native/icons/signpost';
import { useState, type ComponentProps, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import {
  AccessibilityInfo,
  StyleSheet,
  useWindowDimensions,
  View,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type TextStyle,
} from 'react-native';
import Animated, {
  cancelAnimation,
  Extrapolation,
  interpolate,
  interpolateColor,
  scrollTo,
  useAnimatedReaction,
  useAnimatedRef,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '../design/AppText';
import { Button } from '../design/Button';
import { Unfitted, useFit } from '../design/fit';
import { Icon } from '../design/Icon';
import { firstHalf, pageOpacity, pageScale, pageSpring } from '../design/pageMotion';
import { Pressable } from '../design/Pressable';
import { PressGround } from '../design/PressGround';
import { raisedWaveBottom, raisedWaveEdge, RaisedWave } from '../design/RaisedWave';
import {
  colours,
  fontSizes,
  lineHeightFor,
  minTouchSize,
  pageMargin,
  spacing,
} from '../design/tokens';
import { useLanguage } from '../i18n/LanguageProvider';
import type { Direction } from '../i18n/languages';

import {
  CoachExample,
  Crossroads,
  crossroadsWidth,
  drawnScreenWidth,
  exampleWidth,
  PackageGrid,
  QuestionExample,
  TourLabel,
} from './TourArt';

/**
 * A page of the tour: the key of its texts, its picture at a scale, the
 * picture's width in the drawings, the widest that the picture may be as a
 * share of the screen's width, and the least scale of the picture. Below the
 * least scale, the page scrolls instead, as at a large text size. A page
 * may have a label at its top that names what it shows: the practice
 * questions, which are scenarios on the road, the coach, or all the packages
 * in one app (PO, 2026-12-17).
 */
interface Page {
  key: 'crossroads' | 'answers' | 'coach' | 'packages';
  art: (scale: number) => ReactNode;
  drawnWidth: number;
  widest: number;
  least: number;
  label?: {
    icon: LucideIcon | 'coach';
    text: 'welcome.answers.tag' | 'welcome.coach.tag' | 'welcome.packages.tag';
  };
}

/** The share of the screen's width that an example takes in the drawings. */
const exampleShare = exampleWidth / drawnScreenWidth;

/** The pages of the tour in reading order. */
const pages: readonly Page[] = [
  // The crossroads may grow until a quarter wider than the screen: its
  // vehicles and trees lie between 10 and 90 % of its width, and stay in view.
  {
    key: 'crossroads',
    art: (scale) => <Crossroads scale={scale} />,
    drawnWidth: crossroadsWidth,
    widest: 1.25,
    least: 0.6,
  },
  {
    key: 'answers',
    art: (scale) => <QuestionExample scale={scale} />,
    drawnWidth: exampleWidth,
    widest: exampleShare,
    least: 0.5,
    label: { icon: Signpost, text: 'welcome.answers.tag' },
  },
  {
    key: 'coach',
    art: (scale) => <CoachExample scale={scale} />,
    drawnWidth: exampleWidth,
    widest: exampleShare,
    least: 0.5,
    label: { icon: 'coach', text: 'welcome.coach.tag' },
  },
  {
    key: 'packages',
    art: (scale) => <PackageGrid scale={scale} />,
    drawnWidth: exampleWidth,
    widest: exampleShare,
    least: 0.5,
    label: { icon: LayoutGrid, text: 'welcome.packages.tag' },
  },
];

const last = pages.length - 1;

/** The largest scale of a picture, so that a tablet does not blow it up. */
const largestScale = 1.4;

/** The least space between a page's label and the wave above it, or the page under it. */
const labelGap = spacing.s;

/**
 * The share of a page's width over which its label fades out as the page
 * moves away, and in as it comes: the label is gone before it reaches the
 * wave, which reaches lower to its left (PO, 2026-12-17).
 */
const labelFade = 0.15;

/** The space between the texts of a page and the row of Skip, the dots and Next, or Get started. */
const pageBottom = spacing.l;
/** The space between Get started and the row of Skip, the dots and Next under it. */
const footerGap = spacing.s;
/** The space at the sides of Skip and Next. */
const footerSide = 12;

/** The dots that show the page: a dot, the longer dot of the page on the screen, and the gap between them. */
const dotSize = spacing.s;
const dotLong = spacing.l;
const dotGap = spacing.s;
const dotsWidth = dotLong + last * (dotSize + dotGap);

/**
 * The line breaks of the titles and of the texts under them: lines of even
 * length, so that no short line ends a text. Each text is long enough for
 * three such lines on a phone.
 */
const evenLines = { textBreakStrategy: 'balanced', lineBreakStrategyIOS: 'push-out' } as const;

/** The heights of a short and a tall screen in dp, between which the text under the titles grows. */
const shortScreen = 740;
const tallScreen = 880;

/** The size of the text under the titles on a tall screen. */
const tallLead = 18;

/**
 * The size of the text under each page's title (D-136): the size of the body
 * text on a short screen, growing with the screen's height to 18 on a tall
 * one. On a tall screen the text then fills the width of the page in three
 * long lines, and on a short one the picture keeps its room.
 */
function leadStyle(height: number, direction: Direction): TextStyle & { fontSize: number } {
  const share = Math.min(1, Math.max(0, (height - shortScreen) / (tallScreen - shortScreen)));
  const between = (from: number, to: number) => from + (to - from) * share;
  return {
    fontSize: between(fontSizes.body, tallLead),
    lineHeight: between(
      lineHeightFor(fontSizes.body, direction),
      lineHeightFor(tallLead, direction),
    ),
  };
}

/**
 * The titles stand on one line when the longest fits at a size at least this
 * many times the size of the text under them. Otherwise every title breaks
 * where its text says, so that the pages stay alike (PO, 2026-12-17).
 */
const titleOverLead = 1.25;

/** The line height of a title on one line, as a share of its size: that of the display size. */
const titleLeading = lineHeightFor(fontSizes.display) / fontSizes.display;

/** A title on one line: its break becomes a space. */
function oneLine(title: string): string {
  return title.replace(/\s*\n\s*/g, ' ');
}

/**
 * The size of the titles on one line, at which the widest of them fills the
 * room of a title, or undefined when the titles break into two lines: before
 * they are measured, or when that size would be too small beside the text
 * under them, as on a narrow screen, in a long language or at a large text
 * size. The widths are measured at the display size.
 */
function oneLineTitleSize(
  widths: readonly (number | undefined)[],
  room: number,
  lead: number,
): number | undefined {
  if (!measured(widths)) return undefined;
  const widest = Math.max(...widths);
  // A hundredth less, so that rounding never breaks the widest title.
  const size = Math.min(fontSizes.display, (fontSizes.display * room * 0.99) / widest);
  return size >= lead * titleOverLead ? size : undefined;
}

/** Where the pager is, in pages in the order of reading: 1.5 is halfway from page 2 to page 3. */
function readingProgress(x: number, width: number, rtl: boolean): number {
  'worklet';
  const slot = width > 0 ? x / width : 0;
  return rtl ? last - slot : slot;
}

/** How much a dot is the dot of the page on the screen, from 0 to 1. */
function lit(progress: number, index: number): number {
  'worklet';
  return Math.max(0, 1 - Math.abs(progress - index));
}

/** The length of a dot as drawn: the dot of the page on the screen is long. */
function dotLength(progress: number, index: number): number {
  'worklet';
  return dotSize + (dotLong - dotSize) * lit(progress, index);
}

/** Keeps a measured length unless it changes by more than half a dp, so that measuring cannot loop. */
function changed(old: number | undefined, length: number): number {
  return old !== undefined && Math.abs(old - length) <= 0.5 ? old : length;
}

function measured(lengths: readonly (number | undefined)[]): lengths is readonly number[] {
  return lengths.every((length) => length !== undefined);
}

/**
 * The welcome tour (SWR-APP-151): four pages that show what the app does,
 * which the learner pages through with Next or by swiping, and leaves with
 * Skip on any page or Get started on the last. The wave and the footer stay
 * in place, and only the pages move, each as one piece with its picture and
 * its texts: the page on the screen fades out and shrinks a little as it
 * leaves, and the next one fades in and grows as it comes. Skip, the dots and Next stand in one row at the bottom,
 * and on the way to the last page Skip and Next fade out where they stand,
 * while Get started fades in above the dots. The pages, the long dot and the
 * fades follow the finger. The pages run from right to left in Arabic. When
 * the system reduces motion, the pages do not shrink, and Next changes the
 * page at once.
 *
 * Every page has the same layout, computed from the screen: the wave at the
 * top, the picture in the middle, and the title and the text above the row,
 * at the same height on the first three pages, and on the last above Get
 * started. The picture takes the height that the rest leaves, within its
 * least and largest size, and stands in the middle of it. On a large phone,
 * the texts, the row and every space grow with the screen (D-136), so that
 * the tour looks as drawn, only larger.
 *
 * Skip and Get started lead to the sign-in, which continues the tour in place
 * (D-135): as the sign-in comes in over the tour, the page on the screen
 * leaves as it does for the next page, and the row and the dots fade out in
 * the first half. The wave stays, and so does Get started, whose place the
 * sign-in's button takes. While the sign-in stands over the tour, the tour
 * takes no touches and screen readers skip it.
 */
export function WelcomeTour({
  onStart,
  done,
  handOver,
  away = false,
}: {
  /** Leads to the sign-in, from the last page with Get started or from another with Skip. */
  onStart: (fromLastPage: boolean) => void;
  /** The label of the last page's button, when the tour leads somewhere else than to the sign-in. */
  done?: string;
  /** How far the sign-in has come in over the tour, from 0 to 1. */
  handOver?: SharedValue<number>;
  /** Whether the sign-in stands over the tour, or is on its way in or out. */
  away?: boolean;
}) {
  const { t } = useTranslation();
  const { direction } = useLanguage();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const fit = useFit();
  const reduceMotion = useReducedMotion();
  const pager = useAnimatedRef<Animated.ScrollView>();
  const [page, setPage] = useState(0);
  // Measured: the height of Get started, the pager's height, the height of
  // the title and the text of each page, the width of each title on one line,
  // the size of each page's label, and the widths of Skip and Next.
  const [zone, setZone] = useState(() => minTouchSize * fit);
  const [pagerHeight, setPagerHeight] = useState<number>();
  const [textHeights, setTextHeights] = useState<readonly (number | undefined)[]>(() =>
    pages.map(() => undefined),
  );
  const [titleWidths, setTitleWidths] = useState<readonly (number | undefined)[]>(() =>
    pages.map(() => undefined),
  );
  const [labelWidths, setLabelWidths] = useState<readonly (number | undefined)[]>(() =>
    pages.map((tourPage) => (tourPage.label === undefined ? 0 : undefined)),
  );
  const [labelHeights, setLabelHeights] = useState<readonly (number | undefined)[]>(() =>
    pages.map((tourPage) => (tourPage.label === undefined ? 0 : undefined)),
  );
  const [skipWidth, setSkipWidth] = useState(0);
  const [nextWidth, setNextWidth] = useState(0);

  // The pager lays its pages out from left to right in every language, in the
  // order of reading: in Arabic, the first page is the one on the right.
  const rtl = direction === 'rtl';
  const slotOf = (index: number) => (rtl ? last - index : index);
  const shown = pages.map((tourPage, index) => ({ ...tourPage, index }));
  if (rtl) shown.reverse();

  // The wave reaches down to waveY, and the pages start below it.
  const waveY = raisedWaveBottom(width, height);
  const top = Math.max(insets.top, waveY) + spacing.m * fit;
  // The pages reach down to the row of Skip, the dots and Next. The last
  // leaves room at its bottom for Get started, which stands over the pager.
  const bottomOf = (index: number) =>
    pageBottom * fit + (index === last ? zone + footerGap * fit : 0);
  // The title and the text of the first three pages take the room of the
  // tallest, so that they stand at the same height on each. The last page,
  // whose texts stand higher, above Get started, takes the room of its own.
  const textsOf = (index: number) => {
    if (!measured(textHeights)) return undefined;
    return index === last ? textHeights[last] : Math.max(...textHeights.slice(0, last));
  };
  // A label stands at the right, where the wave rises and leaves more room
  // under it than in the middle (PO, 2026-12-17), halfway between the wave and
  // the top of the page. The wave is the same in every language, and so is
  // the label's place. Only where that room is too small for the label, as at
  // a large text size, does the label push its page down. The labels take the
  // room of the largest, so that they stand at the same place on every page.
  const labelEnd = width - pageMargin * fit;
  let labelTop: number | undefined;
  let labelPush = 0;
  if (measured(labelWidths) && measured(labelHeights)) {
    const labelWidth = Math.max(...labelWidths);
    const labelHeight = Math.max(...labelHeights);
    const wave = Math.max(
      insets.top,
      raisedWaveEdge(width, height, labelEnd - labelWidth, labelEnd),
    );
    labelTop = Math.max(wave + labelGap * fit, (wave + top - labelHeight) / 2);
    labelPush = Math.max(0, labelTop + labelHeight + labelGap * fit - top);
  }
  const topOf = (index: number) => top + (pages[index]?.label === undefined ? 0 : labelPush);
  // The picture gets the rest of the pager's height, less a dp for rounding.
  const regionOf = (index: number) => {
    const texts = textsOf(index);
    return pagerHeight === undefined || texts === undefined || labelTop === undefined
      ? undefined
      : pagerHeight - topOf(index) - spacing.l * fit - texts - bottomOf(index) - 1;
  };

  // The dots stand between Skip and Next. When Skip or Next is too wide for
  // them, as at a large text size, they stand under the row instead.
  const room = (width - (2 * footerSide + dotsWidth) * fit) / 2;
  const dotsInRow = room >= Math.max(skipWidth, nextWidth) + spacing.s * fit;
  // Skip and Next, a target of at least 48 dp each, grown with the screen.
  const quietSize = {
    minHeight: minTouchSize * fit,
    minWidth: minTouchSize * fit,
    gap: spacing.xs * fit,
    paddingHorizontal: footerSide * fit,
  };

  // Where the pager is, which the dots, the footer and the pictures follow on
  // the UI thread. After Next, a spring moves the pager to the next page.
  const offset = useSharedValue(slotOf(0) * width);
  const travel = useSharedValue(0);
  const travelling = useSharedValue(false);
  const onScroll = useAnimatedScrollHandler({
    onScroll: (event) => {
      offset.set(event.contentOffset.x);
    },
    // A finger on the pages takes over from the spring.
    onBeginDrag: () => {
      if (travelling.get()) {
        cancelAnimation(travel);
        travelling.set(false);
      }
    },
  });
  useAnimatedReaction(
    () => travel.get(),
    (x) => {
      if (travelling.get()) scrollTo(pager, x, 0, false);
    },
  );

  function settle(index: number) {
    const tourPage = pages[index];
    if (index === page || tourPage === undefined) return;
    setPage(index);
    // Every title breaks into two lines on the screen, and is read as one.
    const title = t(`welcome.${tourPage.key}.title`).replace(/\s*\n\s*/g, ' ');
    AccessibilityInfo.announceForAccessibility(
      `${t('welcome.page', { page: index + 1, count: pages.length })}. ${title}`,
    );
  }
  function show(index: number) {
    const x = slotOf(index) * width;
    if (reduceMotion) {
      pager.current?.scrollTo({ x, animated: false });
    } else {
      // A second Next during the spring carries its speed on to the new page.
      if (!travelling.get()) travel.set(offset.get());
      travelling.set(true);
      travel.set(
        withSpring(x, pageSpring, (finished) => {
          if (finished === true) travelling.set(false);
        }),
      );
    }
    settle(index);
  }
  function onScrollEnd(event: NativeSyntheticEvent<NativeScrollEvent>) {
    const slot = Math.round(event.nativeEvent.contentOffset.x / width);
    settle(slotOf(Math.min(last, Math.max(0, slot))));
  }
  function measuredTexts(index: number, length: number) {
    setTextHeights((old) => {
      const kept = changed(old[index], length);
      return kept === old[index] ? old : old.map((value, at) => (at === index ? kept : value));
    });
  }
  function measuredLabel(index: number, across: number, length: number) {
    setLabelWidths((old) => {
      const kept = changed(old[index], across);
      return kept === old[index] ? old : old.map((value, at) => (at === index ? kept : value));
    });
    setLabelHeights((old) => {
      const kept = changed(old[index], length);
      return kept === old[index] ? old : old.map((value, at) => (at === index ? kept : value));
    });
  }
  function measuredTitle(index: number, length: number) {
    setTitleWidths((old) => {
      const kept = changed(old[index], length);
      return kept === old[index] ? old : old.map((value, at) => (at === index ? kept : value));
    });
  }

  // Every title on one line at the same size, when the widest fits beside the
  // text under it, or else every title on two lines (PO, 2026-12-17).
  const lead = leadStyle(height, direction);
  const titleRoom = width - 2 * (pageMargin + spacing.s) * fit;
  const titleSize = oneLineTitleSize(titleWidths, titleRoom, lead.fontSize);
  const titleStyle: TextStyle | undefined =
    titleSize === undefined
      ? undefined
      : {
          fontSize: titleSize,
          lineHeight:
            Math.ceil(titleSize * titleLeading) +
            lineHeightFor(fontSizes.display, direction) -
            lineHeightFor(fontSizes.display),
        };
  const titleOf = (key: Page['key']) => {
    const title = t(`welcome.${key}.title`);
    return titleSize === undefined ? title : oneLine(title);
  };

  // On the way to the last page, Skip and Next fade out where they stand, and
  // then Get started fades in above the dots. On the way to the sign-in, the
  // row and the dots fade out in the first half.
  const leave = useAnimatedStyle(() => ({
    opacity:
      interpolate(
        readingProgress(offset.get(), width, rtl),
        [last - 1, last - 0.5],
        [1, 0],
        Extrapolation.CLAMP,
      ) * firstHalf(handOver?.get() ?? 0),
  }));
  const dotsLeave = useAnimatedStyle(() => ({ opacity: firstHalf(handOver?.get() ?? 0) }));
  // The page on the screen leaves for the sign-in as it does for the next page.
  const pagerLeave = useAnimatedStyle(() => ({
    transform: [{ translateX: reduceMotion ? 0 : (rtl ? 1 : -1) * (handOver?.get() ?? 0) * width }],
  }));
  const arrive = useAnimatedStyle(() => {
    const share = interpolate(
      readingProgress(offset.get(), width, rtl),
      [last - 0.5, last],
      [0, 1],
      Extrapolation.CLAMP,
    );
    return {
      opacity: share,
      transform: [{ translateY: reduceMotion ? 0 : (1 - share) * spacing.s * fit }],
    };
  });

  return (
    <View
      style={[styles.tour, { direction }]}
      pointerEvents={away ? 'none' : 'auto'}
      accessibilityElementsHidden={away}
      importantForAccessibility={away ? 'no-hide-descendants' : 'auto'}
      testID="welcome-tour"
    >
      <RaisedWave width={width} height={height} />
      {/* The titles on one line at the display size, unseen, to measure how wide each is. */}
      <View
        style={styles.measure}
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        {pages.map((tourPage, index) => (
          <AppText
            key={tourPage.key}
            variant="display"
            numberOfLines={1}
            onTextLayout={(event) => {
              const line = event.nativeEvent.lines[0];
              if (line !== undefined) measuredTitle(index, line.width);
            }}
          >
            {oneLine(t(`welcome.${tourPage.key}.title`))}
          </AppText>
        ))}
      </View>
      <Animated.ScrollView
        ref={pager}
        horizontal
        pagingEnabled
        bounces={false}
        overScrollMode="never"
        showsHorizontalScrollIndicator={false}
        contentOffset={{ x: slotOf(0) * width, y: 0 }}
        scrollEventThrottle={16}
        onScroll={onScroll}
        onLayout={(event: LayoutChangeEvent) => {
          const length = event.nativeEvent.layout.height;
          setPagerHeight((old) => changed(old, length));
          pager.current?.scrollTo({ x: slotOf(page) * width, animated: false });
        }}
        onMomentumScrollEnd={onScrollEnd}
        style={[styles.pager, pagerLeave]}
        testID="welcome-pager"
      >
        {shown.map((tourPage) => (
          <TourPage
            key={tourPage.key}
            page={tourPage}
            slot={slotOf(tourPage.index)}
            offset={offset}
            handOver={handOver}
            motion={!reduceMotion}
            width={width}
            top={topOf(tourPage.index)}
            bottom={bottomOf(tourPage.index)}
            region={regionOf(tourPage.index)}
            label={
              tourPage.label === undefined ? undefined : (
                <TourLabel icon={tourPage.label.icon} text={t(tourPage.label.text)} />
              )
            }
            labelTop={labelTop}
            onLabel={(across, length) => {
              measuredLabel(tourPage.index, across, length);
            }}
            texts={textsOf(tourPage.index)}
            onTexts={(length) => {
              measuredTexts(tourPage.index, length);
            }}
            direction={direction}
            lead={lead}
            titleStyle={titleStyle}
            current={tourPage.index === page}
            title={titleOf(tourPage.key)}
            body={t(`welcome.${tourPage.key}.body`)}
            description={t(`welcome.${tourPage.key}.image`)}
            testID={`welcome-page-${String(tourPage.index + 1)}`}
          />
        ))}
      </Animated.ScrollView>
      {/*
        The footer stands over the bottom of the pager by the room of Get
        started, which the last page leaves free, so that the pager keeps its
        height on every page and the first three use that room. Get started
        hides a page that scrolls under it at a large text size.
      */}
      <View
        style={{
          marginTop: -(zone + footerGap * fit),
          paddingBottom: insets.bottom + spacing.s * fit,
          paddingHorizontal: footerSide * fit,
        }}
        pointerEvents="box-none"
        testID="action-bar"
      >
        <Animated.View
          style={[
            styles.start,
            {
              height: zone + footerGap * fit,
              paddingHorizontal: (pageMargin - footerSide) * fit,
              paddingBottom: footerGap * fit,
            },
            arrive,
          ]}
          pointerEvents={page === last ? 'box-none' : 'none'}
          accessibilityElementsHidden={page !== last}
          importantForAccessibility={page === last ? 'auto' : 'no-hide-descendants'}
        >
          {/* The sign-in's button stands in its place while the sign-in is over the tour. */}
          <View
            style={away && styles.hidden}
            onLayout={(event: LayoutChangeEvent) => {
              setZone(Math.max(minTouchSize * fit, event.nativeEvent.layout.height));
            }}
          >
            <Button
              label={done ?? t('welcome.start')}
              onPress={() => {
                onStart(true);
              }}
              testID="welcome-start"
            />
          </View>
        </Animated.View>
        <View style={styles.line}>
          {dotsInRow ? (
            <Dots page={page} offset={offset} width={width} rtl={rtl} fade={dotsLeave} inRow />
          ) : null}
          <Animated.View
            style={[styles.row, leave]}
            pointerEvents={page < last ? 'auto' : 'none'}
            accessibilityElementsHidden={page === last}
            importantForAccessibility={page === last ? 'no-hide-descendants' : 'auto'}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('welcome.skip')}
              onPress={() => {
                onStart(false);
              }}
              onLayout={(event: LayoutChangeEvent) => {
                setSkipWidth(event.nativeEvent.layout.width);
              }}
              style={[styles.quiet, quietSize]}
              testID="welcome-skip"
            >
              {({ pressed }) => (
                <>
                  <PressGround pressed={pressed} start={0} end={0} />
                  <AppText style={styles.skip}>{t('welcome.skip')}</AppText>
                </>
              )}
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('welcome.next')}
              onPress={() => {
                show(page + 1);
              }}
              onLayout={(event: LayoutChangeEvent) => {
                setNextWidth(event.nativeEvent.layout.width);
              }}
              style={[styles.quiet, quietSize]}
              testID="welcome-next"
            >
              {({ pressed }) => (
                <>
                  <PressGround pressed={pressed} start={0} end={0} />
                  <AppText variant="label" style={styles.next}>
                    {t('welcome.next')}
                  </AppText>
                  <Icon icon={ChevronRight} size={20} directional colour={colours.accent} />
                </>
              )}
            </Pressable>
          </Animated.View>
        </View>
        {dotsInRow ? null : (
          <Dots page={page} offset={offset} width={width} rtl={rtl} fade={dotsLeave} />
        )}
      </View>
    </View>
  );
}

/**
 * A page: its picture in the space between the wave and its title and text.
 * The picture fills that space as far as its page allows and stands in the
 * middle of it, so that no screen leaves a gap on one side. The page scrolls
 * only when its content is taller than the screen, as at a large text size.
 * Screen readers and fingers reach only the page on the screen.
 *
 * The page fades out and shrinks a little as the pager moves it away from
 * the middle, while the page beside it fades in and grows.
 */
function TourPage({
  page,
  slot,
  offset,
  handOver,
  motion,
  width,
  top,
  bottom,
  region,
  label,
  labelTop,
  onLabel,
  texts,
  onTexts,
  direction,
  lead,
  titleStyle,
  current,
  title,
  body,
  description,
  testID,
}: {
  page: Page;
  slot: number;
  offset: SharedValue<number>;
  handOver: SharedValue<number> | undefined;
  motion: boolean;
  width: number;
  top: number;
  bottom: number;
  region: number | undefined;
  /** The label at the top right of the page, if it has one, and how far down it stands. */
  label: ReactNode;
  labelTop: number | undefined;
  onLabel: (width: number, height: number) => void;
  texts: number | undefined;
  onTexts: (height: number) => void;
  direction: Direction;
  /** The size of the text under the title. */
  lead: TextStyle;
  /** The size of the title when every title stands on one line. */
  titleStyle: TextStyle | undefined;
  current: boolean;
  title: string;
  body: string;
  description: string;
  testID: string;
}) {
  // The picture's height at scale 1, measured from the width and the height
  // of one layout, so that it never mixes two scales. It only grows: a text
  // that would wrap at one scale and not at the next cannot make the
  // picture change its size back and forth.
  const fit = useFit();
  const [natural, setNatural] = useState<number>();
  const [viewport, setViewport] = useState(0);
  const [content, setContent] = useState(0);
  // The picture's sizes are shares of the screen's width, so it grows with
  // the screen of itself.
  const largest = Math.min((width * page.widest) / page.drawnWidth, largestScale);
  const least = Math.min(page.least, largest);
  // Until then, the page measures the picture at its size in the drawings,
  // near the size that it will get, where its texts wrap as they will.
  const ready = natural !== undefined && region !== undefined;
  const scale = ready ? Math.min(largest, Math.max(least, region / natural)) : Math.min(1, largest);
  const overflow = content > viewport + 1;

  const away = useAnimatedStyle(() => {
    // How far the pager, and the sign-in as it comes in, have moved the page
    // from the middle, in pages.
    const moved = width > 0 ? Math.abs(offset.get() / width - slot) : 0;
    const far = Math.min(1, moved + (handOver?.get() ?? 0));
    return {
      opacity: pageOpacity(far),
      transform: motion ? [{ scale: pageScale(far) }] : [],
    };
  });
  const labelAway = useAnimatedStyle(() => {
    const moved = width > 0 ? Math.abs(offset.get() / width - slot) : 0;
    const far = Math.min(1, moved + (handOver?.get() ?? 0));
    return { opacity: Math.max(0, 1 - far / labelFade) };
  });

  return (
    <Animated.ScrollView
      style={[{ width }, { direction }, away]}
      contentContainerStyle={[
        styles.page,
        { paddingTop: top, paddingBottom: bottom, paddingHorizontal: pageMargin * fit },
      ]}
      pointerEvents={current ? 'auto' : 'none'}
      scrollEnabled={overflow}
      showsVerticalScrollIndicator={overflow}
      alwaysBounceVertical={false}
      overScrollMode="never"
      onLayout={(event: LayoutChangeEvent) => {
        setViewport(event.nativeEvent.layout.height);
      }}
      onContentSizeChange={(_, height) => {
        setContent(height);
      }}
      accessibilityElementsHidden={!current}
      importantForAccessibility={current ? 'auto' : 'no-hide-descendants'}
      testID={testID}
    >
      {label === undefined ? null : (
        <Animated.View
          style={[
            styles.labelRow,
            { top: labelTop ?? 0, paddingHorizontal: pageMargin * fit },
            labelTop === undefined ? styles.hidden : labelAway,
          ]}
          pointerEvents="box-none"
          testID={`${testID}-label-row`}
        >
          <View
            style={{ direction }}
            onLayout={(event: LayoutChangeEvent) => {
              const layout = event.nativeEvent.layout;
              onLabel(layout.width, layout.height);
            }}
            testID={`${testID}-label`}
          >
            {label}
          </View>
        </Animated.View>
      )}
      <View style={styles.region} testID={`${testID}-region`}>
        {/* Hidden until the page knows the picture's size, so that it never shows at a passing size. */}
        <View
          accessible
          accessibilityRole="image"
          accessibilityLabel={description}
          style={[{ width: page.drawnWidth * scale }, !ready && styles.hidden]}
          testID={`${testID}-art`}
          onLayout={(event: LayoutChangeEvent) => {
            const layout = event.nativeEvent.layout;
            if (layout.width <= 0) return;
            const atOne = (layout.height * page.drawnWidth) / layout.width;
            setNatural((old) => (old === undefined || atOne > old + 0.5 ? atOne : old));
          }}
        >
          <Unfitted>{page.art(scale)}</Unfitted>
        </View>
      </View>
      <View style={[{ marginTop: spacing.l * fit }, texts !== undefined && { minHeight: texts }]}>
        <View
          style={{ gap: (spacing.s + spacing.xs) * fit }}
          testID={`${testID}-texts`}
          onLayout={(event: LayoutChangeEvent) => {
            onTexts(event.nativeEvent.layout.height);
          }}
        >
          <AppText
            variant="display"
            accessibilityRole="header"
            style={[styles.title, { paddingHorizontal: spacing.s * fit }, titleStyle]}
            {...evenLines}
          >
            {title}
          </AppText>
          <AppText
            style={[styles.body, lead, { textAlign: direction === 'rtl' ? 'right' : 'left' }]}
            {...evenLines}
          >
            {body}
          </AppText>
        </View>
      </View>
    </Animated.ScrollView>
  );
}

/**
 * The dots that show which page is on the screen, read as "Page 2 of 4": in
 * the middle of the row of Skip and Next, or under it. They stay in place on
 * every page, and the long dot slides along with the finger.
 */
function Dots({
  page,
  offset,
  width,
  rtl,
  fade,
  inRow = false,
}: {
  page: number;
  offset: SharedValue<number>;
  width: number;
  rtl: boolean;
  /** How the dots fade out on the way to the sign-in. */
  fade: ComponentProps<typeof Animated.View>['style'];
  inRow?: boolean;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  return (
    <Animated.View
      style={[
        inRow ? styles.dotsInRow : [styles.dotsUnderRow, { paddingTop: spacing.s * fit }],
        fade,
      ]}
      pointerEvents="none"
      testID="welcome-dots-place"
    >
      <View
        accessible
        accessibilityRole="text"
        accessibilityLabel={t('welcome.page', { page: page + 1, count: pages.length })}
        style={{ width: dotsWidth * fit, height: dotSize * fit }}
        testID="welcome-dots"
      >
        {pages.map(({ key }, index) => (
          <Dot key={key} index={index} offset={offset} width={width} rtl={rtl} />
        ))}
      </View>
    </Animated.View>
  );
}

function Dot({
  index,
  offset,
  width,
  rtl,
}: {
  index: number;
  offset: SharedValue<number>;
  width: number;
  rtl: boolean;
}) {
  const fit = useFit();
  const style = useAnimatedStyle(() => {
    const progress = readingProgress(offset.get(), width, rtl);
    let start = 0;
    for (let before = 0; before < index; before++) {
      start += (dotLength(progress, before) + dotGap) * fit;
    }
    const length = dotLength(progress, index) * fit;
    return {
      width: length,
      transform: [{ translateX: rtl ? dotsWidth * fit - start - length : start }],
      backgroundColor: interpolateColor(
        lit(progress, index),
        [0, 1],
        [colours.border, colours.accent],
      ),
    };
  });
  return (
    <Animated.View
      style={[styles.dot, { height: dotSize * fit, borderRadius: (dotSize * fit) / 2 }, style]}
    />
  );
}

const styles = StyleSheet.create({
  tour: {
    flex: 1,
    backgroundColor: colours.background,
  },
  wave: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
  pager: {
    flex: 1,
    direction: 'ltr',
  },
  page: {
    flexGrow: 1,
  },
  measure: {
    position: 'absolute',
    top: 0,
    start: 0,
    width: 4000,
    opacity: 0,
  },
  // A row as wide as the page, laid out from left to right in every language,
  // holds the label at its right, under the wave's high side, as the wave is
  // the same in every language. Its sides are the same, so that Android, which
  // swaps left and right where it lays the app out from right to left, cannot
  // move it.
  labelRow: {
    position: 'absolute',
    left: 0,
    right: 0,
    direction: 'ltr',
    alignItems: 'flex-end',
  },
  region: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hidden: {
    opacity: 0,
  },
  // The title stands in the middle, 28 dp from the sides of the screen. The text
  // under it starts at the page's margin, where Skip's label starts below it and
  // the sign-in's texts start after it.
  title: {
    textAlign: 'center',
  },
  body: {
    color: colours.mutedText,
  },
  line: {
    justifyContent: 'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  start: {
    justifyContent: 'center',
    backgroundColor: colours.background,
  },
  quiet: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  skip: {
    color: colours.mutedText,
  },
  next: {
    color: colours.accent,
  },
  dotsInRow: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotsUnderRow: {
    alignItems: 'center',
  },
  dot: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
});
