import { Circle, Ellipse } from 'react-native-svg';

import { meaningColours } from '../design/tokens';

import { Tile } from './PartDrawing';
import { progressColours } from './parts';

/** Framsteg as a ring that fills with green on the blue of its head, as the likely score does there (D-200). */
export function ProgressDrawing({ size }: { size: number }) {
  const radius = 10.6;
  const round = 2 * Math.PI * radius;
  return (
    <Tile size={size} colours={progressColours}>
      {(shadow) => (
        <>
          <Ellipse cx="24" cy="41" rx="12" ry="2" fill={shadow} />
          <Circle cx="24" cy="23.6" r="14.6" fill="#ffffff" />
          <Circle
            cx="24"
            cy="23.6"
            r={radius}
            fill="none"
            stroke={progressColours.pill}
            strokeWidth="4.4"
          />
          <Circle
            cx="24"
            cy="23.6"
            r={radius}
            fill="none"
            stroke={meaningColours.good.mark}
            strokeWidth="4.4"
            strokeLinecap="round"
            strokeDasharray={`${String(0.7 * round)} ${String(round)}`}
            transform="rotate(-90 24 23.6)"
          />
        </>
      )}
    </Tile>
  );
}
