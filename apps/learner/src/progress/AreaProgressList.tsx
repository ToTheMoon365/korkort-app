import type { AreaProgress } from '@teoriproffs/core';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { AppText } from '../design/AppText';
import { spacing } from '../design/tokens';

import { percentOf } from './summary';
import { AreaBar, inPackageOrder, PassLine, TestAreaName, type TestAreas } from './TestArea';

interface AreaProgressListProps {
  areas: readonly AreaProgress[];
  testAreas: TestAreas;
  /** The pass mark's share of the scored questions, from 0 to 1 (SWR-APP-212). */
  pass: number;
}

/**
 * For each test area: the questions answered, the share whose latest answer
 * was correct on a bar against the pass mark (SWR-APP-212), and the change in
 * that share since 30 days earlier (SWR-APP-034).
 */
export function AreaProgressList({ areas, testAreas, pass }: AreaProgressListProps) {
  const { t } = useTranslation();
  return (
    <View style={styles.section}>
      <AppText accessibilityRole="header" style={styles.heading}>
        {t('progress.perArea')}
      </AppText>
      <PassLine pass={pass} testID="pass-line-progress" />
      {inPackageOrder(areas, testAreas).map((area) => (
        <View key={area.testArea} style={styles.area} testID={`progress-${area.testArea}`}>
          <TestAreaName id={area.testArea} testAreas={testAreas} />
          {area.shareCorrect === undefined ? (
            <AppText variant="muted">{t('progress.noAnswers')}</AppText>
          ) : (
            <>
              <AppText variant="muted">{t('progress.answered', { count: area.answered })}</AppText>
              <AppText variant="muted">
                {t('progress.shareCorrect', { percent: percentOf(area.shareCorrect) })}
              </AppText>
              <AreaBar share={area.shareCorrect} pass={pass} />
              {area.change !== undefined && <Change change={area.change} />}
            </>
          )}
        </View>
      ))}
    </View>
  );
}

/** The change in the share of correct answers in percentage points. */
function Change({ change }: { change: number }) {
  const { t } = useTranslation();
  const points = Math.abs(percentOf(change));
  const text =
    points === 0
      ? t('progress.changeNone')
      : t(change > 0 ? 'progress.changeUp' : 'progress.changeDown', { count: points });
  return <AppText variant="muted">{text}</AppText>;
}

const styles = StyleSheet.create({
  section: {
    gap: spacing.m,
  },
  heading: {
    fontWeight: '600',
    marginTop: spacing.s,
  },
  area: {
    gap: spacing.xs,
  },
});
