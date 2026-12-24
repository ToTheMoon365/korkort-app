// Din plan's door on Home (C37, D-163), as planHero in doors2.js draws it: a
// wide white card with the road of the plan across it, from where the plan
// begins at the start side, under the words, up to the finish flag at the end
// side. The road ahead of the learner's car is a light black, and the road
// the learner has driven is green, with a white centre line along all of it.
// Its line is today's minutes against the daily goal, beside a thin track in
// the plan's green that turns green for done once the goal is reached (D-172).
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import Lock from 'lucide-react-native/icons/lock';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, Ellipse, RadialGradient, Stop } from 'react-native-svg';

import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { Icon } from '../design/Icon';
import { Pressable } from '../design/Pressable';
import { colours, fontSizes, meaningColours, partSizes } from '../design/tokens';
import { useLanguage } from '../i18n/LanguageProvider';

import { Gone } from './Gone';
import { Car, sky } from './PartDrawing';
import type { PartColours } from './parts';
import { angleOn, Flag, pointOn, Road, scaled, type Curve } from './road';

/** The road of the card as the sheets draw it on a card 353 dp wide and 116 tall. */
const road: Curve = [
  [-14, 100],
  [110, 116],
  [212, 60],
  [316, 86],
];
const drawnWidth = 353;
const drawnHeight = 116;

interface PlanCardProps {
  /** Din plan. */
  name: string;
  /** Today's minutes against the daily goal, or the test day, in words (SWR-APP-211). */
  line: string;
  /**
   * How far today has come against the daily goal, from 0 to 1, and whether
   * the goal is reached, for the track beside the line; none on the test day.
   */
  today?: { share: number; done: boolean } | undefined;
  /** How far the plan has come, from 0 to 1, where the learner's car stands. */
  share: number;
  /** Din plan's green, in which the handle stands. */
  green: PartColours;
  locked: boolean;
  /** What TalkBack reads, which for a locked part says where its lock leads. */
  label: string;
  onPress: () => void;
}

/** The door of Din plan, the first and widest door of Home. */
export function PlanCard({
  name,
  line,
  today,
  share,
  green,
  locked,
  label,
  onPress,
}: PlanCardProps) {
  const fit = useFit();
  const { direction } = useLanguage();
  const [width, setWidth] = useState(0);
  return (
    <View style={[styles.shadow, { borderRadius: 24 * fit }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={onPress}
        onLayout={(event) => {
          setWidth(event.nativeEvent.layout.width);
        }}
        style={({ pressed }) => [
          styles.card,
          { borderRadius: 24 * fit, minHeight: drawnHeight * fit },
          pressed && styles.pressed,
        ]}
        testID="door-plan"
      >
        {width > 0 ? (
          <PlanRoad width={width} fit={fit} share={share} mirrored={direction === 'rtl'} />
        ) : null}
        <View style={{ paddingTop: 14 * fit, paddingStart: 16 * fit, paddingEnd: 56 * fit }}>
          <AppText style={styles.name}>{name}</AppText>
          <View style={[styles.today, { gap: 10 * fit }]}>
            <AppText
              style={[
                styles.line,
                today?.done === true && { color: meaningColours.good.ink, fontWeight: '600' },
              ]}
              testID="door-plan-line"
            >
              {line}
            </AppText>
            {today === undefined ? null : (
              <View
                style={[styles.track, { width: 72 * fit, height: 6 * fit, borderRadius: 3 * fit }]}
                testID="door-plan-track"
              >
                <View
                  style={{
                    width: `${String(Math.round(Math.min(1, today.share) * 100))}%`,
                    height: '100%',
                    borderRadius: 3 * fit,
                    backgroundColor: today.done ? meaningColours.good.mark : green.ink,
                  }}
                />
              </View>
            )}
          </View>
        </View>
        {/* The road's room under the words, so that a larger text never runs onto the road. */}
        <View style={{ height: 45 * fit }} />
        <View
          style={[
            styles.handle,
            {
              top: 14 * fit,
              end: 14 * fit,
              width: 28 * fit,
              height: 28 * fit,
              borderRadius: 14 * fit,
              backgroundColor: green.pill,
            },
          ]}
        >
          <Icon
            icon={locked ? Lock : ChevronRight}
            directional={!locked}
            colour={green.ink}
            size={18}
            strokeWidth={2.4}
            testID="door-plan-chevron"
          />
        </View>
      </Pressable>
      <Gone colour={colours.surface} style={{ borderRadius: 24 * fit }} />
    </View>
  );
}

/**
 * The road along the foot of the card, as wide as the card: the learner's
 * car where the plan has come, whole at the start before the first moment,
 * and the finish flag in black and white at its end. Mirrored when the
 * interface reads from right to left, so that the plan runs as it reads.
 */
function PlanRoad({
  width,
  fit,
  share,
  mirrored,
}: {
  width: number;
  fit: number;
  share: number;
  mirrored: boolean;
}) {
  // The road keeps its height and runs as wide as the card: the sheets' units are dp at a fit of 1.
  const wide = width / fit;
  const curve = scaled(road, wide / drawnWidth, 1);
  const at = Math.min(0.94, Math.max(0.1, share));
  const [x, y] = pointOn(curve, at);
  const flag = (320 * wide) / drawnWidth;
  return (
    <Svg
      width={width}
      height={drawnHeight * fit}
      viewBox={`0 0 ${String(wide)} ${String(drawnHeight)}`}
      style={[styles.road, mirrored && styles.mirrored]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Defs>
        <RadialGradient id="planFlagShadow">
          <Stop offset="0" stopColor="#1e2a3b" stopOpacity={0.22} />
          <Stop offset="1" stopColor="#1e2a3b" stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Road
        id="planRoad"
        curve={curve}
        at={at}
        driven={share > 0}
        edge={20}
        inner={15.6}
        dash="6 6"
        dashWidth={1.5}
        shadow={[0.8, 2.4, 0.12]}
      />
      <Ellipse cx={flag} cy="88" rx="7" ry="2" fill="url(#planFlagShadow)" />
      <Flag id="planFlag" x={flag} top={57} bottom={88} scale={1} square={2.5} pole={2} />
      <Car x={x} y={y} angle={angleOn(curve, at)} scale={0.92} colours={sky} />
    </Svg>
  );
}

const styles = StyleSheet.create({
  shadow: {
    backgroundColor: colours.surface,
    boxShadow: '0 1px 2px rgba(30, 42, 59, 0.05), 0 8px 22px rgba(30, 42, 59, 0.07)',
  },
  card: {
    overflow: 'hidden',
    backgroundColor: colours.surface,
  },
  pressed: {
    backgroundColor: colours.pressed,
  },
  road: {
    position: 'absolute',
    bottom: 0,
    start: 0,
  },
  mirrored: {
    transform: [{ scaleX: -1 }],
  },
  name: {
    fontSize: partSizes.lesson,
    fontWeight: '600',
    color: colours.text,
  },
  line: {
    flexShrink: 1,
    fontSize: fontSizes.small,
    color: colours.mutedText,
  },
  today: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
  },
  track: {
    overflow: 'hidden',
    backgroundColor: colours.divider,
  },
  handle: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
