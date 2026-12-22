// The place of a question's picture while the question has none. Every
// question shall have a picture, as the PO asked on 2026-12-22, and until
// WP-147 (#322) makes them, a calm drawing in the part's colours holds the
// picture's frame: a road that runs to the horizon, where the sign of the
// question's test area stands. It takes the same frame as a picture, so that
// nothing moves once the picture comes, and it is decoration, so screen
// readers skip it.
import type { LucideIcon } from 'lucide-react-native';
import Car from 'lucide-react-native/icons/car';
import HeartPulse from 'lucide-react-native/icons/heart-pulse';
import Leaf from 'lucide-react-native/icons/leaf';
import Shield from 'lucide-react-native/icons/shield';
import Signpost from 'lucide-react-native/icons/signpost';
import { StyleSheet, View } from 'react-native';
import Svg, { Line, Path } from 'react-native-svg';

import { useFit } from '../design/fit';
import { Icon } from '../design/Icon';
import { colours } from '../design/tokens';
import type { PartColours } from '../home/parts';

/** The sign of each test area of car B. The areas of another package take the car. */
const areaSigns: Readonly<Record<string, LucideIcon>> = {
  'traffic-rules': Signpost,
  'vehicle-and-manoeuvring': Car,
  'traffic-safety': Shield,
  'personal-conditions': HeartPulse,
  environment: Leaf,
};

/** The dashes of the road's centre line, nearer and longer towards the foot: from, to and width. */
const dashes = [
  [126, 133, 1.6],
  [143, 155, 2.2],
  [164, 184, 3],
] as const;

export function PicturePlaceholder({ testArea, look }: { testArea: string; look: PartColours }) {
  const fit = useFit();
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        styles.frame,
        {
          marginTop: 14 * fit,
          height: 176 * fit,
          borderRadius: 20 * fit,
          backgroundColor: look.tint,
        },
      ]}
      testID="question-placeholder"
    >
      {/* The horizon and the road's vanishing point lie in the middle of the
          drawing, so that the sign in the middle of the frame stands on them
          at any width. */}
      <Svg
        width="100%"
        height="100%"
        viewBox="0 0 320 176"
        preserveAspectRatio="xMidYMid slice"
        style={StyleSheet.absoluteFill}
      >
        <Path
          d="M0 76 C28 64 62 60 96 70 C118 76 136 82 160 82 C186 82 204 66 240 62 C272 58 300 66 320 72 V88 H0 Z"
          fill={look.pill}
        />
        <Path d="M0 88 H320 V176 H0 Z" fill={colours.surface} fillOpacity={0.55} />
        <Path d="M154 88 H166 L262 176 H58 Z" fill={colours.surface} />
        <Path d="M154 88 L58 176 M166 88 L262 176" stroke={look.pill} strokeWidth={2} />
        {dashes.map(([from, to, width]) => (
          <Line
            key={from}
            x1={160}
            y1={from}
            x2={160}
            y2={to}
            stroke={look.line}
            strokeWidth={width}
            strokeLinecap="round"
          />
        ))}
      </Svg>
      <View style={[styles.sign, { width: 60 * fit, height: 60 * fit, borderRadius: 30 * fit }]}>
        <Icon icon={areaSigns[testArea] ?? Car} colour={look.ink} size={28} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    boxShadow: '0 1px 2px rgba(30, 42, 59, 0.06), 0 6px 16px rgba(30, 42, 59, 0.06)',
  },
  sign: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colours.surface,
    boxShadow: '0 2px 8px rgba(30, 42, 59, 0.12)',
  },
});
