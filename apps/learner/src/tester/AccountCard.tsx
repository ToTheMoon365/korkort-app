import { useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { useFit } from '../design/fit';
import { sheetLeaving } from '../design/Sheet';
import { Hairline, WhiteCard } from '../design/WhiteCard';
import { useAskWhile } from '../purchase/waitingPurchase';
import { WayDrawing } from '../purchase/WayDrawing';
import { lastDayWords } from '../purchase/wayWords';
import { ChoiceSheet } from '../settings/ChoiceSheet';
import { ReceiptDrawing, rowArt } from '../settings/RowDrawings';
import { usePurchases } from '../sync/SyncProvider';

import { MadeUpPurchaseSheet } from './MadeUpPurchaseSheet';
import { Segment } from './Segment';
import type { TimeLeft } from './testAccounts';
import { TestRow } from './TestRow';
import { dayFromNow, useTestAccount } from './useTestAccount';

const until = (day: string) => `Till och med ${lastDayWords(day, 'sv')}`;
const ended = (day: string) => `Tog slut ${lastDayWords(day, 'sv')}`;

/** Kontot: the free version or a bought account, how much time is left, and a purchase that is made up (SWR-APP-336 to SWR-APP-338). */
export function AccountCard() {
  const fit = useFit();
  const router = useRouter();
  const account = useTestAccount();
  const { version, timeLeft, lastDay, whole } = account;
  const [open, setOpen] = useState<'time' | 'purchase'>();
  const close = () => {
    setOpen(undefined);
  };
  // A purchase that waits is approved while the tester looks at the page.
  useAskWhile(usePurchases().some(({ status }) => status === 'waiting'));
  const bought = version === 'bought';

  return (
    <>
      <WhiteCard title="Kontot" testID="tester-account">
        <View style={{ paddingHorizontal: 14 * fit, paddingBottom: 6 * fit }}>
          <Segment
            label="Kontot"
            options={[
              { value: 'free', label: 'Gratis', testID: 'version-free' },
              { value: 'bought', label: 'Köpt', testID: 'version-bought' },
            ]}
            chosen={version}
            onChoose={account.chooseVersion}
          />
        </View>
        <TestRow
          art={<WayDrawing size={rowArt * fit} open={bought} />}
          name="Tid kvar"
          line={
            !bought
              ? 'Bara för ett köpt konto'
              : lastDay === undefined
                ? ended(dayFromNow(-1))
                : until(lastDay)
          }
          changed={bought && timeLeft !== 'whole'}
          onPress={
            bought
              ? () => {
                  setOpen('time');
                }
              : undefined
          }
          testID="tester-time-left"
        />
        <Hairline />
        <TestRow
          art={<ReceiptDrawing size={rowArt * fit} />}
          name="Simulera ett köp"
          line="Kvitto direkt, utan pengar"
          onPress={() => {
            setOpen('purchase');
          }}
          testID="tester-purchase"
        />
      </WhiteCard>
      <ChoiceSheet<TimeLeft>
        open={open === 'time'}
        onClose={close}
        title="Tid kvar"
        line="Så länge gäller Hela vägen."
        options={[
          {
            value: 'whole',
            label: 'Hela tiden',
            detail: whole === undefined ? '' : until(whole),
            testID: 'time-whole',
          },
          {
            value: 'last days',
            label: '7 dagar kvar',
            detail: until(dayFromNow(7)),
            testID: 'time-last-days',
          },
          {
            value: 'ended',
            label: 'Har tagit slut',
            detail: ended(dayFromNow(-1)),
            testID: 'time-ended',
          },
        ]}
        chosen={timeLeft}
        onChoose={account.chooseTimeLeft}
        testID="time-left-sheet"
      />
      <MadeUpPurchaseSheet
        open={open === 'purchase'}
        onClose={close}
        onBuy={(months, ends) => {
          account.buy(months, ends);
          close();
          // The receipt comes in once the sheet has gone.
          setTimeout(() => {
            router.push('/receipts');
          }, sheetLeaving);
        }}
      />
    </>
  );
}
