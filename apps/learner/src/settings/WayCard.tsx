import type { InstalledRelease } from '@teoriproffs/local-store';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { endedOn, lastDayOf } from '../access/access';
import { useAccess } from '../access/useAccess';
import { useAccount } from '../account/AccountProvider';
import { useFit } from '../design/fit';
import { Hairline, WhiteCard } from '../design/WhiteCard';
import { useLanguage } from '../i18n/LanguageProvider';
import { useAskWhile, useWaitingPurchase } from '../purchase/waitingPurchase';
import { WayDrawing } from '../purchase/WayDrawing';
import { purchaseLine } from '../receipts/purchaseWords';
import { useEndedAccess, useEntitlements, usePurchases } from '../sync/SyncProvider';
import { useToday } from '../today';

import { ReceiptDrawing, rowArt } from './RowDrawings';
import { SettingRow } from './SettingRow';
import { wayLine } from './settingsWords';

/**
 * The first card of the settings (S24): whether the learner has the free
 * version or Hela vägen (SWR-APP-348) and its last day (SWR-APP-107), whose
 * row opens the page of Hela vägen (S28), and under it, for an account that
 * has bought something, the way to its receipts (SWR-APP-327, S51).
 */
export function WayCard({ release }: { release: InstalledRelease }) {
  const { t } = useTranslation();
  const router = useRouter();
  const { language } = useLanguage();
  const fit = useFit();
  const today = useToday();
  const granted = useAccess() === 'granted';
  const signedIn = useAccount().state.status === 'signed in';
  const entitlements = useEntitlements();
  const endedAccess = useEndedAccess();
  const bought = usePurchases();
  const purchases = signedIn ? bought : [];
  const [latest] = purchases;

  const lastDay = granted ? lastDayOf(entitlements, release.package) : undefined;
  const ended = signedIn ? endedOn(entitlements, endedAccess, release.package, today) : undefined;
  // The purchase waits here as soon as it is made, and on the learner's other devices once they have heard of it.
  const madeHere = useWaitingPurchase(release.package, lastDay) !== undefined;
  const heardOf = purchases.some(
    ({ status, packages }) => status === 'waiting' && packages.includes(release.package),
  );
  useAskWhile(heardOf && !madeHere);
  const waits = madeHere || heardOf;

  return (
    <WhiteCard testID="settings-way">
      <SettingRow
        art={<WayDrawing size={rowArt * fit} open={granted} />}
        name={t(granted ? 'settings.way.yours' : 'freeVersion.account')}
        line={wayLine(t, language, { lastDay, waits, ended, today })}
        onPress={() => {
          router.push('/purchase');
        }}
        testID="settings-whole-way"
      />
      {latest === undefined ? null : (
        <>
          <Hairline />
          <SettingRow
            art={<ReceiptDrawing size={rowArt * fit} />}
            name={t('receipts.title')}
            line={purchaseLine({ t, language }, latest)}
            onPress={() => {
              router.push('/receipts');
            }}
            testID="settings-purchases"
          />
        </>
      )}
    </WhiteCard>
  );
}
