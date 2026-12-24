import { StyleSheet, View } from 'react-native';
import {
  Circle,
  ClipPath,
  Defs,
  Ellipse,
  G,
  LinearGradient,
  Path,
  Rect,
  Stop,
} from 'react-native-svg';

import { Tile } from '../home/PartDrawing';

import { barrierColours, night } from './wayLook';

/** The marks in the middle of the road, from the horizon: where each starts and ends, and its width. */
const marks = [
  [17.6, 20, 0.9],
  [23.4, 27, 1.3],
  [31, 36, 1.8],
  [40.6, 47, 2.4],
] as const;

/** The arm of the barrier from its post, and how far it turns up from the road when it is open, in degrees. */
const arm = 'M2.3 -2.3H28.7A2.3 2.3 0 0 1 28.7 2.3H2.3A2.3 2.3 0 0 1 2.3 -2.3Z';
const opens = 52;

/**
 * The drawing of Hela vägen (wayArt in docs/06-ux/mockups/src/home/way.js),
 * for the settings (S24) and the popup about it (C63): the road ahead at
 * night, with the barrier across it, or up for a learner with access.
 */
export function WayDrawing({ size, open }: { size: number; open: boolean }) {
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.tile, { width: size, height: size, borderRadius: size * 0.27 }]}
      testID={open ? 'way-drawing-open' : 'way-drawing-closed'}
    >
      <Tile
        size={size}
        colours={{ tint: night.top, pill: night.bottom, line: night.line, ink: night.ink }}
      >
        {(_, id) => (
          <>
            <Defs>
              <LinearGradient id={`${id}r`} x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor="#7b838f" />
                <Stop offset="1" stopColor="#4c535d" />
              </LinearGradient>
              <LinearGradient id={`${id}h`} x1="0" y1="0" x2="1" y2="1">
                <Stop offset="0" stopColor="#eef1f5" />
                <Stop offset="1" stopColor="#b4bcc7" />
              </LinearGradient>
              <ClipPath id={`${id}a`}>
                <Path d={arm} />
              </ClipPath>
            </Defs>
            <Path
              d="M12.6 48C17.6 37 22.4 27 24.4 15.4H28.8C30.4 27 35.6 37 41.4 48Z"
              fill={`url(#${id}r)`}
            />
            <Path
              d="M12.6 48C17.6 37 22.4 27 24.4 15.4M28.8 15.4C30.4 27 35.6 37 41.4 48"
              fill="none"
              stroke="#dfe5ec"
              strokeWidth={1.1}
            />
            {marks.map(([from, to, width]) => (
              <Path
                key={from}
                d={`M26.7 ${String(from)}V${String(to)}`}
                stroke="#ffffff"
                strokeWidth={width}
              />
            ))}
            <Ellipse cx="9.6" cy="42" rx="6.4" ry="1.6" fill="#0a1626" opacity={0.45} />
            <G transform={`translate(9.4 30.4) rotate(${String(open ? -opens : 0)})`}>
              <G clipPath={`url(#${id}a)`}>
                <Path d={arm} fill={barrierColours.arm} />
                {[5.4, 12.8, 20.2, 27.6].map((at) => (
                  <Path
                    key={at}
                    d={`M${String(at)} -2.4h3.8l-1.6 4.8h-3.8z`}
                    fill={barrierColours.stripe}
                  />
                ))}
              </G>
            </G>
            <Rect
              transform="translate(6.2 27.4)"
              width="6.4"
              height="14.6"
              rx="1.9"
              fill={`url(#${id}h)`}
            />
            <Circle cx="9.4" cy="30.8" r="1.3" fill="#5d6673" />
          </>
        )}
      </Tile>
    </View>
  );
}

const styles = StyleSheet.create({
  tile: {
    overflow: 'hidden',
  },
});
