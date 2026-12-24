// Din utveckling on Framsteg (C59, SWR-APP-288, D-200), as curveCard in
// progress.js in docs/06-ux/mockups/src/home draws it: how much the likely
// score has changed, and the score from the first picture to today as one
// curve against the green field from the pass mark up, with the learner's
// exams as rings. It ends today and never shows what may come (D-167).
import { useTranslation } from 'react-i18next';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, Defs, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { dayAndMonth, shortDayAndMonth } from '../dates';
import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { brandColours, colours, meaningColours, pageMargin, partSizes } from '../design/tokens';
import { WhiteCard } from '../design/WhiteCard';
import { useLanguage } from '../i18n/LanguageProvider';

import { curveOf } from './curve';
import { progressLook as look } from './progressLook';
import type { Development } from './progressPage';

/** The height of the chart in dp at a fit of 1, and the room over it for a dot at its top. */
const chart = { height: 132, over: 10 } as const;
/** The padding of a white card, which the chart fills. */
const cardPadding = 16;
/** White round the scores on the chart, so that the curve never runs through their figures. */
const halo = {
  textShadowColor: colours.surface,
  textShadowOffset: { width: 0, height: 0 },
  textShadowRadius: 4,
} as const;

export function DevelopmentCard({
  development,
  passMark,
  scored,
}: {
  development: Development;
  passMark: number;
  scored: number;
}) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const fit = useFit();
  const { firstDay, points, exams, change } = development;
  const first = Math.round(points[0]?.score ?? 0);
  const last = Math.round(points.at(-1)?.score ?? 0);
  const spoken = [
    change === undefined
      ? undefined
      : t('progress.development.spoken', { day: dayAndMonth(firstDay, language), first, last }),
    exams.length === 0
      ? undefined
      : t('progress.development.exams', {
          scores: exams.map(({ score }) => String(Math.round(score))).join(', '),
        }),
  ]
    .filter((text) => text !== undefined)
    .join(' ');
  return (
    <WhiteCard
      title={t('progress.development.title')}
      legend={
        exams.length === 0
          ? undefined
          : { text: t('exam.page.exams'), spoken: t('exam.page.exams'), mark: <ExamDot /> }
      }
      padded
      testID="progress-development"
    >
      <Gain change={change} />
      <View
        accessible={spoken !== ''}
        accessibilityLabel={spoken === '' ? undefined : spoken}
        style={{ marginBottom: 2 * fit }}
        testID="progress-curve"
      >
        <Chart development={development} passMark={passMark} scored={scored} last={last} />
        <View style={[styles.days, { paddingTop: 6 * fit }]}>
          <AppText style={styles.quiet}>
            {change === undefined ? t('plan.week.today') : shortDayAndMonth(firstDay, language)}
          </AppText>
          {change === undefined ? null : (
            <AppText style={styles.quiet}>{t('plan.week.today')}</AppText>
          )}
        </View>
      </View>
    </WhiteCard>
  );
}

/** How much the likely score has changed and since when, or that the curve grows, on the first day. */
function Gain({ change }: { change: Development['change'] }) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const fit = useFit();
  const place = { marginTop: -6 * fit };
  if (change === undefined) {
    return (
      <AppText style={[styles.gain, place]} testID="progress-gain">
        {t('progress.development.grows')}
      </AppText>
    );
  }
  const { since, score } = change;
  const day = since === 'window' ? undefined : dayAndMonth(since.day, language);
  if (score === 0) {
    return (
      <AppText style={[styles.gain, place]} testID="progress-gain">
        {day === undefined
          ? t('progress.development.sameWindow')
          : t('progress.development.sameDay', { day })}
      </AppText>
    );
  }
  return (
    <AppText style={[styles.gain, place]} testID="progress-gain">
      <AppText style={[styles.gain, styles.strong, score > 0 && styles.more]}>
        {t(score > 0 ? 'progress.development.up' : 'progress.development.down', {
          count: Math.abs(score),
        })}
      </AppText>{' '}
      {day === undefined
        ? t('progress.development.sinceWindow')
        : t('progress.development.sinceDay', { day })}
    </AppText>
  );
}

/** An exam on the curve, in the legend of the card. */
function ExamDot() {
  const size = 11 * useFit();
  return (
    <Svg width={size} height={size} viewBox="0 0 11 11">
      <Circle cx={5.5} cy={5.5} r={4.4} fill="#ffffff" stroke={look.ink} strokeWidth={2.2} />
    </Svg>
  );
}

/** The curve with its field, its exams and its first and last scores. Screen readers hear it in one sentence. */
function Chart({
  development: { points, exams },
  passMark,
  scored,
  last,
}: {
  development: Development;
  passMark: number;
  scored: number;
  last: number;
}) {
  const { t } = useTranslation();
  const { direction } = useLanguage();
  const fit = useFit();
  const { width: window } = useWindowDimensions();
  const width = window - 2 * (pageMargin + cardPadding) * fit;
  const height = chart.height * fit;
  const over = chart.over * fit;
  const mirrored = direction === 'rtl';
  const curve = curveOf({
    points,
    exams,
    passMark,
    scored,
    width,
    height,
    fit,
    mirrored,
  });
  const side = (x: number) => (mirrored ? width - x : x);
  const one = points.length === 1;
  const [lastX, lastY] = curve.last;
  const [firstX] = curve.first;
  /** A score over its dot or under it, whose place counts from the top of the chart. */
  const placeOf = (score: { over: boolean; at: number }) =>
    score.over ? { bottom: height - score.at } : { top: over + score.at };
  // The last score stands in a box round its dot, in the middle of it or beside it.
  const box = 48 * fit;
  return (
    <View
      style={{ height: height + over }}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Svg width={width} height={height + over} style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id="developmentArea" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={brandColours.wave} stopOpacity={0.36} />
            <Stop offset="1" stopColor={brandColours.wave} stopOpacity={0} />
          </LinearGradient>
        </Defs>
        <G transform={`translate(0 ${String(over)})`}>
          <Rect width={width} height={curve.pass} rx={10 * fit} fill={look.passField} />
          <Path
            d={`M0 ${String(height)}H${String(width)}`}
            stroke={colours.divider}
            strokeWidth={fit}
          />
          {curve.area === undefined ? null : <Path d={curve.area} fill="url(#developmentArea)" />}
          {curve.line === undefined ? null : (
            <Path
              d={curve.line}
              fill="none"
              stroke={look.mark}
              strokeWidth={3 * fit}
              strokeLinecap="round"
              strokeLinejoin="round"
              testID="progress-curve-line"
            />
          )}
          {curve.exams.map(([x, y], index) => (
            <Circle
              key={index}
              cx={side(x)}
              cy={y}
              r={4.6 * fit}
              fill="#ffffff"
              stroke={look.ink}
              strokeWidth={2.2 * fit}
              testID="progress-curve-exam"
            />
          ))}
          <Circle cx={side(lastX)} cy={lastY} r={8 * fit} fill="#ffffff" />
          <Circle cx={side(lastX)} cy={lastY} r={6 * fit} fill={look.mark} />
        </G>
      </Svg>
      <AppText
        style={[
          styles.pass,
          { start: 10 * fit },
          curve.passAtFoot ? { bottom: height - curve.pass + 5 * fit } : { top: over + 5 * fit },
        ]}
      >
        {t('progress.development.passFrom', { passMark })}
      </AppText>
      {one ? null : (
        <AppText style={[styles.first, { start: firstX - 4 * fit }, placeOf(curve.firstScore)]}>
          {String(Math.round(points[0]?.score ?? 0))}
        </AppText>
      )}
      <AppText
        style={[
          styles.last,
          one
            ? { start: lastX + 14 * fit, top: over + lastY - 12 * fit }
            : {
                start: Math.min(lastX, width - 11 * fit) - box / 2,
                width: box,
                textAlign: 'center',
                ...placeOf(curve.lastScore),
              },
        ]}
        testID="progress-curve-last"
      >
        {String(last)}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  gain: {
    fontSize: partSizes.moment,
    lineHeight: 22,
  },
  strong: {
    fontWeight: '600',
  },
  more: {
    color: meaningColours.good.ink,
  },
  days: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  quiet: {
    color: colours.mutedText,
    fontSize: partSizes.source,
  },
  pass: {
    position: 'absolute',
    color: meaningColours.good.ink,
    fontSize: partSizes.source,
    fontWeight: '600',
  },
  first: {
    position: 'absolute',
    color: colours.mutedText,
    fontSize: partSizes.source,
    lineHeight: 17,
    ...halo,
  },
  last: {
    position: 'absolute',
    fontSize: partSizes.lesson,
    lineHeight: 22,
    fontWeight: '600',
    ...halo,
  },
});
