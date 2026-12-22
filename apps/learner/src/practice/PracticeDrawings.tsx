// The drawings of the ways to practise on Övning (practice.js in
// docs/06-ux/mockups/src/home, D-175), made from the question card of
// Övning's drawing in its turquoise: Mina fel with a red mark, or a green
// check once no mistake is left, Sparade frågor with a ribbon, and Blandade
// frågor as a shuffled pair. Light falls from the top left, with a soft shadow
// under each card, as on the drawings of the parts (D-163).
import type { ReactNode } from 'react';
import { Circle, Defs, Ellipse, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { meaningColours } from '../design/tokens';
import { Tile } from '../home/PartDrawing';
import { mixColours, partColours } from '../home/parts';

const c = partColours.practice;

/** The light gradient of a question card, and the card with its question mark and its line. */
function QuestionCard({ id }: { id: string }) {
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
        stroke={c.pill}
        strokeWidth={1}
      />
      <Path
        d="M20.3 18.3C20.3 15.8 22 14.3 24 14.3C26 14.3 27.6 15.7 27.6 17.6C27.6 19.5 26.2 20.3 25.2 21.1C24.4 21.8 24 22.5 24 23.8"
        fill="none"
        stroke={c.ink}
        strokeWidth={2.3}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Circle cx="24" cy="27.3" r="1.45" fill={c.ink} />
      <Rect transform="translate(18.5 31.4)" width="11" height="1.9" rx="0.95" fill={c.line} />
    </>
  );
}

function CardLight({ id }: { id: string }) {
  return (
    <Defs>
      <LinearGradient id={`${id}p`} x1="0" y1="0" x2="0" y2="1">
        <Stop offset="0" stopColor="#ffffff" />
        <Stop offset="1" stopColor={mixColours(c.tint, '#ffffff', 0.35)} />
      </LinearGradient>
    </Defs>
  );
}

/** A round mark at the card's top corner, on a white ring. */
function Mark({ fill, children }: { fill: string; children: ReactNode }) {
  return (
    <>
      <Circle cx="34.6" cy="13" r="6.9" fill="#ffffff" />
      <Circle cx="34.6" cy="13" r="5.7" fill={fill} />
      {children}
    </>
  );
}

/** Mina fel: a question card with a red cross, or with a green check once no mistake is left. */
export function MistakesDrawing({ size, done = false }: { size: number; done?: boolean }) {
  return (
    <Tile size={size} colours={c}>
      {(shadow, id) => (
        <>
          <CardLight id={id} />
          <Ellipse cx="24.4" cy="43" rx="12.4" ry="2" fill={shadow} />
          <G transform="rotate(-6 24 25)">
            <QuestionCard id={id} />
          </G>
          <Mark fill={done ? meaningColours.good.mark : meaningColours.wrong.mark}>
            {done ? (
              <Path
                d="M32.2 13.1l1.7 1.7 3.1-3.3"
                fill="none"
                stroke="#ffffff"
                strokeWidth={1.7}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ) : (
              <Path
                d="M32.7 11.1l3.8 3.8M36.5 11.1l-3.8 3.8"
                stroke="#ffffff"
                strokeWidth={1.7}
                strokeLinecap="round"
              />
            )}
          </Mark>
        </>
      )}
    </Tile>
  );
}

/** Sparade frågor: a question card with a ribbon. */
export function SavedDrawing({ size }: { size: number }) {
  return (
    <Tile size={size} colours={c}>
      {(shadow, id) => (
        <>
          <CardLight id={id} />
          <Ellipse cx="24.4" cy="43" rx="12.4" ry="2" fill={shadow} />
          <G transform="rotate(5 24 25)">
            <QuestionCard id={id} />
            <Path d="M28.8 7.6h5.4v11l-2.7-2-2.7 2z" fill={c.ink} />
          </G>
        </>
      )}
    </Tile>
  );
}

/** Blandade frågor: two question cards shuffled, with the shuffle symbol. */
export function MixedDrawing({ size }: { size: number }) {
  return (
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
          <Mark fill={c.ink}>
            {/* Lucide's shuffle, at the size of the mark. */}
            <G
              transform="translate(31.1 9.5) scale(.29)"
              fill="none"
              stroke="#ffffff"
              strokeWidth={3.2}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <Path d="m18 14 4 4-4 4" />
              <Path d="m18 2 4 4-4 4" />
              <Path d="M2 18h1.973a4 4 0 0 0 3.3-1.7l5.454-8.6a4 4 0 0 1 3.3-1.7H22" />
              <Path d="M2 6h1.972a4 4 0 0 1 3.6 2.2" />
              <Path d="M22 18h-6.041a4 4 0 0 1-3.3-1.8l-.359-.45" />
            </G>
          </Mark>
        </>
      )}
    </Tile>
  );
}
