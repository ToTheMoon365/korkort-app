// The last seven days of Hela vägen (C63, D-204): once on Home, a popup says
// how many days are left, the last day, that nothing is renewed and that the
// progress stays, with the way to more time while the app can take a purchase
// (SWR-APP-108). It never comes back for the same last day, because a
// reminder that nags is a pressure to buy (D-193).
import type { InstalledRelease } from '@teoriproffs/local-store';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { lastDayOf } from '../access/access';
import { useAccess } from '../access/useAccess';
import { dayAndMonth, daysBetween } from '../dates';
import { AppText } from '../design/AppText';
import { Fact, Facts } from '../design/Facts';
import { useFit } from '../design/fit';
import { Sheet } from '../design/Sheet';
import { useCalm, useWindowTurn } from '../design/windowTurn';
import { useLanguage } from '../i18n/LanguageProvider';
import { useAccessChecked, useEntitlements } from '../sync/SyncProvider';
import { useToday } from '../today';

import { lastDaysTold } from './lastDaysTold';
import { useShop } from './shop';
import { WayDrawing } from './WayDrawing';

/** How many days before the last day of the access the popup comes. */
const lastDays = 7;

export function LastDaysPrompt({
  release,
  open,
}: {
  release: InstalledRelease;
  /** Whether Home is in view, and nothing covers it. */
  open: boolean;
}) {
  const granted = useAccess() === 'granted';
  // More time may have been bought on another device, which the first sync brings.
  const checked = useAccessChecked();
  const lastDay = lastDayOf(useEntitlements(), release.package);
  const today = useToday();
  if (!granted || !checked || lastDay === undefined) return null;
  const left = daysBetween(today, lastDay);
  if (left > lastDays) return null;
  return <Prompt key={lastDay} lastDay={lastDay} left={left} open={open} />;
}

function Prompt({ lastDay, left, open }: { lastDay: string; left: number; open: boolean }) {
  const { t } = useTranslation();
  const router = useRouter();
  const { language } = useLanguage();
  const fit = useFit();
  const sells = useShop() !== undefined;
  const [closed, setClosed] = useState(() => lastDaysTold.has(lastDay));
  const shown = useWindowTurn(open && !closed);
  const takesTap = useCalm(shown);

  function close(): boolean {
    if (!takesTap()) return false;
    lastDaysTold.note(lastDay);
    setClosed(true);
    return true;
  }

  return (
    <Sheet
      open={shown}
      onClose={close}
      title={
        left === 0 ? t('purchase.lastDays.today') : t('purchase.lastDays.left', { count: left })
      }
      art={<WayDrawing size={56 * fit} open />}
      action={
        sells
          ? {
              label: t('purchase.more.title'),
              onPress: () => {
                if (close()) router.push('/purchase?time=more');
              },
              testID: 'last-days-more',
            }
          : { label: t('sync.ok'), onPress: close, testID: 'last-days-ok' }
      }
      {...(sells
        ? { quiet: { label: t('plan.sheet.notNow'), onPress: close, testID: 'last-days-not-now' } }
        : {})}
      testID="last-days"
    >
      <AppText style={{ marginTop: 6 * fit }}>{t('purchase.lastDays.kept')}</AppText>
      <Facts testID="last-days-facts">
        <Fact first name={t('purchase.lastDays.lastDay')} value={dayAndMonth(lastDay, language)} />
        <Fact name={t('purchase.buy.renews')} value={t('purchase.buy.never')} />
      </Facts>
    </Sheet>
  );
}
