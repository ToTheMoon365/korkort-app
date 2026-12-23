// The drawings of the ways to practise on Övning (practice.js in
// docs/06-ux/mockups/src/home, D-175), made from the question card of
// Övning's drawing in its turquoise, each with its mark on the tile's corner:
// Dina fel a red cross, or a green check once no mistake is left, Sparade
// frågor a bookmark, Blandade frågor a shuffled pair with the shuffle, and
// AI-coachen three dots, as the coach's bubble shows them while it writes
// (D-180), in the colours of the part that leads to it.
// Light falls from the top left, with a soft shadow under each card, as on
// the drawings of the parts (D-163).
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { meaningColours } from '../design/tokens';
import { Tile } from '../home/PartDrawing';
import { mixColours, partColours, type PartColours } from '../home/parts';

const c = partColours.practice;

/** The light gradient of a question card, and the card with its question mark and its line. */
function QuestionCard({ id, colours = c }: { id: string; colours?: PartColours }) {
  return (
    <>
      <Rect
        transform="translate(14.2 10.8)"
        width="21"
        height="29"
        rx="3.6"
        fill="#1e2a3b"
        opacity={0.1}
      />
      <Rect
        transform="translate(13.4 9.4)"
        width="21"
        height="29"
        rx="3.6"
        fill={`url(#${id}p)`}
        stroke={colours.pill}
        strokeWidth={1}
      />
      <Path
        d="M20.3 18.3C20.3 15.8 22 14.3 24 14.3C26 14.3 27.6 15.7 27.6 17.6C27.6 19.5 26.2 20.3 25.2 21.1C24.4 21.8 24 22.5 24 23.8"
        fill="none"
        stroke={colours.ink}
        strokeWidth={2.3}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Circle cx="24" cy="27.3" r="1.45" fill={colours.ink} />
      <Rect
        transform="translate(18.5 31.4)"
        width="11"
        height="1.9"
        rx="0.95"
        fill={colours.line}
      />
    </>
  );
}

function CardLight({ id, colours = c }: { id: string; colours?: PartColours }) {
  return (
    <Defs>
      <LinearGradient id={`${id}p`} x1="0" y1="0" x2="0" y2="1">
        <Stop offset="0" stopColor="#ffffff" />
        <Stop offset="1" stopColor={mixColours(colours.tint, '#ffffff', 0.35)} />
      </LinearGradient>
    </Defs>
  );
}

// The share of the tile's size that a row rounds its corners with, and that the
// mark's ring takes.
const tileRadius = 12 / 44;
const markShare = 0.46;

/**
 * A round mark on the tile's top corner at the start, half over its edge on a
 * white ring, where it shows best (the PO, 2026-12-22). Its symbol is drawn in
 * a box of 24.
 *
 * @param round The share of its size that the drawing rounds its corners with: 0.5 for a round one.
 */
export function CornerMark({
  size,
  fill,
  round = tileRadius,
  children,
}: {
  size: number;
  fill: string;
  round?: number;
  children: ReactNode;
}) {
  const ring = markShare * size;
  const corner = round * size * (1 - Math.SQRT1_2);
  return (
    <View
      style={[
        styles.mark,
        {
          width: ring,
          height: ring,
          borderRadius: ring / 2,
          top: corner - ring / 2,
          start: corner - ring / 2,
        },
      ]}
    >
      <Svg
        width={ring}
        height={ring}
        viewBox="0 0 24 24"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <Circle cx="12" cy="12" r="12" fill="#ffffff" />
        <Circle cx="12" cy="12" r="10" fill={fill} />
        {children}
      </Svg>
    </View>
  );
}

/** The tile with its corners rounded, and its mark, if it has one, over the corner. */
export function Marked({
  size,
  mark,
  children,
}: {
  size: number;
  mark?: ReactNode;
  children: ReactNode;
}) {
  return (
    <View style={{ width: size, height: size }}>
      <View style={[styles.tile, { borderRadius: tileRadius * size }]}>{children}</View>
      {mark}
    </View>
  );
}

/** Dina fel: a question card with a red cross, or with a green check once no mistake is left. */
export function MistakesDrawing({ size, done = false }: { size: number; done?: boolean }) {
  return (
    <Marked
      size={size}
      mark={
        <CornerMark size={size} fill={done ? meaningColours.good.mark : meaningColours.wrong.mark}>
          {done ? (
            <Path
              d="M7.6 12.3l3 3 5.8-6.1"
              fill="none"
              stroke="#ffffff"
              strokeWidth={2.4}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ) : (
            <Path
              d="M8.4 8.4l7.2 7.2M15.6 8.4l-7.2 7.2"
              stroke="#ffffff"
              strokeWidth={2.4}
              strokeLinecap="round"
            />
          )}
        </CornerMark>
      }
    >
      <Tile size={size} colours={c}>
        {(shadow, id) => (
          <>
            <CardLight id={id} />
            <Ellipse cx="24.4" cy="43" rx="12.4" ry="2" fill={shadow} />
            <G transform="rotate(-6 24 25)">
              <QuestionCard id={id} />
            </G>
          </>
        )}
      </Tile>
    </Marked>
  );
}

/** Sparade frågor: a question card with a bookmark. */
export function SavedDrawing({ size }: { size: number }) {
  return (
    <Marked
      size={size}
      mark={
        <CornerMark size={size} fill={c.ink}>
          <Path
            d="M9.2 6.9h5.6a.8.8 0 0 1 .8.8v9.6l-3.6-2.6-3.6 2.6V7.7a.8.8 0 0 1 .8-.8z"
            fill="#ffffff"
          />
        </CornerMark>
      }
    >
      <Tile size={size} colours={c}>
        {(shadow, id) => (
          <>
            <CardLight id={id} />
            <Ellipse cx="24.4" cy="43" rx="12.4" ry="2" fill={shadow} />
            <G transform="rotate(5 24 25)">
              <QuestionCard id={id} />
            </G>
          </>
        )}
      </Tile>
    </Marked>
  );
}

/** Blandade frågor: two question cards shuffled, with the shuffle symbol. */
export function MixedDrawing({ size }: { size: number }) {
  return (
    <Marked
      size={size}
      mark={
        <CornerMark size={size} fill={c.ink}>
          {/* Lucide's shuffle, at the size of the mark. */}
          <G
            transform="translate(6.96 6.96) scale(.42)"
            fill="none"
            stroke="#ffffff"
            strokeWidth={5.2}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <Path d="m18 14 4 4-4 4" />
            <Path d="m18 2 4 4-4 4" />
            <Path d="M2 18h1.973a4 4 0 0 0 3.3-1.7l5.454-8.6a4 4 0 0 1 3.3-1.7H22" />
            <Path d="M2 6h1.972a4 4 0 0 1 3.6 2.2" />
            <Path d="M22 18h-6.041a4 4 0 0 1-3.3-1.8l-.359-.45" />
          </G>
        </CornerMark>
      }
    >
      <Tile size={size} colours={c}>
        {(shadow, id) => (
          <>
            <CardLight id={id} />
            <Ellipse cx="24.4" cy="43" rx="13.4" ry="2" fill={shadow} />
            <G transform="rotate(-15 20 40)">
              <Rect transform="translate(12.4 9.4)" width="21" height="29" rx="3.6" fill={c.line} />
            </G>
            <G transform="rotate(8 26 40)">
              <QuestionCard id={id} />
            </G>
          </>
        )}
      </Tile>
    </Marked>
  );
}

/** AI-coachen: a question card with the three dots of the coach's bubble, in the colours of the part that leads to it. */
export function CoachDrawing({ size, colours = c }: { size: number; colours?: PartColours }) {
  return (
    <Marked
      size={size}
      mark={
        <CornerMark size={size} fill={colours.ink}>
          <Circle cx="7.9" cy="12" r="1.65" fill="#ffffff" />
          <Circle cx="12" cy="12" r="1.65" fill="#ffffff" />
          <Circle cx="16.1" cy="12" r="1.65" fill="#ffffff" />
        </CornerMark>
      }
    >
      <Tile size={size} colours={colours}>
        {(shadow, id) => (
          <>
            <CardLight id={id} colours={colours} />
            <Ellipse cx="24.4" cy="43" rx="12.4" ry="2" fill={shadow} />
            <G transform="rotate(-3 24 25)">
              <QuestionCard id={id} colours={colours} />
            </G>
          </>
        )}
      </Tile>
    </Marked>
  );
}

const styles = StyleSheet.create({
  tile: {
    flex: 1,
    overflow: 'hidden',
  },
  mark: {
    position: 'absolute',
    boxShadow: '0 1px 3px rgba(30, 42, 59, 0.18)',
  },
});
