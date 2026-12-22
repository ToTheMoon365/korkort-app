// Här står du (C44, D-172): the first result, once, after the 20th answer
// (SWR-APP-182), as a sheet over Home: the likely score as one big number with
// the points it is out of, a track with its range, the learner's dot and the
// pass mark, the expected share of right answers of each test area against
// the pass mark, the number of rules that the learner answers unevenly, the
// daily goal, and Fortsätt, which leads to Home with the plan's next step.
import { useTranslation } from 'react-i18next';
import { StyleSheet, View, type DimensionValue } from 'react-native';

import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { Sheet } from '../design/Sheet';
import { colours, fontSizes, partSizes } from '../design/tokens';
import { meaningLooks } from '../plan/Flag';

/** The range of the likely score, in a soft orange, as the sheet draws it. */
const rangeColour = '#f2d4a6';

interface FirstResultProps {
  open: boolean;
  /** Closes the sheet, with Fortsätt, a tap on the dimmed screen or Back. */
  onClose: () => void;
  /** The answers after which the first result comes. */
  answers: number;
  score: { expected: number; low: number; high: number; scored: number; passMark: number };
  /** The expected share of right answers of each test area, from 0 to 1, in the format's order. */
  areas: readonly { id: string; name: string; share: number }[];
  /** The rules that the learner answers unevenly. */
  uneven: number;
  /** The daily goal in minutes. */
  goal: number;
}

/** Här står du, the first result in a sheet (C44). */
export function FirstResult({
  open,
  onClose,
  answers,
  score,
  areas,
  uneven,
  goal,
}: FirstResultProps) {
  const { t } = useTranslation();
  const fit = useFit();
  const { expected, low, high, scored, passMark } = score;
  const at = (points: number): DimensionValue =>
    `${String(Math.min(100, Math.max(0, (points / scored) * 100)))}%`;
  const pass = passMark / scored;
  const passPercent = Math.round(pass * 100);
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={t('home.first.title')}
      action={{
        label: t('home.first.continue'),
        onPress: onClose,
        testID: 'first-result-continue',
      }}
      testID="first-result"
    >
      <AppText style={[styles.intro, { marginTop: 6 * fit }]}>
        {t('home.first.intro', { answers })}
      </AppText>
      <View
        style={{ marginTop: 14 * fit }}
        accessible
        accessibilityLabel={t('home.scoreSpoken', { score: expected, scored, low, high, passMark })}
        testID="first-result-score"
      >
        <View style={[styles.score, { gap: 8 * fit }]}>
          <AppText style={styles.scoreValue}>{expected}</AppText>
          <AppText style={styles.scoreOf}>{t('home.scoreOf', { scored })}</AppText>
        </View>
        <View
          style={[styles.range, { height: 10 * fit, borderRadius: 5 * fit, marginTop: 10 * fit }]}
        >
          <View
            style={[
              styles.band,
              {
                start: at(low),
                width: `${String(Math.max(0, ((high - low) / scored) * 100))}%`,
                borderRadius: 5 * fit,
              },
            ]}
          />
          <View
            style={[
              styles.dot,
              {
                start: at(expected),
                top: -3 * fit,
                width: 16 * fit,
                height: 16 * fit,
                marginStart: -8 * fit,
                borderRadius: 8 * fit,
                borderWidth: 3 * fit,
              },
            ]}
          />
          <View
            style={[
              styles.mark,
              {
                start: at(passMark),
                top: -5 * fit,
                width: 3 * fit,
                height: 20 * fit,
                marginStart: -1.5 * fit,
                borderRadius: 2 * fit,
              },
            ]}
          />
        </View>
        <View style={[styles.legend, { marginTop: 6 * fit, gap: 12 * fit }]}>
          <AppText style={styles.legendText}>{t('home.first.range', { low, high })}</AppText>
          <AppText style={styles.legendText}>{t('home.first.passMark', { passMark })}</AppText>
        </View>
      </View>
      <AppText style={[styles.head, { marginTop: 18 * fit }]}>{t('home.first.areas')}</AppText>
      <View style={{ marginTop: 4 * fit }}>
        {areas.map((area) => {
          const percent = Math.round(area.share * 100);
          const look = area.share >= pass ? meaningLooks.good : meaningLooks.gap;
          return (
            <View
              key={area.id}
              style={{ marginTop: 8 * fit }}
              accessible
              accessibilityLabel={t('home.first.areaSpoken', {
                area: area.name,
                percent,
                pass: passPercent,
              })}
              testID={`first-result-area-${area.id}`}
            >
              <View style={[styles.areaName, { gap: 12 * fit }]}>
                <AppText style={styles.areaText}>{area.name}</AppText>
                <AppText style={styles.areaPercent}>{t('home.first.percent', { percent })}</AppText>
              </View>
              <View
                style={[styles.bar, { height: 6 * fit, borderRadius: 3 * fit, marginTop: 4 * fit }]}
              >
                <View
                  style={{
                    width: `${String(Math.min(100, Math.max(0, percent)))}%`,
                    height: '100%',
                    borderRadius: 3 * fit,
                    backgroundColor: look.mark,
                  }}
                />
                <View
                  style={[
                    styles.pass,
                    {
                      start: `${String(passPercent)}%`,
                      top: -3 * fit,
                      width: 2 * fit,
                      height: 12 * fit,
                      marginStart: -1 * fit,
                    },
                  ]}
                />
              </View>
            </View>
          );
        })}
      </View>
      <View
        style={[
          styles.facts,
          {
            marginTop: 14 * fit,
            borderRadius: 16 * fit,
            paddingHorizontal: 14 * fit,
            paddingVertical: 2 * fit,
          },
        ]}
      >
        {(
          [
            [t('home.first.uneven'), String(uneven), 'first-result-uneven'],
            [
              t('home.first.goal'),
              t('home.first.goalValue', { minutes: goal }),
              'first-result-goal',
            ],
          ] as const
        ).map(([name, value, testID], index) => (
          <View
            key={testID}
            style={[styles.fact, { minHeight: 44 * fit, gap: 12 * fit }, index > 0 && styles.line]}
            accessible
            accessibilityLabel={`${name}, ${value}`}
            testID={testID}
          >
            <AppText style={styles.factName}>{name}</AppText>
            <AppText style={styles.factValue}>{value}</AppText>
          </View>
        ))}
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  intro: {
    fontSize: fontSizes.body,
    color: colours.text,
  },
  score: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  scoreValue: {
    fontSize: partSizes.score,
    fontWeight: '600',
    color: colours.text,
  },
  scoreOf: {
    fontSize: 18,
    color: colours.mutedText,
  },
  range: {
    backgroundColor: colours.divider,
  },
  band: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    backgroundColor: rangeColour,
  },
  dot: {
    position: 'absolute',
    backgroundColor: colours.text,
    borderColor: colours.surface,
  },
  mark: {
    position: 'absolute',
    backgroundColor: colours.text,
  },
  legend: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  legendText: {
    flexShrink: 1,
    fontSize: partSizes.source,
    color: colours.mutedText,
  },
  head: {
    fontSize: partSizes.moment,
    fontWeight: '600',
    color: colours.text,
  },
  areaName: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  areaText: {
    flexShrink: 1,
    fontSize: fontSizes.small,
    color: colours.mutedText,
  },
  areaPercent: {
    fontSize: fontSizes.small,
    fontWeight: '600',
    color: colours.text,
  },
  bar: {
    backgroundColor: colours.divider,
  },
  pass: {
    position: 'absolute',
    backgroundColor: colours.text,
    opacity: 0.55,
  },
  facts: {
    overflow: 'hidden',
    backgroundColor: colours.surface,
  },
  fact: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  line: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colours.divider,
  },
  factName: {
    flexShrink: 1,
    fontSize: partSizes.moment,
    color: colours.mutedText,
  },
  factValue: {
    fontSize: partSizes.moment,
    fontWeight: '600',
    color: colours.text,
  },
});
