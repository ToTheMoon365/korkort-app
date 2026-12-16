import ChevronRight from 'lucide-react-native/icons/chevron-right';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import {
  AccessibilityInfo,
  Pressable,
  ScrollView,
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
 * picture's width in the drawings, the largest share of the screen's width
 * that the picture may take, and the least share of its drawn size, scaled to
 * the screen's width, that it keeps on a short screen. Below that, the page
 * scrolls instead, so that the texts in the examples stay readable.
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
    least: 0.75,
  },
  {
    key: 'coach',
    art: (scale) => <CoachExample scale={scale} />,
    drawnWidth: exampleWidth,
    widest: exampleShare,
    least: 0.75,
  },
  {
    key: 'packages',
    art: (scale) => <PackageGrid scale={scale} />,
    drawnWidth: exampleWidth,
    widest: exampleShare,
    least: 0.75,
  },
];

const last = pages.length - 1;

/** The largest scale of a picture, so that a tablet does not blow it up. */
const largestScale = 1.4;

/** How much slower than its page a picture moves while the pages slide. */
const parallax = 0.3;

/** The spring of the pages after Next: settles without overshoot (expo-animation skill). */
const pageSpring = { duration: 400, dampingRatio: 1 } as const;

/**
 * How far the tour raises the brand wave of the launch screen, as a share of
 * the width: 138 dp on a screen 360 dp wide. The wave keeps its shape and
 * takes less of the screen (D-131, D-133).
 */
const waveRise = 138 / 360;
/** The lowest point of the raised wave, as a share of the width. */
const waveBottom = 298 / 390 - waveRise;

/** The dots under the pages: a dot, the longer dot of the page on the screen, and the gap between them. */
const dotSize = spacing.s;
const dotLong = spacing.l;
const dotGap = spacing.s;
const dotsWidth = dotLong + last * (dotSize + dotGap);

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

/**
 * The welcome tour (SWR-APP-151): four pages that show what the app does,
 * which the learner pages through with Next or by swiping, and leaves with
 * Skip on any page or Get started on the last. The wave and the footer stay
 * in place, and only the pages move. While they move, the dots, the footer
 * and the pictures follow the finger. The pages run from right to left in
 * Arabic. When the system reduces motion, Next changes the page at once and
 * the pictures do not move on their own.
 */
export function WelcomeTour({ onDone }: { onDone: () => void }) {
  const { t } = useTranslation();
  const { direction } = useLanguage();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  const pager = useAnimatedRef<Animated.ScrollView>();
  const [page, setPage] = useState(0);
  const [startHeight, setStartHeight] = useState<number>(minTouchSize);

  // The pager lays its pages out from left to right in every language, in the
  // order of reading: in Arabic, the first page is the one on the right.
  const rtl = direction === 'rtl';
  const slotOf = (index: number) => (rtl ? last - index : index);
  const shown = pages.map((tourPage, index) => ({ ...tourPage, index }));
  if (rtl) shown.reverse();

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

  // Skip and Next give way to Get started on the way to the last page.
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
      [last - 0.6, last],
      [0, 1],
      Extrapolation.CLAMP,
    );
    return {
      opacity: share,
      transform: [{ translateY: reduceMotion ? 0 : (1 - share) * spacing.s }],
    };
  });

  const top = Math.max(insets.top + spacing.m, width * waveBottom + spacing.l);
  return (
    <View style={[styles.tour, { direction }]} testID="welcome-tour">
      <View
        style={styles.wave}
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <View style={{ marginTop: -width * waveRise }}>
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
        onLayout={() => {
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
            width={width}
            top={top}
            direction={direction}
            offset={offset}
            motion={!reduceMotion}
            current={tourPage.index === page}
            title={t(`welcome.${tourPage.key}.title`)}
            body={t(`welcome.${tourPage.key}.body`)}
            description={t(`welcome.${tourPage.key}.image`)}
            testID={`welcome-page-${String(tourPage.index + 1)}`}
          />
        ))}
      </Animated.ScrollView>
      <View
        style={[styles.footer, { paddingBottom: insets.bottom + spacing.m }]}
        testID="action-bar"
      >
        <Dots page={page} offset={offset} width={width} rtl={rtl} />
        <View style={[styles.zone, { minHeight: startHeight }]}>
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
              style={({ pressed }) => [styles.quiet, pressed && styles.pressed]}
              testID="welcome-next"
            >
              <AppText variant="label" style={styles.next}>
                {t('welcome.next')}
              </AppText>
              <Icon icon={ChevronRight} size={20} directional colour={colours.accent} />
            </Pressable>
          </Animated.View>
          <Animated.View
            style={[styles.start, arrive]}
            pointerEvents={page === last ? 'box-none' : 'none'}
            accessibilityElementsHidden={page !== last}
            importantForAccessibility={page === last ? 'auto' : 'no-hide-descendants'}
          >
            <View
              onLayout={(event: LayoutChangeEvent) => {
                setStartHeight(Math.max(minTouchSize, event.nativeEvent.layout.height));
              }}
            >
              <Button label={t('welcome.start')} onPress={onDone} testID="welcome-start" />
            </View>
          </Animated.View>
        </View>
      </View>
    </View>
  );
}

/** Keeps a measured length unless it changes by more than half a dp, so that measuring cannot loop. */
function changed(old: number | undefined, length: number): number {
  return old !== undefined && Math.abs(old - length) <= 0.5 ? old : length;
}

/**
 * A page: its picture in the space above its title and text, which stand at
 * the bottom. The picture takes as much of that space as its page allows, and
 * stands in the middle of it, so that no screen leaves a gap below it. The
 * page scrolls only when its content is taller than the screen, as at a
 * large text size. Screen readers reach only the page on the screen.
 */
function TourPage({
  page,
  slot,
  width,
  top,
  direction,
  offset,
  motion,
  current,
  title,
  body,
  description,
  testID,
}: {
  page: Page;
  slot: number;
  width: number;
  top: number;
  direction: Direction;
  offset: SharedValue<number>;
  motion: boolean;
  current: boolean;
  title: string;
  body: string;
  description: string;
  testID: string;
}) {
  // The space for the picture, and the picture's height at scale 1, both
  // measured. The height at scale 1 comes from the width and the height of
  // one layout, so that it never mixes two scales.
  const [region, setRegion] = useState<number>();
  const [natural, setNatural] = useState<number>();
  const [viewport, setViewport] = useState(0);
  const [content, setContent] = useState(0);
  const largest = Math.min((width * page.widest) / page.drawnWidth, largestScale);
  const least = Math.min((width / drawnScreenWidth) * page.least, largest);
  const scale =
    region === undefined || natural === undefined || natural <= 0
      ? largest
      : Math.min(largest, Math.max(least, region / natural));
  const overflow = content > viewport + 1;

  const artMotion = useAnimatedStyle(() => {
    if (!motion) return { opacity: 1, transform: [{ translateX: 0 }] };
    const distance = offset.get() / width - slot;
    return {
      opacity: interpolate(Math.abs(distance), [0, 1], [1, 0.4], Extrapolation.CLAMP),
      transform: [{ translateX: distance * width * parallax }],
    };
  });

  return (
    <ScrollView
      style={[{ width }, { direction }]}
      contentContainerStyle={[styles.page, { paddingTop: top }]}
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
      <View
        style={[styles.region, natural !== undefined && { minHeight: natural * least }]}
        testID={`${testID}-region`}
        onLayout={(event: LayoutChangeEvent) => {
          const { height } = event.nativeEvent.layout;
          setRegion((old) => changed(old, height));
        }}
      >
        <Animated.View
          accessible
          accessibilityRole="image"
          accessibilityLabel={description}
          style={[{ width: page.drawnWidth * scale }, artMotion]}
          testID={`${testID}-art`}
          onLayout={(event: LayoutChangeEvent) => {
            const layout = event.nativeEvent.layout;
            if (layout.width <= 0) return;
            const height = (layout.height * page.drawnWidth) / layout.width;
            setNatural((old) => changed(old, height));
          }}
        >
          {page.art(scale)}
        </Animated.View>
      </View>
      <View style={styles.texts}>
        <AppText variant="display" accessibilityRole="header" style={styles.centred}>
          {title}
        </AppText>
        <AppText style={[styles.centred, styles.body]}>{body}</AppText>
      </View>
    </ScrollView>
  );
}

/**
 * The dots that show which page is on the screen, read as "Page 2 of 4".
 * The long dot slides along with the finger.
 */
function Dots({
  page,
  offset,
  width,
  rtl,
}: {
  page: number;
  offset: SharedValue<number>;
  width: number;
  rtl: boolean;
}) {
  const { t } = useTranslation();
  return (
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
    gap: spacing.l,
    paddingHorizontal: pageMargin,
    paddingBottom: spacing.l,
  },
  region: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  texts: {
    gap: spacing.s,
  },
  centred: {
    textAlign: 'center',
  },
  body: {
    color: colours.mutedText,
  },
  footer: {
    gap: spacing.l,
    paddingHorizontal: 12,
  },
  zone: {
    justifyContent: 'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  start: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    justifyContent: 'center',
    paddingHorizontal: pageMargin - 12,
  },
  quiet: {
    minHeight: minTouchSize,
    minWidth: minTouchSize,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: 12,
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
  dots: {
    alignSelf: 'center',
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
