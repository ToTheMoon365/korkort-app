import { accessPeriods, type AccessPeriod } from '@teoriproffs/core';
import { useState } from 'react';
import { View } from 'react-native';

import { Choice } from '../design/Choice';
import { useFit } from '../design/fit';
import { Sheet } from '../design/Sheet';
import { prices } from '../purchase/accessPeriods';

import { Segment } from './Segment';
import type { MadeUpEnd } from './testAccounts';

const ends: readonly { value: MadeUpEnd; label: string; detail: string; testID: string }[] = [
  { value: 'paid', label: 'Betalt', detail: 'Kvittot kommer direkt', testID: 'made-up-paid' },
  {
    value: 'waits',
    label: 'Väntar på godkännande',
    detail: 'Godkänns av sig självt efter 20 sekunder',
    testID: 'made-up-waits',
  },
  {
    value: 'refunded',
    label: 'Återbetalt',
    detail: 'Åtkomsten tar slut',
    testID: 'made-up-refunded',
  },
];

/**
 * A purchase that a tester makes up (SWR-APP-338): the access period, and how
 * it ends. The ends that stop a purchase stay in the purchase itself
 * (SWR-APP-315), because they leave no receipt.
 */
export function MadeUpPurchaseSheet({
  open,
  onClose,
  onBuy,
}: {
  open: boolean;
  onClose: () => void;
  onBuy: (months: AccessPeriod, ends: MadeUpEnd) => void;
}) {
  const fit = useFit();
  const [months, setMonths] = useState<AccessPeriod>(3);
  const [end, setEnd] = useState<MadeUpEnd>('paid');
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Simulera ett köp"
      line="Inga pengar dras."
      action={{
        label: 'Simulera köpet',
        onPress: () => {
          onBuy(months, end);
        },
        testID: 'made-up-buy',
      }}
      quiet={{ label: 'Avbryt', onPress: onClose, testID: 'made-up-cancel' }}
      testID="made-up-purchase"
    >
      <View style={{ marginTop: 16 * fit }}>
        <Segment
          label="Hur länge"
          options={accessPeriods.map((period) => ({
            value: period,
            label: period === 1 ? '1 månad' : `${String(period)} månader`,
            line: `${String(prices[period])} kr`,
            testID: `made-up-${String(period)}`,
          }))}
          chosen={months}
          onChoose={setMonths}
        />
      </View>
      <View
        accessibilityRole="radiogroup"
        accessibilityLabel="Hur köpet slutar"
        style={{ gap: 10 * fit, marginTop: 16 * fit }}
      >
        {ends.map(({ value, ...option }) => (
          <Choice
            key={value}
            inSheet
            role="radio"
            {...option}
            checked={value === end}
            onPress={() => {
              setEnd(value);
            }}
          />
        ))}
      </View>
    </Sheet>
  );
}
