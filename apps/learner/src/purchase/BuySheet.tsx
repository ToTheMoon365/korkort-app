// What the learner buys, on one sheet before the payment (S28, D-204): the
// access period, its last day, that it never renews, the guarantee with its
// terms, the price with VAT, and the consent to immediate access
// (SWR-APP-104, SWR-APP-105). A purchase that stops comes back here with one
// row that says why, and that nothing has been charged (SWR-APP-310). On the
// test server the learner chooses how the purchase ends, on a page beside
// the facts, where a store shows its own sheet (SWR-APP-315).
import type { AccessPeriod } from '@teoriproffs/core';
import type { LucideIcon } from 'lucide-react-native';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import Info from 'lucide-react-native/icons/info';
import WifiOff from 'lucide-react-native/icons/wifi-off';
import { Fragment, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AccessibilityInfo, StyleSheet, View } from 'react-native';

import { writtenDate } from '../dates';
import { AppText } from '../design/AppText';
import { Button } from '../design/Button';
import { Checkbox } from '../design/Checkbox';
import { Fact, FactGround, Facts, factStyles } from '../design/Facts';
import { useFit } from '../design/fit';
import { Icon } from '../design/Icon';
import { Pressable } from '../design/Pressable';
import { colours } from '../design/tokens';
import { TurnSheet, type SheetPage } from '../design/TurnSheet';
import { Unfold } from '../design/Unfold';
import { Hairline, RowGround, WhiteCard } from '../design/WhiteCard';
import { headColours } from '../home/headField';
import { useLanguage } from '../i18n/LanguageProvider';
import { MainButton } from '../signIn/MainButton';

import { prices } from './accessPeriods';
import { guaranteeDays } from './guarantee';
import { GuaranteeSteps } from './GuaranteeSteps';
import type { Outcome, Stopped } from './shop';

/** The page beside the facts: the terms of the guarantee, or how the purchase on the test server ends. */
type Beside = 'guarantee' | 'trial';

export function BuySheet({
  open,
  onClose,
  months,
  lastDay,
  onBuy,
}: {
  open: boolean;
  onClose: () => void;
  months: AccessPeriod;
  /** The last day of the access that the purchase gives. */
  lastDay: string;
  /** Buys the access period, and says how the purchase ended. */
  onBuy: (ends: Outcome) => Promise<Outcome>;
}) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const fit = useFit();
  const [ticked, setTicked] = useState(false);
  const [missed, setMissed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [beside, setBeside] = useState<Beside>();
  // Why the last purchase stopped stays in its row while the row folds back.
  const [stopped, setStopped] = useState<Stopped>();
  const [told, setTold] = useState(false);
  // The box is empty each time the sheet opens, since it is never ticked beforehand (SWR-APP-105).
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setTicked(false);
      setMissed(false);
      setBusy(false);
      setBeside(undefined);
      setTold(false);
    }
  }

  const price = t('purchase.price', { price: prices[months] });

  function pay() {
    if (!ticked) {
      setMissed(true);
      return;
    }
    setTold(false);
    setBeside('trial');
  }

  async function ends(outcome: Outcome) {
    setBeside(undefined);
    setBusy(true);
    const ended = await onBuy(outcome);
    // The page closes the sheet, whose button keeps its word on the way out.
    if (ended === 'paid' || ended === 'waits') return;
    setBusy(false);
    setStopped(ended);
    setTold(true);
    AccessibilityInfo.announceForAccessibility(t(`purchase.buy.${ended}`));
  }

  const besides: Record<Beside, SheetPage> = {
    guarantee: {
      title: t('purchase.sure.how'),
      content: <GuaranteeSteps />,
      button: (
        <Button
          label={t('practice.sessionEnd.done')}
          onPress={() => {
            setBeside(undefined);
          }}
          testID="buy-guarantee-done"
        />
      ),
    },
    trial: {
      title: t('purchase.trial.title'),
      content: <TrialEnds onEnd={(outcome) => void ends(outcome)} />,
      button: (
        <Button
          label={t('purchase.trial.paid')}
          onPress={() => void ends('paid')}
          testID="trial-paid"
        />
      ),
      quiet: {
        label: t('purchase.trial.cancel'),
        onPress: () => void ends('cancelled'),
        testID: 'trial-cancelled',
      },
    },
  };

  return (
    <TurnSheet
      open={open}
      // A purchase that runs is not left on its way.
      onClose={() => {
        if (busy) return;
        if (beside === 'trial') void ends('cancelled');
        else onClose();
      }}
      onBack={() => {
        if (beside === 'trial') void ends('cancelled');
        else setBeside(undefined);
      }}
      first={{
        title: t('purchase.buy.title'),
        content: (
          <>
            <Unfold open={told}>
              {stopped === undefined ? null : (
                <StoppedRow
                  text={t(`purchase.buy.${stopped}`)}
                  icon={stopped === 'offline' ? WifiOff : Info}
                />
              )}
            </Unfold>
            <Facts testID="buy-facts">
              <Fact
                first
                name={t('purchase.title')}
                value={t('purchase.months', { count: months })}
              />
              <Fact name={t('purchase.buy.until')} value={writtenDate(lastDay, language)} />
              <Fact name={t('purchase.buy.renews')} value={t('purchase.buy.never')} />
              <GuaranteeFact
                onPress={() => {
                  setBeside('guarantee');
                }}
              />
              <Total price={price} />
            </Facts>
            <View style={{ marginTop: 16 * fit }}>
              <Checkbox
                label={t('purchase.buy.accept')}
                checked={ticked}
                onPress={() => {
                  setTicked(!ticked);
                  setMissed(false);
                }}
                {...(missed ? { problem: t('purchase.buy.missing') } : {})}
                testID="buy-accept"
              />
            </View>
          </>
        ),
        button: (
          <MainButton
            label={t('purchase.buy.pay', { price })}
            busyLabel={t('purchase.buy.paying')}
            busy={busy}
            onPress={pay}
            testID="buy-pay"
          />
        ),
        quiet: busy
          ? undefined
          : { label: t('plan.sheet.notNow'), onPress: onClose, testID: 'buy-not-now' },
      }}
      beside={beside === undefined ? undefined : besides[beside]}
      testID="buy-sheet"
    />
  );
}

/** Why the purchase stopped, over the facts. */
function StoppedRow({ text, icon }: { text: string; icon: LucideIcon }) {
  const fit = useFit();
  return (
    <View
      style={[
        styles.stopped,
        {
          marginTop: 12 * fit,
          gap: 10 * fit,
          borderRadius: 14 * fit,
          paddingHorizontal: 14 * fit,
          paddingVertical: 11 * fit,
        },
      ]}
      testID="buy-stopped"
    >
      <Icon icon={icon} size={18} colour={headColours.ink} strokeWidth={2.2} />
      <AppText accessibilityLiveRegion="polite" style={styles.stoppedText}>
        {text}
      </AppText>
    </View>
  );
}

/** The guarantee among the facts, whose terms a tap opens beside them. */
function GuaranteeFact({ onPress }: { onPress: () => void }) {
  const { t } = useTranslation();
  const fit = useFit();
  const name = t('purchase.buy.guarantee');
  const value = t('purchase.buy.more', { count: guaranteeDays });
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${name}, ${value}`}
      accessibilityHint={t('purchase.sure.how')}
      onPress={onPress}
      style={[factStyles.row, factStyles.line, { minHeight: 48 * fit, gap: 12 * fit }]}
      testID="buy-guarantee"
    >
      {({ pressed }) => (
        <>
          <FactGround pressed={pressed} />
          <AppText style={factStyles.name}>{name}</AppText>
          <View style={[styles.opens, { gap: 4 * fit }]}>
            <AppText style={[factStyles.value, styles.accent]}>{value}</AppText>
            <Icon
              icon={ChevronRight}
              directional
              colour={colours.accent}
              size={16}
              strokeWidth={2.2}
            />
          </View>
        </>
      )}
    </Pressable>
  );
}

/** What the learner pays, with VAT, larger than the facts over it. */
function Total({ price }: { price: string }) {
  const { t } = useTranslation();
  const fit = useFit();
  const name = t('purchase.buy.total');
  return (
    <View
      accessible
      accessibilityLabel={`${name}, ${price}`}
      style={[factStyles.row, factStyles.line, { minHeight: 54 * fit, gap: 12 * fit }]}
      testID="buy-total"
    >
      <AppText style={styles.total}>{name}</AppText>
      <AppText style={styles.price}>{price}</AppText>
    </View>
  );
}

/** How a purchase on the test server ends, other than paid or left by the learner. */
const trialEnds = ['declined', 'waits', 'offline'] as const satisfies readonly Outcome[];

function TrialEnds({ onEnd }: { onEnd: (outcome: Outcome) => void }) {
  const { t } = useTranslation();
  const fit = useFit();
  return (
    <>
      <AppText style={{ marginTop: 6 * fit }}>{t('purchase.trial.text')}</AppText>
      <WhiteCard testID="trial-ends">
        {trialEnds.map((outcome, place) => (
          <Fragment key={outcome}>
            {place === 0 ? null : <Hairline start={16} />}
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                onEnd(outcome);
              }}
              style={[styles.end, { minHeight: 52 * fit, paddingHorizontal: 16 * fit }]}
              testID={`trial-${outcome}`}
            >
              {({ pressed }) => (
                <>
                  <RowGround pressed={pressed} lines />
                  <AppText>{t(`purchase.trial.${outcome}`)}</AppText>
                </>
              )}
            </Pressable>
          </Fragment>
        ))}
      </WhiteCard>
    </>
  );
}

const styles = StyleSheet.create({
  stopped: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#dfeaf7',
  },
  stoppedText: {
    flex: 1,
    color: headColours.ink,
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '600',
  },
  opens: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  accent: {
    color: colours.accent,
  },
  total: {
    flexShrink: 1,
    fontSize: 15,
    fontWeight: '600',
  },
  price: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '600',
  },
  end: {
    justifyContent: 'center',
  },
});
