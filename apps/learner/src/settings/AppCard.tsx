import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet } from 'react-native';
import { Path } from 'react-native-svg';

import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { colours } from '../design/tokens';
import { Hairline, WhiteCard } from '../design/WhiteCard';
import { CornerMark } from '../home/Marked';
import { useUpdates } from '../updates/UpdatesProvider';
import { useVersionCheck } from '../updates/useVersionCheck';
import { appVersion } from '../updates/version';

import { AppDrawing, rowArt, TourDrawing } from './RowDrawings';
import { SettingRow } from './SettingRow';
import { VersionSheet } from './VersionSheet';

/**
 * Appen in the settings (S24): its version, with a mark when there is a newer
 * one (SWR-APP-322), and the welcome tour again (SWR-APP-320).
 */
export function AppCard() {
  const { t } = useTranslation();
  const router = useRouter();
  const fit = useFit();
  const { newer } = useUpdates();
  const { says, look, get } = useVersionCheck();
  const [open, setOpen] = useState(false);
  return (
    <>
      <WhiteCard title={t('settings.app')} testID="settings-app">
        <SettingRow
          art={<AppDrawing size={rowArt * fit} />}
          mark={
            newer ? (
              <CornerMark size={rowArt * fit} fill={colours.accent}>
                <Path
                  d="M12 7v9.2M8 12.6l4 4 4-4"
                  fill="none"
                  stroke={colours.surface}
                  strokeWidth={2.4}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </CornerMark>
            ) : null
          }
          name={t('updates.version', { version: appVersion })}
          line={
            newer ? (
              <AppText style={styles.newer} numberOfLines={1}>
                {t('updates.newer')}
              </AppText>
            ) : (
              t('updates.latest')
            )
          }
          spoken={t('updates.newer')}
          onPress={() => {
            look();
            setOpen(true);
          }}
          testID="settings-version"
        />
        <Hairline />
        <SettingRow
          art={<TourDrawing size={rowArt * fit} />}
          name={t('settings.tour')}
          line={t('settings.tourHint')}
          onPress={() => {
            router.push('/tour');
          }}
          testID="settings-tour"
        />
      </WhiteCard>
      <VersionSheet
        open={open}
        onClose={() => {
          setOpen(false);
        }}
        says={says}
        onLook={look}
        onGet={get}
      />
    </>
  );
}

const styles = StyleSheet.create({
  newer: {
    color: colours.accent,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600',
  },
});
