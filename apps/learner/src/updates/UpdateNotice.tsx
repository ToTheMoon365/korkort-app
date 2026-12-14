import CircleAlert from 'lucide-react-native/icons/circle-alert';
import Download from 'lucide-react-native/icons/download';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { AppText } from '../design/AppText';
import { Button } from '../design/Button';
import { Icon } from '../design/Icon';
import { colours, radii, spacing } from '../design/tokens';

import { useUpdates, type UpdateState } from './UpdatesProvider';

/**
 * The offer of a new version on the start screen (C25 on S01), at each start
 * until the learner updates (SWR-APP-147). The app downloads the version
 * only when the learner presses Update now (SWR-APP-148).
 */
export function UpdateNotice() {
  const { state, update, later } = useUpdates();
  return <UpdateNoticeView state={state} onUpdate={update} onLater={later} />;
}

interface UpdateNoticeViewProps {
  state: UpdateState;
  onUpdate: () => void;
  onLater: () => void;
}

/** How the offer looks in each state, also in the screen gallery of the development build. */
export function UpdateNoticeView({ state, onUpdate, onLater }: UpdateNoticeViewProps) {
  const { t } = useTranslation();
  if (state === 'none') return null;
  const failed = state === 'failed';
  const message =
    state === 'downloading'
      ? t('updates.downloading')
      : failed
        ? t('updates.failed')
        : t('updates.available');
  return (
    <View style={[styles.notice, failed && styles.failed]} testID="update-notice">
      <View style={styles.message}>
        <Icon
          icon={failed ? CircleAlert : Download}
          colour={failed ? colours.incorrect : colours.onSelected}
        />
        <AppText accessibilityLiveRegion="polite" style={styles.text}>
          {message}
        </AppText>
      </View>
      {state !== 'downloading' && (
        <View style={styles.actions}>
          <Button label={t('updates.updateNow')} onPress={onUpdate} testID="update-now" />
          <Button
            variant="quiet"
            label={t('updates.later')}
            onPress={onLater}
            testID="update-later"
          />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  notice: {
    gap: spacing.m,
    padding: spacing.m,
    borderRadius: radii.panel,
    borderCurve: 'continuous',
    backgroundColor: colours.selected,
  },
  failed: {
    backgroundColor: colours.incorrectBackground,
  },
  message: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  text: {
    flex: 1,
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.s,
  },
});
