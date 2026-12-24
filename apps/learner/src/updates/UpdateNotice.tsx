import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { AppText } from '../design/AppText';
import { Button } from '../design/Button';
import { colours, radius, spacing } from '../design/tokens';

import { useUpdates } from './UpdatesProvider';

/**
 * The offer of a new version on the start screen (C25 on S01), at each start
 * until the learner updates (SWR-APP-147). The app downloads the version
 * only when the learner presses Update now (SWR-APP-148).
 *
 * @param over What lies over the offer while the start screen gives way to Framsteg.
 */
export function UpdateNotice({ over }: { over?: ReactNode }) {
  const { t } = useTranslation();
  const { state, update, later } = useUpdates();
  if (state === 'none') return null;
  const message =
    state === 'downloading'
      ? t('updates.downloading')
      : state === 'failed'
        ? t('updates.failed')
        : t('updates.available');
  return (
    <View style={styles.notice} testID="update-notice">
      <AppText accessibilityLiveRegion="polite">{message}</AppText>
      {state !== 'downloading' && (
        <>
          <Button label={t('updates.updateNow')} onPress={update} testID="update-now" />
          <Button
            variant="secondary"
            label={t('updates.later')}
            onPress={later}
            testID="update-later"
          />
        </>
      )}
      {over}
    </View>
  );
}

const styles = StyleSheet.create({
  notice: {
    gap: spacing.m,
    padding: spacing.m,
    borderRadius: radius,
    borderWidth: 1,
    borderColor: colours.divider,
  },
});
