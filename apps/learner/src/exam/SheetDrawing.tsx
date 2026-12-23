import { Circle, Defs, Ellipse, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { meaningColours } from '../design/tokens';
import { Tile } from '../home/PartDrawing';
import { mixColours } from '../home/parts';
import { CornerMark, Marked } from '../practice/PracticeDrawings';

import { examLook } from './examLook';

/** The bubbles of the drawing, three in a row, and the two that are wrong. */
const bubbles = Array.from({ length: 12 }, (_, place) => place);
const wrongBubbles = [4, 9];

/**
 * The corrected answer sheet as a small drawing (sheetArt in exam.js in
 * docs/06-ux/mockups/src/home, D-184), for the two ways through the answers of
 * an exam (S14): Fel svar with a red cross on the tile's corner and only the
 * wrong bubbles in colour, and Alla frågor with the right ones in green too.
 */
export function SheetDrawing({ size, wrong }: { size: number; wrong: boolean }) {
  const right = wrong ? examLook.pill : mixColours(meaningColours.good.mark, '#ffffff', 0.45);
  return (
    <Marked
      size={size}
      mark={
        wrong ? (
          <CornerMark size={size} fill={meaningColours.wrong.mark}>
            <Path
              d="M8.4 8.4l7.2 7.2M15.6 8.4l-7.2 7.2"
              stroke="#ffffff"
              strokeWidth={2.4}
              strokeLinecap="round"
            />
          </CornerMark>
        ) : undefined
      }
    >
      <Tile size={size} colours={examLook}>
        {(shadow, id) => (
          <>
            <Defs>
              <LinearGradient id={`${id}p`} x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor="#ffffff" />
                <Stop offset="1" stopColor="#f3f0fb" />
              </LinearGradient>
            </Defs>
            <Ellipse cx="24.4" cy="43" rx="12.6" ry="2" fill={shadow} />
            <Rect
              transform="translate(13 9.6)"
              width="23.4"
              height="30.4"
              rx="3.6"
              fill="#1e2a3b"
              opacity={0.09}
            />
            <Rect
              transform="translate(12.2 8.2)"
              width="23.4"
              height="30.4"
              rx="3.6"
              fill={`url(#${id}p)`}
              stroke={examLook.pill}
              strokeWidth={1}
            />
            {bubbles.map((place) => (
              <Circle
                key={place}
                cx={17.6 + (place % 3) * 6.3}
                cy={14.2 + Math.floor(place / 3) * 6.3}
                r={2.3}
                fill={wrongBubbles.includes(place) ? meaningColours.wrong.mark : right}
              />
            ))}
          </>
        )}
      </Tile>
    </Marked>
  );
}
