// The calendar without a day (calendarArt in plan.js), drawn by hand on the
// grid of 48 of the parts' drawings, on a tile in the part's colours: in the
// plan's green the drawing of the suggestion to book the test (SWR-APP-196),
// and in Prov's purple the day of the real test before the learner has chosen
// it (SWR-APP-244).
import { Defs, Ellipse, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { Tile } from '../home/PartDrawing';
import { mixColours, type PartColours } from '../home/parts';

const lighter = (hex: string, at: number) => mixColours(hex, '#ffffff', at);

export function CalendarDrawing({ size, colours }: { size: number; colours: PartColours }) {
  return (
    <Tile size={size} colours={colours}>
      {(shadow, id) => (
        <>
          <Defs>
            <LinearGradient id={`${id}k`} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={lighter(colours.line, 0.15)} />
              <Stop offset="1" stopColor={colours.line} />
            </LinearGradient>
          </Defs>
          <Ellipse cx="24.5" cy="41.6" rx="13.5" ry="2.1" fill={shadow} />
          <Rect
            transform="translate(11.1 13.2)"
            width="27.2"
            height="27.6"
            rx="4.4"
            fill="#1e2a3b"
            opacity={0.09}
          />
          <Rect
            transform="translate(10.4 12)"
            width="27.2"
            height="27.6"
            rx="4.4"
            fill="#ffffff"
            stroke={lighter(colours.line, 0.2)}
            strokeWidth={0.8}
          />
          <Path
            d="M10.4 16.4C10.4 14 12.4 12 14.8 12H33.2C35.6 12 37.6 14 37.6 16.4V19.6H10.4Z"
            fill={`url(#${id}k)`}
          />
          <Rect transform="translate(16 8.6)" width="2.6" height="7" rx="1.3" fill={colours.ink} />
          <Rect
            transform="translate(29.4 8.6)"
            width="2.6"
            height="7"
            rx="1.3"
            fill={colours.ink}
          />
          {[0, 1, 2].flatMap((row) =>
            [0, 1, 2, 3].map((column) => (
              <Rect
                key={`${String(row)}-${String(column)}`}
                transform={`translate(${String(14.2 + column * 5.2)} ${String(23 + row * 5)})`}
                width="3.4"
                height="3"
                rx="0.8"
                fill={row === 2 && column === 2 ? colours.ink : lighter(colours.line, 0.5)}
              />
            )),
          )}
        </>
      )}
    </Tile>
  );
}
