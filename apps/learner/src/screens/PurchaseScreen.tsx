import * as Haptics from 'expo-haptics';
import { lastDayOfPeriod, type AccessPeriod } from '@teoriproffs/core';
import type { InstalledRelease } from '@teoriproffs/local-store';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import { AccessibilityInfo, StyleSheet, View } from 'react-native';
import { useDerivedValue, useSharedValue, withTiming } from 'react-native-reanimated';

import { lastDayOf } from '../access/access';
import { hrefOf, lockedFunctionOf, signInFromOffer } from '../access/locks';
import { useAccess } from '../access/useAccess';
import { useVersions } from '../access/useVersions';
import { BookFooter, QuietFoot } from '../book/BookFooter';
import { writtenDate } from '../dates';
import { Fit } from '../design/fit';
import { notificationHaptic } from '../design/haptics';
import { MessageScreen } from '../design/MessageScreen';
import { Sheet } from '../design/Sheet';
import { colours } from '../design/tokens';
import { useLanguage } from '../i18n/LanguageProvider';
import { learnerAnswers } from '../newLearner/answers';
import { TestDaySheet } from '../plan/TestDaySheet';
import { useStudyPackage } from '../practice/useStudyPackage';
import {
  periodFor,
  prices,
  reachOf,
  startOf,
  testAhead,
  wayShare,
} from '../purchase/accessPeriods';
import { BuySheet } from '../purchase/BuySheet';
import { GuaranteeSteps } from '../purchase/GuaranteeSteps';
import { KnowCard } from '../purchase/KnowCard';
import { Lasts } from '../purchase/Lasts';
import { OfferLinks } from '../purchase/OfferLinks';
import { OpensCard } from '../purchase/OpensCard';
import { Periods } from '../purchase/Periods';
import { ReadyCard } from '../purchase/ReadyCard';
import { firstRoad, nextRoad, type Road } from '../purchase/roadState';
import { useShop, type Outcome } from '../purchase/shop';
import { SureCard } from '../purchase/SureCard';
import { TestAtFlag } from '../purchase/TestAtFlag';
import { WaitCard } from '../purchase/WaitCard';
import { noteWaiting, useWaitingPurchase } from '../purchase/waitingPurchase';
import { WayBody } from '../purchase/WayBody';
import { dawn } from '../purchase/wayLook';
import { lightAt, useOpening } from '../purchase/wayMotion';
import { WayPage, type WayWords } from '../purchase/WayPage';
import { accessReach, goOnWord, openedTitle, wayTitle } from '../purchase/wayWords';
import { WordCover } from '../purchase/WordCover';
import { useEntitlements } from '../sync/SyncProvider';
import { useToday } from '../today';

/**
 * Hela vägen (S28), where every lock leads (D-193, D-203, D-204). At night,
 * before the learner has access, it shows which access period lasts until the
 * test, what each one costs, what access opens and what happens to who was
 * provklar and did not pass (SWR-APP-301 to SWR-APP-307). A purchase opens
 * the learner's road on the page itself (S49, SWR-APP-312), and one that
 * waits for approval says so (SWR-APP-311). By day, with access, the page
 * shows until when all of it is open (SWR-APP-313), and leads to more time
 * (SWR-APP-314). The access comes only from the entitlements that the API
 * returns (SWR-APP-100). While nothing can take a purchase, the button leads
 * back to what is free (SWR-APP-309).
 */
export function PurchaseScreen() {
  return (
    <Fit>
      <WholeWay />
    </Fit>
  );
}

function WholeWay() {
  const { t } = useTranslation();
  const release = useStudyPackage();
  const access = useAccess();
  if (release === undefined) return <MessageScreen message={t('start.noContent')} />;
  // The session is read in a moment, and then the page is the right one at once.
  if (access === 'checking') return <View style={styles.screen} />;
  return <Roads release={release} granted={access === 'granted'} />;
}

/** Follows the access and the purchase, and starts the page anew when it becomes another one (roadState.ts). */
function Roads({ release, granted }: { release: InstalledRelease; granted: boolean }) {
  const shop = useShop();
  const more = useLocalSearchParams().time === 'more' && shop !== undefined;
  const entitlements = useEntitlements();
  const lastDay = granted ? lastDayOf(entitlements, release.package) : undefined;
  const waiting = useWaitingPurchase(release.package, lastDay);
  const [buying, setBuying] = useState(false);
  const facts = { granted, lastDay, more, buying, waiting };
  const [known, setKnown] = useState(() => firstRoad(facts));
  const road = nextRoad(known, facts);
  if (road !== known) {
    setKnown(road);
    if (road.page !== known.page) setBuying(false);
  }

  async function buy(months: AccessPeriod, ends: Outcome): Promise<Outcome> {
    if (shop === undefined) return 'cancelled';
    const purchase = { packageId: release.package, months };
    setBuying(true);
    const ended = await shop.buy(purchase, ends);
    if (ended === 'waits') noteWaiting(purchase, lastDay);
    // A paid purchase runs until its access has come, which opens the road.
    if (ended !== 'paid') setBuying(false);
    return ended;
  }

  return (
    <Way
      key={road.page}
      release={release}
      road={road}
      lastDay={lastDay}
      onBuy={shop === undefined ? undefined : buy}
    />
  );
}

function Way({
  release,
  road: { view, opens, waiting, lastDay: had },
  lastDay,
  onBuy,
}: {
  release: InstalledRelease;
  road: Road;
  /** The last day of the access now. */
  lastDay: string | undefined;
  /** Buys an access period, or undefined while nothing can take a purchase. */
  onBuy: ((months: AccessPeriod, ends: Outcome) => Promise<Outcome>) | undefined;
}) {
  const { t } = useTranslation();
  const router = useRouter();
  const { language } = useLanguage();
  const target = lockedFunctionOf(useLocalSearchParams());
  const signedOut = useAccess() === 'signed out';
  const today = useToday();
  const { name, test } = useSyncExternalStore(learnerAnswers.subscribe, learnerAnswers.get);
  const versions = useVersions(release);
  // The learner's own choice, or none, while the one that fits is chosen.
  const [choice, setChoice] = useState<AccessPeriod>();
  const [sheet, setSheet] = useState<'testDay' | 'guarantee' | 'buy'>();
  // The sheets go down as the road opens under them.
  const [wasOpened, setWasOpened] = useState(opens);
  if (opens !== wasOpened) {
    setWasOpened(opens);
    setSheet(undefined);
  }
  function closeSheet() {
    setSheet(undefined);
  }

  const testDay = testAhead(test, today);
  // A new period starts today, or on the last day of the access that the learner had before it.
  const start = startOf(today, had);
  const fits = periodFor(testDay, start);
  const waits = waiting !== undefined;
  const chosen = waiting ?? choice ?? fits;
  const periodEnd = lastDayOfPeriod(start, chosen);
  const price = t('purchase.price', { price: prices[chosen] });
  const period = t('purchase.months', { count: chosen });

  const words = wordsNow();
  const openWords = opens
    ? {
        title: openedTitle(t, name, view === 'more'),
        lines: [
          t(view === 'more' ? 'purchase.openUntil' : 'purchase.opened.until', {
            date: writtenDate(lastDay ?? periodEnd, language),
          }),
          t('purchase.opened.receipt'),
        ],
      }
    : undefined;
  const { change, stage } = useOpening(opens, () => {
    notificationHaptic(Haptics.NotificationFeedbackType.Success);
    if (openWords === undefined) return;
    AccessibilityInfo.announceForAccessibility([openWords.title, ...openWords.lines].join(' '));
  });
  // Dawn breaks while a purchase waits, and the day breaks from the light that it had.
  const dusk = useSharedValue(waits ? dawn : 0);
  useEffect(() => {
    dusk.set(withTiming(waits ? dawn : 0, { duration: 600 }));
  }, [dusk, waits]);
  const byDay = view !== 'offer';
  const light = useDerivedValue(() => (byDay ? 1 : lightAt(change.get(), dusk.get())));
  const opened = useSharedValue(1);

  function leave() {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }
  function goOn() {
    router.dismissTo(target === undefined ? '/' : hrefOf(target));
  }
  function signIn() {
    router.push(signInFromOffer(target));
  }

  /** What the head says before a purchase opens the road. */
  function wordsNow(): WayWords {
    const title = wayTitle(t, name, language);
    if (waits && view !== 'mine') {
      return {
        title: t('purchase.waits.title'),
        lines: [
          t('purchase.waits.approve'),
          t(view === 'more' ? 'purchase.waits.added' : 'purchase.waits.then'),
        ],
      };
    }
    switch (view) {
      case 'offer':
        return { title, lines: [t('purchase.all'), t('purchase.once')] };
      case 'more':
        return {
          title: t('purchase.more.title'),
          lines: [
            t('purchase.more.have', { date: writtenDate(start, language) }),
            t('purchase.more.added'),
          ],
        };
      case 'mine':
        return {
          title,
          lines:
            lastDay === undefined
              ? [t('purchase.all')]
              : [
                  t('purchase.openUntil', { date: writtenDate(lastDay, language) }),
                  accessReach(t, reachOf(lastDay, testDay)),
                ],
        };
    }
  }

  /** The page's button, whose word changes as the road opens. */
  function footer() {
    if (view === 'mine') {
      return onBuy === undefined || waits ? null : (
        <QuietFoot
          link={{
            label: t('purchase.more.title'),
            onPress: () => {
              router.push('/purchase?time=more');
            },
            testID: 'add-time',
          }}
        />
      );
    }
    const over =
      opens && stage !== 'done' ? <WordCover opening={change} kind="button" /> : undefined;
    if (stage !== 'before') {
      return (
        <BookFooter
          label={goOnWord(t, target)}
          onPress={goOn}
          over={over}
          oneLine
          testID="opened-go-on"
        />
      );
    }
    if (waits || onBuy === undefined) {
      return (
        <BookFooter
          label={t(view === 'more' ? 'purchase.goOn.home' : 'purchase.goOnFree')}
          {...(waits ? {} : { quiet: t('purchase.soon') })}
          onPress={leave}
          over={over}
          oneLine
          testID="offer-go-on"
        />
      );
    }
    return (
      <BookFooter
        label={t(view === 'more' ? 'purchase.more.add' : 'purchase.choose', { period, price })}
        onPress={() => {
          if (opens) return;
          if (signedOut) signIn();
          else setSheet('buy');
        }}
        over={over}
        oneLine
        testID="offer-choose"
      />
    );
  }

  /** What stands over the list of what opens: the access periods, or the one that waits. */
  function first() {
    if (waits) return { name: 'waits', content: <WaitCard months={waiting} /> };
    if (view === 'mine') return undefined;
    return {
      name: 'periods',
      content: (
        <>
          <Periods chosen={chosen} fits={fits} onChoose={setChoice} />
          <Lasts reach={reachOf(periodEnd, testDay)} lastDay={periodEnd} />
        </>
      ),
    };
  }

  const checked = opens && view === 'offer';
  const over = first();
  return (
    <>
      <WayPage
        words={words}
        openWords={openWords}
        change={change}
        stage={stage}
        light={light}
        opening={byDay ? opened : change}
        byDay={byDay || stage === 'done'}
        share={wayShare(
          today,
          (opens || view === 'mine' ? lastDay : undefined) ?? periodEnd,
          testDay,
        )}
        atFlag={(look) => (
          <TestAtFlag
            testDay={testDay}
            look={look}
            onPress={() => {
              setSheet('testDay');
            }}
          />
        )}
        onBack={leave}
        footer={footer()}
        testID="purchase"
      >
        <WayBody
          {...(over === undefined ? {} : { first: over })}
          list={
            <OpensCard
              title={
                byDay
                  ? t('purchase.mine')
                  : t(stage === 'before' ? 'purchase.opens' : 'purchase.opened.yours')
              }
              versions={versions}
              opening={checked && stage !== 'done' ? change : undefined}
              checked={checked}
            />
          }
          rest={
            waits ? null : (
              <>
                <ReadyCard />
                <SureCard
                  onHow={() => {
                    setSheet('guarantee');
                  }}
                />
                <KnowCard />
                <OfferLinks onSignIn={signedOut ? signIn : undefined} />
              </>
            )
          }
          opens={opens}
          change={change}
          stage={stage}
        />
      </WayPage>
      <TestDaySheet open={sheet === 'testDay'} onClose={closeSheet} />
      <Sheet
        open={sheet === 'guarantee'}
        onClose={closeSheet}
        title={t('purchase.sure.how')}
        action={{
          label: t('purchase.sure.close'),
          onPress: closeSheet,
          testID: 'guarantee-close',
        }}
        testID="guarantee-sheet"
      >
        <GuaranteeSteps />
      </Sheet>
      {onBuy === undefined ? null : (
        <BuySheet
          open={sheet === 'buy'}
          onClose={closeSheet}
          months={chosen}
          lastDay={periodEnd}
          onBuy={async (ends) => {
            const ended = await onBuy(chosen, ends);
            if (ended === 'waits') closeSheet();
            return ended;
          }}
        />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colours.background,
  },
});
