import ChevronRight from 'lucide-react-native/icons/chevron-right';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import {
  AccessibilityInfo,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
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
import { BrandWave } from '../design/BrandWave';
import { Button } from '../design/Button';
import { Icon } from '../design/Icon';
import { brandColours, colours, minTouchSize, pageMargin, radius, spacing } from '../design/tokens';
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
} from './TourArt';

/**
 * A page of the tour: the key of its texts, its picture at a scale, the
 * picture's width in the drawings, the widest that the picture may be as a
 * share of the screen's width, and the least scale of the picture. Below the
 * least scale, the page scrolls instead, as at a large text size.
 */
interface Page {
  key: 'crossroads' | 'answers' | 'coach' | 'packages';
  art: (scale: number) => ReactNode;
  drawnWidth: number;
  widest: number;
  least: number;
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
  },
  {
    key: 'coach',
    art: (scale) => <CoachExample scale={scale} />,
    drawnWidth: exampleWidth,
    widest: exampleShare,
    least: 0.5,
  },
  {
    key: 'packages',
    art: (scale) => <PackageGrid scale={scale} />,
    drawnWidth: exampleWidth,
    widest: exampleShare,
    least: 0.5,
  },
];

const last = pages.length - 1;

/** The largest scale of a picture, so that a tablet does not blow it up. */
const largestScale = 1.4;

/** The spring of the pages after Next: settles without overshoot (expo-animation skill). */
const pageSpring = { duration: 400, dampingRatio: 1 } as const;

/**
 * How a page leaves and arrives: it moves with the pager, beside the next
 * page and never over it, and fades out and shrinks a little as it leaves
 * the middle, while the next one fades in and grows. Halfway, both show a
 * third, so that the screen is never empty.
 */
const fadeBy = 0.85;
const leaving = 0.94;

/** The lowest point of the brand wave, as a share of its width: BrandWave draws it 390 wide and 330 high. */
const waveLowest = 298 / 390;
/**
 * How far down the screen the tour's wave reaches, as a share of the width:
 * the launch screen's wave, raised by 138 dp on a screen 360 dp wide, keeps
 * its shape and takes less of the screen (D-131, D-133).
 */
const waveReach = waveLowest - 138 / 360;
/** The most of the screen's height that the wave takes, so that a short screen keeps room for the pages. */
const waveMost = 0.18;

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

/** The line breaks of the titles and texts: lines of even length, without a word alone on the last. */
const evenLines = { textBreakStrategy: 'balanced', lineBreakStrategyIOS: 'push-out' } as const;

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
 * least and largest size, and stands in the middle of it.
 */
export function WelcomeTour({ onDone }: { onDone: () => void }) {
  const { t } = useTranslation();
  const { direction } = useLanguage();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  const pager = useAnimatedRef<Animated.ScrollView>();
  const [page, setPage] = useState(0);
  // Measured: the height of Get started, the pager's height, the height of the title and the text of each page, and
  // the widths of Skip and Next.
  const [zone, setZone] = useState<number>(minTouchSize);
  const [pagerHeight, setPagerHeight] = useState<number>();
  const [textHeights, setTextHeights] = useState<readonly (number | undefined)[]>(() =>
    pages.map(() => undefined),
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
  const waveY = Math.min(width * waveReach, height * waveMost);
  const top = Math.max(insets.top, waveY) + spacing.m;
  // The pages reach down to the row of Skip, the dots and Next. The last
  // leaves room at its bottom for Get started, which stands over the pager.
  const bottomOf = (index: number) => pageBottom + (index === last ? zone + footerGap : 0);
  // The title and the text of the first three pages take the room of the
  // tallest, so that they stand at the same height on each. The last page,
  // whose texts stand higher, above Get started, takes the room of its own.
  const textsOf = (index: number) => {
    if (!measured(textHeights)) return undefined;
    return index === last ? textHeights[last] : Math.max(...textHeights.slice(0, last));
  };
  // The picture gets the rest of the pager's height, less a dp for rounding.
  const regionOf = (index: number) => {
    const texts = textsOf(index);
    return pagerHeight === undefined || texts === undefined
      ? undefined
      : pagerHeight - top - spacing.l - texts - bottomOf(index) - 1;
  };

  // The dots stand between Skip and Next. When Skip or Next is too wide for
  // them, as at a large text size, they stand under the row instead.
  const room = (width - 2 * footerSide - dotsWidth) / 2;
  const dotsInRow = room >= Math.max(skipWidth, nextWidth) + spacing.s;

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
    AccessibilityInfo.announceForAccessibility(
      `${t('welcome.page', { page: index + 1, count: pages.length })}. ${t(`welcome.${tourPage.key}.title`)}`,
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

  // On the way to the last page, Skip and Next fade out where they stand, and
  // then Get started fades in above the dots.
  const leave = useAnimatedStyle(() => ({
    opacity: interpolate(
      readingProgress(offset.get(), width, rtl),
      [last - 1, last - 0.5],
      [1, 0],
      Extrapolation.CLAMP,
    ),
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
      transform: [{ translateY: reduceMotion ? 0 : (1 - share) * spacing.s }],
    };
  });

  return (
    <View style={[styles.tour, { direction }]} testID="welcome-tour">
      <View
        style={styles.wave}
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <View style={{ marginTop: waveY - width * waveLowest }}>
          <BrandWave
            width={width}
            height={(width * 330) / 390}
            colour={brandColours.wave}
            line={brandColours.contour}
          />
        </View>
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
        style={styles.pager}
        testID="welcome-pager"
      >
        {shown.map((tourPage) => (
          <TourPage
            key={tourPage.key}
            page={tourPage}
            slot={slotOf(tourPage.index)}
            offset={offset}
            motion={!reduceMotion}
            width={width}
            top={top}
            bottom={bottomOf(tourPage.index)}
            region={regionOf(tourPage.index)}
            texts={textsOf(tourPage.index)}
            onTexts={(length) => {
              measuredTexts(tourPage.index, length);
            }}
            direction={direction}
            current={tourPage.index === page}
            title={t(`welcome.${tourPage.key}.title`)}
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
        style={[
          styles.footer,
          { marginTop: -(zone + footerGap), paddingBottom: insets.bottom + spacing.s },
        ]}
        pointerEvents="box-none"
        testID="action-bar"
      >
        <Animated.View
          style={[styles.start, { height: zone + footerGap }, arrive]}
          pointerEvents={page === last ? 'box-none' : 'none'}
          accessibilityElementsHidden={page !== last}
          importantForAccessibility={page === last ? 'auto' : 'no-hide-descendants'}
        >
          <View
            onLayout={(event: LayoutChangeEvent) => {
              setZone(Math.max(minTouchSize, event.nativeEvent.layout.height));
            }}
          >
            <Button label={t('welcome.start')} onPress={onDone} testID="welcome-start" />
          </View>
        </Animated.View>
        <View style={styles.line}>
          {dotsInRow ? <Dots page={page} offset={offset} width={width} rtl={rtl} inRow /> : null}
          <Animated.View
            style={[styles.row, leave]}
            pointerEvents={page < last ? 'auto' : 'none'}
            accessibilityElementsHidden={page === last}
            importantForAccessibility={page === last ? 'no-hide-descendants' : 'auto'}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('welcome.skip')}
              onPress={onDone}
              onLayout={(event: LayoutChangeEvent) => {
                setSkipWidth(event.nativeEvent.layout.width);
              }}
              style={({ pressed }) => [styles.quiet, pressed && styles.pressed]}
              testID="welcome-skip"
            >
              <AppText style={styles.skip}>{t('welcome.skip')}</AppText>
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
              style={({ pressed }) => [styles.quiet, pressed && styles.pressed]}
              testID="welcome-next"
            >
              <AppText variant="label" style={styles.next}>
                {t('welcome.next')}
              </AppText>
              <Icon icon={ChevronRight} size={20} directional colour={colours.accent} />
            </Pressable>
          </Animated.View>
        </View>
        {dotsInRow ? null : <Dots page={page} offset={offset} width={width} rtl={rtl} />}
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
  motion,
  width,
  top,
  bottom,
  region,
  texts,
  onTexts,
  direction,
  current,
  title,
  body,
  description,
  testID,
}: {
  page: Page;
  slot: number;
  offset: SharedValue<number>;
  motion: boolean;
  width: number;
  top: number;
  bottom: number;
  region: number | undefined;
  texts: number | undefined;
  onTexts: (height: number) => void;
  direction: Direction;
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
  const [natural, setNatural] = useState<number>();
  const [viewport, setViewport] = useState(0);
  const [content, setContent] = useState(0);
  const largest = Math.min((width * page.widest) / page.drawnWidth, largestScale);
  const least = Math.min(page.least, largest);
  // Until then, the page measures the picture at its size in the drawings,
  // near the size that it will get, where its texts wrap as they will.
  const ready = natural !== undefined && region !== undefined;
  const scale = ready ? Math.min(largest, Math.max(least, region / natural)) : Math.min(1, largest);
  const overflow = content > viewport + 1;

  const away = useAnimatedStyle(() => {
    // How far the pager has moved the page from the middle, in pages.
    const far = width > 0 ? Math.min(1, Math.abs(offset.get() / width - slot)) : 0;
    const share = Math.min(1, far / fadeBy);
    return {
      opacity: 1 - share * share * (3 - 2 * share),
      transform: motion ? [{ scale: 1 - (1 - leaving) * far }] : [],
    };
  });

  return (
    <Animated.ScrollView
      style={[{ width }, { direction }, away]}
      contentContainerStyle={[styles.page, { paddingTop: top, paddingBottom: bottom }]}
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
          {page.art(scale)}
        </View>
      </View>
      <View style={[styles.texts, texts !== undefined && { minHeight: texts }]}>
        <View
          style={styles.textsContent}
          testID={`${testID}-texts`}
          onLayout={(event: LayoutChangeEvent) => {
            onTexts(event.nativeEvent.layout.height);
          }}
        >
          <AppText variant="display" accessibilityRole="header" style={styles.title} {...evenLines}>
            {title}
          </AppText>
          <AppText style={styles.body} {...evenLines}>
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
  inRow = false,
}: {
  page: number;
  offset: SharedValue<number>;
  width: number;
  rtl: boolean;
  inRow?: boolean;
}) {
  const { t } = useTranslation();
  return (
    <View
      style={inRow ? styles.dotsInRow : styles.dotsUnderRow}
      pointerEvents="none"
      testID="welcome-dots-place"
    >
      <View
        accessible
        accessibilityRole="text"
        accessibilityLabel={t('welcome.page', { page: page + 1, count: pages.length })}
        style={styles.dots}
        testID="welcome-dots"
      >
        {pages.map(({ key }, index) => (
          <Dot key={key} index={index} offset={offset} width={width} rtl={rtl} />
        ))}
      </View>
    </View>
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
  const style = useAnimatedStyle(() => {
    const progress = readingProgress(offset.get(), width, rtl);
    let start = 0;
    for (let before = 0; before < index; before++) start += dotLength(progress, before) + dotGap;
    const length = dotLength(progress, index);
    return {
      width: length,
      transform: [{ translateX: rtl ? dotsWidth - start - length : start }],
      backgroundColor: interpolateColor(
        lit(progress, index),
        [0, 1],
        [colours.border, colours.accent],
      ),
    };
  });
  return <Animated.View style={[styles.dot, style]} />;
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
    paddingHorizontal: pageMargin,
  },
  region: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hidden: {
    opacity: 0,
  },
  texts: {
    marginTop: spacing.l,
  },
  textsContent: {
    gap: spacing.s,
  },
  // The drawings set the title 28 dp and the text 40 dp from the sides of the screen.
  title: {
    textAlign: 'center',
    paddingHorizontal: spacing.s,
  },
  body: {
    textAlign: 'center',
    paddingHorizontal: spacing.l - spacing.xs,
    color: colours.mutedText,
  },
  footer: {
    paddingHorizontal: footerSide,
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
    paddingHorizontal: pageMargin - footerSide,
    paddingBottom: footerGap,
    backgroundColor: colours.background,
  },
  quiet: {
    minHeight: minTouchSize,
    minWidth: minTouchSize,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: footerSide,
    borderRadius: radius,
  },
  pressed: {
    backgroundColor: colours.pressed,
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
    paddingTop: spacing.s,
  },
  dots: {
    width: dotsWidth,
    height: dotSize,
  },
  dot: {
    position: 'absolute',
    top: 0,
    left: 0,
    height: dotSize,
    borderRadius: dotSize / 2,
  },
});
