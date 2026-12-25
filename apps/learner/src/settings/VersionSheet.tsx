import WifiOff from 'lucide-react-native/icons/wifi-off';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';

import { dateOf } from '../dates';
import { AppText } from '../design/AppText';
import { FactGround, Facts, factStyles } from '../design/Facts';
import { useFit } from '../design/fit';
import { Icon } from '../design/Icon';
import { Pressable } from '../design/Pressable';
import { Sheet } from '../design/Sheet';
import { Switch } from '../design/Switch';
import { colours } from '../design/tokens';
import { VerdictMark } from '../exam/VerdictMark';
import { Marked } from '../home/Marked';
import { useLanguage } from '../i18n/LanguageProvider';
import { lastDayWords } from '../purchase/wayWords';
import { readUpdateMode, writeUpdateMode } from '../updates/mode';
import { useUpdates } from '../updates/UpdatesProvider';
import type { VersionSays } from '../updates/useVersionCheck';
import { appVersion } from '../updates/version';

import { AppDrawing } from './RowDrawings';

/** The words of each answer, in the same place. */
const words = {
  asking: 'updates.asking',
  latest: 'updates.isLatest',
  newer: 'updates.isNewer',
  getting: 'updates.getting',
  offline: 'updates.offline',
} as const satisfies Record<VersionSays, string>;

/** The drawing, the rows and the mark at the start of the first row, in dp at a fit of 1. */
const artSize = 56;
const rowHeight = 56;
const markSize = 20;

/**
 * The version of the app in the settings (S24): when it was last updated, what
 * the update server says now (SWR-APP-321), the way to the other version
 * (SWR-APP-322), and whether the app updates itself (SWR-APP-146). Whatever
 * the answer is, everything stands in the same place.
 */
export function VersionSheet({
  open,
  onClose,
  says,
  onLook,
  onGet,
}: {
  open: boolean;
  onClose: () => void;
  says: VersionSays;
  /** Asks the update server again. */
  onLook: () => void;
  /** Gets the other version, and starts the app again with it. */
  onGet: () => void;
}) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const fit = useFit();
  const { updatedAt, later } = useUpdates();
  const [automatic, setAutomatic] = useState(() => readUpdateMode() === 'automatic');
  const newer = says === 'newer' || says === 'getting';
  /** Closes the sheet with an answer to the other version: not now, as on Home. */
  const notNow = () => {
    later();
    onClose();
  };
  const [action, quiet] = (
    {
      asking: [{ label: t('settings.done'), onPress: onClose }, undefined],
      latest: [
        { label: t('settings.done'), onPress: onClose },
        { label: t('updates.again'), onPress: onLook },
      ],
      newer: [
        { label: t('updates.updateNow'), onPress: onGet },
        { label: t('updates.later'), onPress: notNow },
      ],
      getting: [{ label: t('updates.updateNow'), onPress: onGet, disabled: true }, undefined],
      offline: [
        { label: t('updates.retry'), onPress: onLook },
        { label: t('updates.close'), onPress: notNow },
      ],
    } as const
  )[says];
  const about = newer
    ? t('updates.restarts')
    : updatedAt === undefined
      ? undefined
      : t('updates.updated', { date: lastDayWords(dateOf(updatedAt), language) });
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={t('updates.version', { version: appVersion })}
      {...(about === undefined ? {} : { line: about })}
      art={
        <Marked size={artSize * fit}>
          <AppDrawing size={artSize * fit} />
        </Marked>
      }
      action={{ ...action, testID: 'version-action' }}
      {...(quiet === undefined ? {} : { quiet: { ...quiet, testID: 'version-other' } })}
      testID="version-sheet"
    >
      <Facts testID="version-facts">
        <View
          accessible
          accessibilityLiveRegion="polite"
          style={[styles.says, { minHeight: rowHeight * fit, gap: 10 * fit }]}
          testID={`version-${says}`}
        >
          <SaysMark says={says} />
          <AppText style={styles.saysText}>{t(words[says])}</AppText>
        </View>
        <Pressable
          accessibilityRole="switch"
          accessibilityState={{ checked: automatic }}
          onPress={() => {
            writeUpdateMode(automatic ? 'ask' : 'automatic');
            setAutomatic(!automatic);
          }}
          style={[factStyles.row, factStyles.line, { minHeight: rowHeight * fit, gap: 12 * fit }]}
          testID="version-automatic"
        >
          {({ pressed }) => (
            <>
              <FactGround pressed={pressed} />
              <AppText style={styles.automatic}>{t('updates.automatic')}</AppText>
              <Switch on={automatic} />
            </>
          )}
        </Pressable>
      </Facts>
    </Sheet>
  );
}

/** The mark beside what the app knows of its version. */
function SaysMark({ says }: { says: VersionSays }) {
  const fit = useFit();
  switch (says) {
    case 'asking':
    case 'getting':
      return <Turning />;
    case 'latest':
      return <VerdictMark passed size={markSize} />;
    case 'newer':
      return (
        <Svg width={markSize * fit} height={markSize * fit} viewBox="0 0 24 24">
          <Circle cx={12} cy={12} r={12} fill={colours.accent} />
          <Path
            d="M12 6.6v10M7.6 12.4l4.4 4.4 4.4-4.4"
            fill="none"
            stroke={colours.onAccent}
            strokeWidth={2.4}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </Svg>
      );
    case 'offline':
      return <Icon icon={WifiOff} colour={colours.mutedText} size={markSize} strokeWidth={2.2} />;
  }
}

/** A quarter of a ring that turns while the app waits. With reduced motion it stands still. */
function Turning() {
  const fit = useFit();
  const turn = useSharedValue(0);
  useEffect(() => {
    turn.set(withRepeat(withTiming(1, { duration: 900, easing: Easing.linear }), -1));
  }, [turn]);
  const turned = useAnimatedStyle(() => ({
    transform: [{ rotate: `${String(turn.get() * 360)}deg` }],
  }));
  return (
    <Animated.View
      style={turned}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Svg width={markSize * fit} height={markSize * fit} viewBox="0 0 24 24">
        <Circle cx={12} cy={12} r={9} fill="none" stroke="#c9dcf2" strokeWidth={3} />
        <Path
          d="M12 3a9 9 0 0 1 9 9"
          fill="none"
          stroke={colours.accent}
          strokeWidth={3}
          strokeLinecap="round"
        />
      </Svg>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  says: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  saysText: {
    flexShrink: 1,
    fontWeight: '600',
  },
  automatic: {
    flexShrink: 1,
  },
});
