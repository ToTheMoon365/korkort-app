import { lastDayOfPeriod, type AccessPeriod } from '@teoriproffs/core';
import type { InstalledRelease } from '@teoriproffs/local-store';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState, useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { useSharedValue } from 'react-native-reanimated';

import { lastDayOf } from '../access/access';
import { lockedFunctionOf, signInFromOffer } from '../access/locks';
import { useAccess } from '../access/useAccess';
import { useVersions } from '../access/useVersions';
import { BookFooter } from '../book/BookFooter';
import { writtenDate } from '../dates';
import { Fit, useFit } from '../design/fit';
import { MessageScreen } from '../design/MessageScreen';
import { Sheet } from '../design/Sheet';
import { colours } from '../design/tokens';
import { cardGap } from '../design/WhiteCard';
import { useLanguage } from '../i18n/LanguageProvider';
import { learnerAnswers } from '../newLearner/answers';
import { TestDaySheet } from '../plan/TestDaySheet';
import { useStudyPackage } from '../practice/useStudyPackage';
import { GuaranteeSteps } from '../purchase/GuaranteeSteps';
import { KnowCard } from '../purchase/KnowCard';
import { Lasts } from '../purchase/Lasts';
import { OfferLinks } from '../purchase/OfferLinks';
import { OpensCard } from '../purchase/OpensCard';
import { Periods } from '../purchase/Periods';
import { periodFor, reachOf, startOf, testAhead, wayShare } from '../purchase/accessPeriods';
import { ReadyCard } from '../purchase/ReadyCard';
import { SureCard } from '../purchase/SureCard';
import { TestAtFlag } from '../purchase/TestAtFlag';
import { WayPage } from '../purchase/WayPage';
import { accessReach, wayTitle } from '../purchase/wayWords';
import { useEntitlements } from '../sync/SyncProvider';
import { useToday } from '../today';

/**
 * Hela vägen (S28), where every lock leads (D-193, D-203, D-204). At night,
 * before the learner has access, it shows which access period lasts until the
 * test, what each one costs, what access opens and what happens to who was
 * provklar and did not pass (SWR-APP-301 to SWR-APP-307). By day, with access,
 * it shows until when all of it is open (SWR-APP-313). The access comes only
 * from the entitlements that the API returns (SWR-APP-100). Nobody can buy
 * yet, so the button leads back to what is free (SWR-APP-309).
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
  const granted = access === 'granted';
  return <Way key={granted ? 'mine' : 'offer'} release={release} granted={granted} />;
}

function Way({ release, granted }: { release: InstalledRelease; granted: boolean }) {
  const { t } = useTranslation();
  const router = useRouter();
  const { language } = useLanguage();
  const target = lockedFunctionOf(useLocalSearchParams());
  const signedOut = useAccess() === 'signed out';
  const today = useToday();
  const { name, test } = useSyncExternalStore(learnerAnswers.subscribe, learnerAnswers.get);
  const entitlements = useEntitlements();
  const versions = useVersions(release);
  // The learner's own choice, or none, while the one that fits is chosen.
  const [choice, setChoice] = useState<AccessPeriod>();
  const [open, setOpen] = useState<'testDay' | 'guarantee'>();
  const fit = useFit();
  const light = useSharedValue(granted ? 1 : 0);
  const opening = useSharedValue(granted ? 1 : 0);

  const testDay = testAhead(test, today);
  const lastDay = granted ? lastDayOf(entitlements, release.package) : undefined;
  const start = startOf(today, lastDay);
  const fits = periodFor(testDay, start);
  const chosen = choice ?? fits;
  const periodEnd = lastDayOfPeriod(start, chosen);

  function leave() {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }
  function signIn() {
    router.push(signInFromOffer(target));
  }

  const title = wayTitle(t, name, language);
  const words = granted
    ? {
        title,
        lines:
          lastDay === undefined
            ? [t('purchase.all')]
            : [
                t('purchase.openUntil', { date: writtenDate(lastDay, language) }),
                accessReach(t, reachOf(lastDay, testDay)),
              ],
      }
    : { title, lines: [t('purchase.all'), t('purchase.once')] };

  return (
    <>
      <WayPage
        words={words}
        light={light}
        opening={opening}
        byDay={granted}
        share={wayShare(today, granted ? (lastDay ?? periodEnd) : periodEnd, testDay)}
        atFlag={(look) => (
          <TestAtFlag
            testDay={testDay}
            look={look}
            onPress={() => {
              setOpen('testDay');
            }}
          />
        )}
        onBack={leave}
        footer={
          granted ? null : (
            <BookFooter
              label={t('purchase.goOnFree')}
              quiet={t('purchase.soon')}
              onPress={leave}
              oneLine
              testID="offer-go-on"
            />
          )
        }
        testID="purchase"
      >
        {granted ? (
          <View style={{ marginTop: -cardGap * fit }} />
        ) : (
          <>
            <Periods chosen={chosen} fits={fits} onChoose={setChoice} />
            <Lasts reach={reachOf(periodEnd, testDay)} lastDay={periodEnd} />
          </>
        )}
        <OpensCard title={t(granted ? 'purchase.mine' : 'purchase.opens')} versions={versions} />
        <ReadyCard />
        <SureCard
          onHow={() => {
            setOpen('guarantee');
          }}
        />
        <KnowCard />
        <OfferLinks onSignIn={signedOut ? signIn : undefined} />
      </WayPage>
      <TestDaySheet
        open={open === 'testDay'}
        onClose={() => {
          setOpen(undefined);
        }}
      />
      <Sheet
        open={open === 'guarantee'}
        onClose={() => {
          setOpen(undefined);
        }}
        title={t('purchase.sure.how')}
        action={{
          label: t('purchase.sure.close'),
          onPress: () => {
            setOpen(undefined);
          },
          testID: 'guarantee-close',
        }}
        testID="guarantee-sheet"
      >
        <GuaranteeSteps />
      </Sheet>
    </>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colours.background,
  },
});
