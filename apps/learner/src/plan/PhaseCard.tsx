// The phase of Din plan (S32, SWR-APP-192), as phaseCard in plan.js draws it:
// on the plan's green with the wave's contour lines behind it, which of the
// five phases, what the learner does in it, and the way through the five,
// the phases done in the plan's green and the phase of now filled as far as
// the learner has come in it.
import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import Svg, {
  Defs,
  LinearGradient,
  Mask,
  Path,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';

import { AppText } from '../design/AppText';
import { contours } from '../design/contours';
import { useFit } from '../design/fit';
import { colours } from '../design/tokens';
import { mixColours, type PartColours } from '../home/parts';
import { useLanguage } from '../i18n/LanguageProvider';

import { phases } from './planView';

/** The texts of each phase, in the order of `phases`. */
const phaseKeys = ['start', 'moments', 'training', 'form', 'day'] as const;
/** The least fill of the phase of now, so that a phase just begun still shows where the learner is. */
const leastFill = 0.08;

export function PhaseCard({
  index,
  share,
  green,
}: {
  index: number;
  share: number;
  green: PartColours;
}) {
  const { t } = useTranslation();
  const { direction } = useLanguage();
  const fit = useFit();
  const id = `phase${useId().replace(/[^a-zA-Z0-9]/gu, '')}`;
  const [size, setSize] = useState({ width: 0, height: 0 });
  const key = phaseKeys[index] ?? 'start';
  const top = mixColours(green.tint, '#ffffff', 0.35);
  const foot = mixColours(green.tint, green.pill, 0.6);
  return (
    <View
      style={[
        styles.card,
        {
          marginTop: 16 * fit,
          borderRadius: 24 * fit,
          paddingTop: 16 * fit,
          paddingHorizontal: 16 * fit,
          paddingBottom: 18 * fit,
        },
      ]}
      onLayout={(event) => {
        const { width, height } = event.nativeEvent.layout;
        setSize({ width, height });
      }}
      testID="plan-phase"
    >
      {size.width > 0 ? (
        <Svg
          width={size.width}
          height={size.height}
          style={StyleSheet.absoluteFill}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          pointerEvents="none"
        >
          <Defs>
            <LinearGradient id={`${id}g`} x1="0.32" y1="0" x2="0.68" y2="1">
              <Stop offset="0" stopColor={top} />
              <Stop offset="1" stopColor={foot} />
            </LinearGradient>
          </Defs>
          <Rect width={size.width} height={size.height} fill={`url(#${id}g)`} />
        </Svg>
      ) : null}
      {/* The contour lines lie at the top of the end side, clear at its corner and fading towards the words. */}
      <Svg
        width={353 * fit}
        height={150 * fit}
        viewBox="20 60 353 150"
        preserveAspectRatio="xMaxYMin slice"
        style={[styles.lines, direction === 'rtl' ? styles.mirrored : null]}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        pointerEvents="none"
      >
        <Defs>
          <RadialGradient id={`${id}f`} cx="373" cy="210" r="300" gradientUnits="userSpaceOnUse">
            <Stop offset="0" stopColor="#ffffff" stopOpacity={1} />
            <Stop offset="0.45" stopColor="#ffffff" stopOpacity={0.7} />
            <Stop offset="1" stopColor="#ffffff" stopOpacity={0} />
          </RadialGradient>
          <Mask id={`${id}m`}>
            <Rect transform="translate(20 60)" width="353" height="150" fill={`url(#${id}f)`} />
          </Mask>
        </Defs>
        <Path
          d={contours}
          fill="none"
          stroke={mixColours(green.pill, green.line, 0.4)}
          strokeWidth={1.2}
          mask={`url(#${id}m)`}
        />
      </Svg>
      <View style={[styles.head, { gap: 12 * fit }]}>
        <AppText style={styles.name} accessibilityRole="header">
          {t(`plan.phases.${key}.name`)}
        </AppText>
        <AppText style={[styles.count, { color: green.ink }]}>
          {t('plan.phase.count', { number: index + 1, total: phases.length })}
        </AppText>
      </View>
      <AppText style={[styles.what, { marginTop: 2 * fit }]}>
        {t(`plan.phases.${key}.what`)}
      </AppText>
      <View
        style={[styles.track, { gap: 5 * fit, marginTop: 14 * fit }]}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        {phases.map((phase, at) => (
          <View
            key={phase}
            style={[styles.piece, { height: 7 * fit, borderRadius: 4 * fit }]}
            testID={`plan-phase-${String(at)}`}
          >
            {at <= index ? (
              <View
                style={[
                  styles.fill,
                  {
                    width: `${String(at < index ? 100 : Math.max(leastFill, share) * 100)}%`,
                    borderRadius: 4 * fit,
                    backgroundColor: green.line,
                  },
                ]}
              />
            ) : null}
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    overflow: 'hidden',
    backgroundColor: colours.surface,
    boxShadow: '0 1px 2px rgba(30, 42, 59, 0.04)',
  },
  lines: {
    position: 'absolute',
    top: 0,
    end: 0,
  },
  mirrored: {
    transform: [{ scaleX: -1 }],
  },
  head: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
  },
  name: {
    flexShrink: 1,
    fontSize: 20,
    fontWeight: '600',
    color: colours.text,
  },
  count: {
    fontSize: 14,
    fontWeight: '600',
  },
  what: {
    fontSize: 15,
    color: colours.text,
  },
  track: {
    flexDirection: 'row',
  },
  piece: {
    flex: 1,
    overflow: 'hidden',
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
  },
  fill: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    start: 0,
  },
});
