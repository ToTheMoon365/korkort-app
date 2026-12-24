import { readinessMinimumAnswered, readinessMinimumPerArea } from '@teoriproffs/core';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { AppText } from '../design/AppText';
import { Button } from '../design/Button';
import { spacing } from '../design/tokens';

import { percentOf, type ProgressSummary } from './summary';
import { AreaBar, inPackageOrder, PassLine, TestAreaName, type TestAreas } from './TestArea';

interface ReadinessViewProps {
  summary: ProgressSummary;
  testAreas: TestAreas;
  /**
   * Opens the page Premium, for a learner with the free version, whose
   * questions are too few for the estimate.
   */
  onPremium?: () => void;
}

/**
 * The learner's chance to pass, with the expected share of correct answers
 * in each test area next to it (SWR-APP-031, SWR-APP-032), on a bar against
 * the pass mark (SWR-APP-212). Until the learner has answered enough
 * questions, it shows how many more answers the estimate needs instead
 * (SWR-APP-033), or that premium shows it (SWR-APP-266).
 */
export function ReadinessView({ summary, testAreas, onPremium }: ReadinessViewProps) {
  const { t } = useTranslation();
  const { readiness, data } = summary;
  return (
    <View style={styles.section}>
      <AppText accessibilityRole="header" style={styles.heading}>
        {t('progress.readiness')}
      </AppText>
      {readiness === undefined && onPremium !== undefined ? (
        <View style={styles.section} testID="readiness-premium">
          <AppText>{t('progress.withPremium')}</AppText>
          <Button
            variant="secondary"
            label={t('lock.seePremium')}
            onPress={onPremium}
            testID="readiness-see-premium"
          />
        </View>
      ) : readiness === undefined ? (
        <View style={styles.section} testID="readiness-needed">
          <AppText>{t('progress.needed', { count: data.needed })}</AppText>
          <AppText variant="muted">
            {t('progress.neededRule', {
              total: readinessMinimumAnswered,
              perArea: readinessMinimumPerArea,
            })}
          </AppText>
        </View>
      ) : (
        <View style={styles.section} testID="readiness-estimate">
          <AppText variant="display" testID="readiness-probability">
            {t('progress.probability', { percent: percentOf(readiness.probability) })}
          </AppText>
          <AppText variant="muted">{t('progress.estimateNote')}</AppText>
          <AppText accessibilityRole="header" style={styles.heading}>
            {t('progress.expectedPerArea')}
          </AppText>
          <PassLine pass={summary.pass} testID="pass-line-expected" />
          {inPackageOrder(readiness.areas, testAreas).map((area) => (
            <View key={area.testArea} style={styles.area} testID={`expected-${area.testArea}`}>
              <TestAreaName id={area.testArea} testAreas={testAreas} />
              <AppText variant="muted">
                {t('progress.expectedShare', { percent: percentOf(area.expectedShare) })}
              </AppText>
              <AreaBar share={area.expectedShare} pass={summary.pass} />
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: spacing.s,
  },
  heading: {
    fontWeight: '600',
    marginTop: spacing.s,
  },
  area: {
    gap: spacing.xs,
  },
});
