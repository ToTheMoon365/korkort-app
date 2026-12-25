// The head of a page that the learner opens from the head of Home (C57):
// Framsteg (S16, D-200) and the settings (S24, D-207), as progress.js and
// settings.js in docs/06-ux/mockups/src/home draw them. It has Home's blue,
// its arc and the learner's card in its ring at the same place, so that the
// two pages are one head.
//
// When the page scrolls, the words go up with it and under the bar, each line
// as it comes there; the ring goes up into the bar first; and the arc flattens
// until the blue is the slim bar that Home has too (C36).
//
// On the way from Home (growth.ts) the edge and the ring go from where Home
// has them to where they stand here, and each line comes in once the edge has
// given it room.
import { useState, type ReactNode } from 'react';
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

import { useFit } from '../design/fit';
import { pageMargin } from '../design/tokens';
import { useLanguage } from '../i18n/LanguageProvider';

import { headIn, roomFor, type Growth } from './growth';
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
  leastHeadHeight,
  shrunk,
  weightsAt,
  type FieldColours,
  type Heights,
} from './headField';
import type { Curve } from './road';

/** The measures of the head in dp at a fit of 1, under the status bar. */
export const pageHeadMeasures = {
  /** The top of the title, under the back button. */
  words: 62,
  /** The slim bar, the middle of its back button and its tag, and where the two end. */
  slimBar: 56,
  barMiddle: 26,
  tagEnd: 46,
  /** The ring in the bar, from the end side, and how far the page scrolls while it goes there. */
  barRingFromEnd: 44,
  ringTravel: 113,
  /** How far a line goes while it fades out under the bar. */
  fade: 16,
} as const;

interface PageHeadProps {
  /** The height of the blue at rest, with the status bar. */
  height: number;
  /** How far the page has scrolled, in dp, which shrinks the head into the bar. */
  scroll: SharedValue<number>;
  /** How far the page has grown out of Home. */
  growth: Growth;
}

/** How the head of a page stands: its edge at rest and now, and the middle of its bar. */
export interface PageHeadShape extends PageHeadProps {
  rest: Curve;
  bar: Curve;
  /** The edge of the blue now. */
  edge: SharedValue<Heights>;
  /** The middle of the ring at rest, where Home has it, and of the bar. */
  ringMiddle: number;
  barMiddle: number;
}

/** The shape of the head, for the parts of it below. */
export function usePageHead({ height, scroll, growth }: PageHeadProps): PageHeadShape {
  const fit = useFit();
  const { width } = useWindowDimensions();
  const { top } = useSafeAreaInsets();
  const rest = arcOf(width, height, fit);
  const bar = barOf(width, top + pageHeadMeasures.slimBar * fit, fit);
  // The arc's low end goes up as fast as the cards, so the head follows the finger.
  const collapse = Math.max(1, rest[3][1] - bar[3][1]);
  const { home, shape } = growth;
  const edge = useDerivedValue(() => {
    const page = heightsAt(shrunk(scroll.get(), collapse), rest, bar);
    const from = home.get();
    return from === undefined ? page : heightsBetween(from.edge, page, shape.get());
  });
  return {
    height,
    scroll,
    growth,
    rest,
    bar,
    edge,
    ringMiddle: arcAt(
      arcOf(width, Math.round(top + leastHeadHeight * fit), fit),
      width - headMeasures.ringFromEnd * fit,
    ),
    barMiddle: top + pageHeadMeasures.barMiddle * fit,
  };
}

/**
 * The blue of the head with its contour lines. Where the head is another one
 * than Home's, as on Framsteg, the lines come as it settles, and otherwise they
 * stand still with it. The page of a tester has colours of its own (S50).
 */
export function PageHeadField({
  head,
  stands = false,
  colours = headColours,
}: {
  head: PageHeadShape;
  stands?: boolean;
  colours?: FieldColours;
}) {
  const { direction } = useLanguage();
  const fit = useFit();
  const { width } = useWindowDimensions();
  const { top } = useSafeAreaInsets();
  const { height, scroll, growth, rest, edge } = head;
  const { home, shape } = growth;
  const mirrored = direction === 'rtl';
  const fieldProps = useAnimatedProps(() => ({ d: fieldTo(edge.get(), rest) }));
  const bandProps = useAnimatedProps(() => ({ d: bandFrom(edge.get(), rest) }));
  const contourStyle = useAnimatedStyle(() => ({
    opacity: Math.min(
      interpolate(scroll.get(), [0, 16 * fit], [1, 0], Extrapolation.CLAMP),
      stands
        ? between(home.get()?.lines ?? 1, 1, shape.get())
        : interpolate(shape.get(), [0.94, 1], [0, 1], Extrapolation.CLAMP),
    ),
  }));
  return (
    <>
      <HeadField
        width={width}
        height={height}
        mirrored={mirrored}
        colour={colours.field}
        fieldProps={fieldProps}
      />
      <Animated.View style={[styles.lines, contourStyle]}>
        <HeadLines
          width={width}
          height={height}
          top={top}
          fit={fit}
          mirrored={mirrored}
          colours={colours}
          field={fieldTo(edgeOf(rest), rest)}
          bandProps={bandProps}
        />
      </Animated.View>
    </>
  );
}

/** The white collar on the edge of the blue with what stands in it, which goes up into the bar as the page scrolls. */
export function PageRing({ head, children }: { head: PageHeadShape; children: ReactNode }) {
  const { direction } = useLanguage();
  const rtl = direction === 'rtl';
  const fit = useFit();
  const { scroll, growth, ringMiddle, barMiddle } = head;
  const { home, shape } = growth;
  const collar = headMeasures.collar * fit;
  const placed = useAnimatedStyle(() => {
    const at = shrunk(scroll.get(), pageHeadMeasures.ringTravel * fit);
    const here = {
      along:
        (headMeasures.ringFromEnd - pageHeadMeasures.barRingFromEnd) * fit * (rtl ? -1 : 1) * at,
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
  return (
    <Animated.View
      style={[
        styles.collar,
        placed,
        {
          top: ringMiddle - collar / 2,
          end: (headMeasures.ringFromEnd - headMeasures.collar / 2) * fit,
          width: collar,
          height: collar,
          borderRadius: collar / 2,
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}

/** The width of the words beside the ring, which keep clear of it. */
export function besideRing(width: number, fit: number): number {
  return width - (pageMargin + headMeasures.ringFromEnd + headMeasures.collar / 2 + 12) * fit;
}

/** Where the lines of the head go out as the page scrolls, and come in as it grows out of Home. */
export interface LineRoom {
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

/** The room of the lines of a head whose first one stands `top` dp from the top of the screen. */
export function lineRoom(
  { scroll, growth, rest }: PageHeadShape,
  { top, statusBar, fit }: { top: number; statusBar: number; fit: number },
): LineRoom {
  return {
    scroll,
    top,
    under: statusBar + pageHeadMeasures.tagEnd * fit,
    fade: pageHeadMeasures.fade * fit,
    growth,
    rest,
    start: pageMargin * fit,
  };
}

/** A line within its group, as laid out. */
export interface Box {
  y: number;
  width: number;
  height: number;
}

/** What the edge of the blue has to give a line room: how much its points weigh over the line's end, and where it ends. */
export interface Place {
  bottom: number;
  weights: Heights;
  edge: number;
}
export function placeOf({ top, rest, start }: LineRoom, box: Box): Place {
  const weights = weightsAt(rest, start + box.width);
  return { bottom: top + box.y + box.height, weights, edge: heightOf(edgeOf(rest), weights) };
}

/** How much of a line shows while the page has scrolled, from 0 to 1. */
export function underBar({ scroll, top, under, fade }: LineRoom, box: Box | undefined): number {
  'worklet';
  return box === undefined
    ? 1
    : Math.min(1, Math.max(0, (top + box.y - Math.max(0, scroll.get()) - under) / fade));
}

/** How much of a line shows while the page grows out of Home, from 0 to 1. */
export function outOfHome({ growth, fade }: LineRoom, place: Place | undefined): number {
  'worklet';
  const from = growth?.home.get();
  if (growth === undefined || from === undefined) return 1;
  const shown = headIn(growth);
  if (place === undefined) return shown;
  const edge = { home: heightOf(from.edge, place.weights), page: place.edge };
  return Math.min(shown, roomFor(place.bottom, edge, growth.shape.get(), fade));
}

export interface HeadLineProps {
  room: LineRoom;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
  /** Gets the top of the line within its group. */
  onTop?: (y: number) => void;
  testID?: string;
}

/** A line of the head's words, which fades out as it comes to the bar. */
export function HeadLine({ room, style, children, onTop, testID }: HeadLineProps) {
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

/** The words of the head, which go up with the page as it scrolls. */
export function HeadWordsBox({
  head,
  top,
  width,
  onHeight,
  children,
  testID,
}: {
  head: PageHeadShape;
  /** The top of the words on the screen before the page has scrolled, and their width. */
  top: number;
  width: number;
  onHeight?: (height: number) => void;
  children: ReactNode;
  testID?: string;
}) {
  const fit = useFit();
  const { scroll } = head;
  const moved = useAnimatedStyle(() => ({
    transform: [{ translateY: -Math.max(0, scroll.get()) }],
  }));
  return (
    <Animated.View
      style={[styles.words, { top, start: pageMargin * fit, width }, moved]}
      onLayout={(event) => {
        onHeight?.(event.nativeEvent.layout.height);
      }}
      testID={testID}
    >
      {children}
    </Animated.View>
  );
}

/** The head over the top of the page, which takes the touches and speaks for it. */
export function PageHeadBox({
  height,
  children,
  testID,
}: {
  height: number;
  children: ReactNode;
  testID: string;
}) {
  return (
    <View
      style={[styles.head, { height }]}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      testID={testID}
    >
      {children}
    </View>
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
  collar: collarStyle,
});
