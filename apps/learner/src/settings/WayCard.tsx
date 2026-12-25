import type { InstalledRelease } from '@teoriproffs/local-store';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { lastDayOf } from '../access/access';
import { useAccess } from '../access/useAccess';
import { useFit } from '../design/fit';
import { WhiteCard } from '../design/WhiteCard';
import { useLanguage } from '../i18n/LanguageProvider';
import { useWaitingPurchase } from '../purchase/waitingPurchase';
import { WayDrawing } from '../purchase/WayDrawing';
import { useEntitlements } from '../sync/SyncProvider';
import { useToday } from '../today';

import { rowArt } from './RowDrawings';
import { SettingRow } from './SettingRow';
import { wayLine } from './settingsWords';

/**
 * The first card of the settings (S24): whether the learner has the free
 * version or Hela vägen (SWR-APP-348) and its last day (SWR-APP-107). The row
 * opens the page of Hela vägen (S28).
 */
export function WayCard({ release }: { release: InstalledRelease }) {
  const { t } = useTranslation();
  const router = useRouter();
  const { language } = useLanguage();
  const fit = useFit();
  const today = useToday();
  const granted = useAccess() === 'granted';
  const entitlements = useEntitlements();
  const lastDay = granted ? lastDayOf(entitlements, release.package) : undefined;
  const waits = useWaitingPurchase(release.package, lastDay) !== undefined;
  return (
    <WhiteCard testID="settings-way">
      <SettingRow
        art={<WayDrawing size={rowArt * fit} open={granted} />}
        name={t(granted ? 'settings.way.yours' : 'freeVersion.account')}
        line={wayLine(t, language, { lastDay, waits, today })}
        onPress={() => {
          router.push('/purchase');
        }}
        testID="settings-whole-way"
      />
    </WhiteCard>
  );
}
