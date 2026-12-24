// A page of Hela vägen (S28, S49, C60): the head whose edge is the learner's
// road, with the title and two short lines, the cards under it, and the
// page's button at the foot. The head and the cards go up together as the
// page scrolls. The words fade out as they come to the back button, and a
// slim bar in the head's light takes over from there, as on Framsteg.
//
// When the page says something new, it goes back to its top, where the new
// words come in: those of a purchase that waits at once, and those of the
// opened road as the barrier opens (wayMotion.ts).
import { useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, useWindowDimensions, View, type LayoutChangeEvent } from 'react-native';
import Animated, {
  FadeIn,
  interpolateColor,
  LayoutAnimationConfig,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';

import { BookBar, PartTag } from '../book/BookBar';
import { AppText } from '../design/AppText';
import { skipped } from '../design/Aside';
import { useFit } from '../design/fit';
import { colours, pageMargin, partSizes, spacing } from '../design/tokens';
import { barOf, edgeOf, fieldTo } from '../home/headField';
import { pointOn } from '../home/road';
import { useLanguage } from '../i18n/LanguageProvider';

import { InLight, WayHead, type WayDrawing } from './WayHead';
import { day, night, type WayLook } from './wayLook';
import { openingSteps, stepOf, type Followed, type OpeningStage } from './wayMotion';
import { placeAt, wayCurve, wayMeasures } from './wayRoad';

/** The words of the head: a title of one line, and one or two short lines under it. */
export interface WayWords {
  title: string;
  lines: readonly string[];
}

/** The measures of the bar in dp at a fit of 1, under the status bar. */
const bar = {
  /** Its lower edge, and where the back button and the tag end. */
  edge: 58,
  tagEnd: 46,
  /** How far the words go while they fade out, and how far the page goes while the bar comes in. */
  fade: 16,
} as const;

/** How far over the page the blue goes on, for an iPhone that pulls the page down past its top. */
const above = 600;

interface WayPageProps extends WayDrawing {
  words: WayWords;
  /** The words of the opened road, which come as the others have gone, once a purchase opens it. */
  openWords?: WayWords | undefined;
  /** How far the words have changed, from 0 to 1, and how far the page has come with it. */
  change: Followed;
  stage: OpeningStage;
  /** The test day beside the flag, in the colours of the light. */
  atFlag: (look: WayLook) => ReactNode;
  onBack: () => void;
  children: ReactNode;
  footer: ReactNode;
  testID: string;
}

export function WayPage({
  words,
  openWords,
  change,
  stage,
  atFlag,
  onBack,
  children,
  footer,
  testID,
  ...drawing
}: WayPageProps) {
  const { direction } = useLanguage();
  const { width, fontScale } = useWindowDimensions();
  const { top } = useSafeAreaInsets();
  const fit = useFit();
  const scroll = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((event) => {
    scroll.set(event.contentOffset.y);
  });
  const page = useRef<Animated.ScrollView>(null);
  const reduceMotion = useReducedMotion();
  const says = (openWords ?? words).title;
  useEffect(() => {
    page.current?.scrollTo({ y: 0, animated: !reduceMotion });
  }, [says, reduceMotion]);

  // The head grows with its words, and with the words at the flag, at a large text size.
  const [wordsHeight, setWordsHeight] = useState(wayMeasures.wordsHeight * fit);
  const [openWordsHeight, setOpenWordsHeight] = useState(0);
  const wordsTop = top + wayMeasures.words * fit;
  const height = Math.round(
    wordsTop + wordsHeight + (wayMeasures.underWords + 38 * Math.max(0, fontScale - 1)) * fit,
  );
  const curve = wayCurve(width, height, fit);
  const flagX = width - wayMeasures.flagFromEnd * fit;
  const flagY = pointOn(curve, placeAt(curve, flagX))[1];

  const { light, byDay } = drawing;
  const aboveStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(light.get(), [0, 1], [night.top, day.top]),
  }));
  const head = { scroll, top: wayMeasures.words * fit };
  const goes = useAnimatedStyle(() => ({
    opacity: 1 - stepOf(change.get(), openingSteps.offerWords),
  }));
  const comes = useAnimatedStyle(() => ({
    opacity: stepOf(change.get(), openingSteps.openWords),
  }));
  return (
    <View style={[styles.screen, { direction }]} testID={testID}>
      <LightStatusBar byDay={byDay || stage === 'day' || stage === 'done'} />
      <Animated.ScrollView
        ref={page}
        scrollEnabled={openWords === undefined || stage === 'done'}
        onScroll={onScroll}
        scrollEventThrottle={16}
        contentContainerStyle={{ paddingBottom: spacing.l * fit }}
        scrollIndicatorInsets={{ top: bar.edge * fit }}
        testID={`${testID}-scroll`}
      >
        <View style={{ height }}>
          <Animated.View style={[styles.above, aboveStyle]} />
          <WayHead
            {...drawing}
            curve={curve}
            width={width}
            height={height}
            top={top}
            fit={fit}
            mirrored={direction === 'rtl'}
          />
          <View
            style={[styles.words, { top: wordsTop, minHeight: openWordsHeight }]}
            onLayout={(event: LayoutChangeEvent) => {
              setWordsHeight(event.nativeEvent.layout.height);
            }}
          >
            <Animated.View {...skipped(openWords === undefined)} style={goes}>
              <LayoutAnimationConfig skipEntering>
                <Animated.View key={words.title} entering={FadeIn.duration(300)}>
                  <Words words={words} look={byDay ? day : night} {...head} testID="way-words" />
                </Animated.View>
              </LayoutAnimationConfig>
            </Animated.View>
            {openWords === undefined ? null : (
              <Animated.View
                style={[styles.openWords, comes]}
                onLayout={(event: LayoutChangeEvent) => {
                  setOpenWordsHeight(event.nativeEvent.layout.height);
                }}
              >
                <Words words={openWords} look={day} {...head} testID="way-open-words" />
              </Animated.View>
            )}
          </View>
          <View
            style={{
              position: 'absolute',
              end: (wayMeasures.flagFromEnd + 11) * fit,
              bottom: height - flagY + 14 * fit,
            }}
          >
            <InLight light={light} byDay={byDay}>
              {atFlag}
            </InLight>
          </View>
        </View>
        <View style={{ marginTop: -wayMeasures.body * fit, paddingHorizontal: pageMargin * fit }}>
          {children}
        </View>
      </Animated.ScrollView>
      <SlimBar scroll={scroll} light={light} byDay={byDay} />
      <View style={styles.bar}>
        <BookBar kind="back" scrolled={false} clear onPress={onBack}>
          <WayTag light={light} byDay={byDay} />
        </BookBar>
      </View>
      {footer}
    </View>
  );
}

/** White figures in the status bar at night, while the page shows, since it also stays under the sign-in. */
function LightStatusBar({ byDay }: { byDay: boolean }) {
  return useIsFocused() && !byDay ? <StatusBar style="light" /> : null;
}

/** The title and its lines, each of which fades out as it comes to the back button and the tag. */
function Words({
  words: { title, lines },
  look,
  scroll,
  top,
  testID,
}: {
  words: WayWords;
  look: WayLook;
  scroll: Followed;
  top: number;
  testID: string;
}) {
  const fit = useFit();
  const [linesTop, setLinesTop] = useState(40 * fit);
  const titleStyle = useAnimatedStyle(() => ({
    opacity: underBar(scroll.get(), top - bar.tagEnd * fit, bar.fade * fit),
  }));
  const linesStyle = useAnimatedStyle(() => ({
    opacity: underBar(scroll.get(), top + linesTop - bar.tagEnd * fit, bar.fade * fit),
  }));
  return (
    <View style={{ paddingHorizontal: pageMargin * fit }} testID={testID}>
      <Animated.View style={titleStyle}>
        <AppText
          accessibilityRole="header"
          style={[styles.title, { color: look.title }]}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.6}
          testID={`${testID}-title`}
        >
          {title}
        </AppText>
      </Animated.View>
      <Animated.View
        style={[{ marginTop: 4 * fit }, linesStyle]}
        onLayout={(event: LayoutChangeEvent) => {
          setLinesTop(event.nativeEvent.layout.y);
        }}
      >
        <AppText style={{ color: look.ink }}>{lines.join('\n')}</AppText>
      </Animated.View>
    </View>
  );
}

/** How much of a line shows whose top is `room` over the end of the bar's tag before the page scrolls. */
function underBar(scroll: number, room: number, fade: number): number {
  'worklet';
  return Math.min(1, Math.max(0, (room - Math.max(0, scroll)) / fade));
}

/** The slim bar in the light of the head, which comes once the words have gone, before the test day comes to it. */
function SlimBar({
  scroll,
  light,
  byDay,
}: { scroll: Followed } & Pick<WayDrawing, 'light' | 'byDay'>) {
  const { width } = useWindowDimensions();
  const { top } = useSafeAreaInsets();
  const { direction } = useLanguage();
  const fit = useFit();
  const curve = barOf(width, top + bar.edge * fit, fit);
  const height = Math.ceil(curve[3][1]);
  const field = fieldTo(edgeOf(curve), curve);
  const from = (wayMeasures.words + 40 - bar.tagEnd) * fit;
  const fade = bar.fade * fit;
  const shown = useAnimatedStyle(() => ({
    opacity: Math.min(1, Math.max(0, (scroll.get() - from) / fade)),
  }));
  const dayStyle = useAnimatedStyle(() => ({ opacity: light.get() }));
  return (
    <Animated.View
      style={[styles.bar, { height }, direction === 'rtl' && styles.mirrored, shown]}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      testID="way-bar"
    >
      <View style={[styles.shade, { height: top + bar.edge * fit }]} />
      {byDay ? null : (
        <Svg width={width} height={height} style={styles.fill}>
          <Defs>
            <LinearGradient id="way-bar" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={night.top} />
              <Stop offset="1" stopColor={night.bottom} />
            </LinearGradient>
          </Defs>
          <Path d={field} fill="url(#way-bar)" />
        </Svg>
      )}
      <Animated.View style={[styles.fill, byDay ? null : dayStyle]}>
        <Svg width={width} height={height}>
          <Path d={field} fill={day.bottom} />
        </Svg>
      </Animated.View>
    </Animated.View>
  );
}

/** The tag of the page beside the back button, whose pill goes from the night to the day with the head. */
function WayTag({ light, byDay }: Pick<WayDrawing, 'light' | 'byDay'>) {
  const { t } = useTranslation();
  const fit = useFit();
  const pill = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(light.get(), [0, 1], [night.pill, day.pill]),
  }));
  return (
    <Animated.View
      style={[{ borderRadius: 14 * fit }, byDay ? { backgroundColor: day.pill } : pill]}
      testID="way-tag"
    >
      <InLight light={light} byDay={byDay}>
        {(look) => <PartTag label={t('purchase.title')} pill="transparent" ink={look.pillInk} />}
      </InLight>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colours.background,
  },
  above: {
    position: 'absolute',
    top: -above,
    height: above + 1,
    start: 0,
    end: 0,
  },
  title: {
    fontSize: partSizes.page,
    fontWeight: '600',
  },
  words: {
    position: 'absolute',
    start: 0,
    end: 0,
  },
  openWords: {
    position: 'absolute',
    top: 0,
    start: 0,
    end: 0,
  },
  bar: {
    position: 'absolute',
    top: 0,
    start: 0,
    end: 0,
  },
  shade: {
    position: 'absolute',
    top: 0,
    start: 0,
    end: 0,
    boxShadow: '0 2px 6px rgba(30, 42, 59, 0.16)',
  },
  fill: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  mirrored: {
    transform: [{ scaleX: -1 }],
  },
});
