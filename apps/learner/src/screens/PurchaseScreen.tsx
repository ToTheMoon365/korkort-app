import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AccessibilityInfo, Linking, ScrollView, StyleSheet, View } from 'react-native';

import { lastDayOf } from '../access/access';
import { lockedFunctionOf, signInFromOffer } from '../access/locks';
import { useAccess } from '../access/useAccess';
import { RowArt, type RowPart } from '../access/RowArt';
import { versionsOf, type Held } from '../access/versions';
import { useAccount } from '../account/AccountProvider';
import { BookBar } from '../book/BookBar';
import { BookFooter } from '../book/BookFooter';
import { writtenDate } from '../dates';
import { AppText } from '../design/AppText';
import { Fit, useFit } from '../design/fit';
import { MessageScreen } from '../design/MessageScreen';
import { colours, fontSizes, pageMargin, partSizes, spacing } from '../design/tokens';
import { Hairline, WhiteCard } from '../design/WhiteCard';
import { useLanguage } from '../i18n/LanguageProvider';
import { useStudyPackages } from '../practice/StudyPackageProvider';
import { useStudyPackage } from '../practice/useStudyPackage';
import { requestCheckout } from '../purchase/checkout';
import { useStore } from '../store/StoreProvider';
import { useEntitlements } from '../sync/SyncProvider';

type Outcome = 'opened' | 'closed' | 'signedOut' | 'offline';

/** The widths of the two columns of numbers, in dp at a fit of 1. */
const columns = { free: 60, whole: 80 };

/**
 * Hela vägen (S28), where every lock leads (D-193): what the learner has, and
 * what the free version and the whole package hold side by side. The button asks the
 * API for the web checkout with a token for the signed-in account and opens
 * it in the browser (SWR-APP-099), or says that it is not for sale yet.
 * The access comes only from the entitlements that the API returns, so a
 * purchase shows here after the next sync, which runs when the learner
 * returns to the app (SWR-APP-100). Its whole design comes with the launch
 * (WP-080).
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
  const router = useRouter();
  const target = lockedFunctionOf(useLocalSearchParams());
  const { language, direction } = useLanguage();
  const { state, apiUrl, fetch } = useAccount();
  const access = useAccess();
  const entitlements = useEntitlements();
  const { packageId } = useStudyPackages();
  const release = useStudyPackage();
  const db = useStore();
  const fit = useFit();
  const [versions] = useState(() => (release === undefined ? undefined : versionsOf(db, release)));
  const [scrolled, setScrolled] = useState(false);
  const [opening, setOpening] = useState(false);
  const [outcome, setOutcome] = useState<Outcome>();

  if (versions === undefined) return <MessageScreen message={t('start.noContent')} />;

  async function open(url: string, sessionToken: string): Promise<Outcome> {
    const result = await requestCheckout(fetch, url, sessionToken);
    if (!('url' in result)) return result.refused === 'signed out' ? 'signedOut' : result.refused;
    try {
      await Linking.openURL(result.url);
      return 'opened';
    } catch {
      return 'offline';
    }
  }

  async function buy(url: string, sessionToken: string) {
    setOpening(true);
    const next = await open(url, sessionToken);
    setOutcome(next);
    AccessibilityInfo.announceForAccessibility(t(`purchase.${next}`));
    setOpening(false);
  }

  const lastDay = packageId === undefined ? undefined : lastDayOf(entitlements, packageId);
  const account = state.status === 'signed in' && apiUrl !== undefined ? state : undefined;
  const status = (() => {
    if (access === 'granted') {
      return lastDay === undefined
        ? undefined
        : t('purchase.until', { date: writtenDate(lastDay, language) });
    }
    if (access === 'none') return t('purchase.none');
    return access === 'signed out' ? t('purchase.none') : undefined;
  })();

  return (
    <View style={[styles.screen, { direction }]} testID="purchase">
      <BookBar
        kind="back"
        scrolled={scrolled}
        onPress={() => {
          if (router.canGoBack()) router.back();
          else router.replace('/');
        }}
      />
      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: pageMargin * fit,
          paddingTop: 14 * fit,
          paddingBottom: spacing.l * fit,
        }}
        onScroll={(event) => {
          setScrolled(event.nativeEvent.contentOffset.y > 0);
        }}
        scrollEventThrottle={32}
      >
        <AppText accessibilityRole="header" style={styles.title}>
          {t('purchase.title')}
        </AppText>
        {status === undefined ? null : (
          <AppText
            style={[styles.status, { marginTop: spacing.xs * fit }]}
            testID="purchase-access"
          >
            {status}
          </AppText>
        )}
        <WhiteCard testID="purchase-versions">
          <View
            style={[
              styles.ground,
              { width: columns.whole * fit, end: 12 * fit, top: 8 * fit, bottom: 8 * fit },
              { borderRadius: 16 * fit },
            ]}
          />
          <View
            style={[styles.row, { minHeight: 44 * fit, paddingEnd: 12 * fit }]}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
          >
            <View style={styles.fill} />
            <AppText style={[styles.head, { width: columns.free * fit }]}>{t('lock.free')}</AppText>
            <AppText style={[styles.head, styles.whole, { width: columns.whole * fit }]}>
              {t('lock.wholeWay')}
            </AppText>
          </View>
          <Row
            part="practice"
            name={t('home.parts.practice')}
            what={t('purchase.practice')}
            held={versions.practice}
          />
          <Hairline start={64} />
          <Row
            part="exam"
            name={t('home.parts.exam')}
            what={t('purchase.exam')}
            held={versions.exam}
          />
          <Hairline start={64} />
          <Row
            part="book"
            name={t('home.parts.book')}
            what={t('purchase.moment')}
            held={versions.moment}
          />
          <Hairline start={64} />
          {versions.signs.whole === 0 ? null : (
            <>
              <Row
                part="signs"
                name={t('home.parts.signs')}
                what={t('purchase.signs')}
                held={versions.signs}
              />
              <Hairline start={64} />
            </>
          )}
          <Row
            part="coach"
            name={t('coach.conversations.title')}
            what={t('purchase.coach')}
            held={versions.coach}
          />
        </WhiteCard>
      </ScrollView>
      {access === 'signed out' && apiUrl !== undefined ? (
        <BookFooter
          label={t('account.signIn')}
          onPress={() => {
            router.push(signInFromOffer(target));
          }}
          testID="purchase-sign-in"
        />
      ) : access === 'none' && account !== undefined ? (
        <BookFooter
          label={t('purchase.buy')}
          disabled={opening}
          quiet={outcome === undefined ? undefined : t(`purchase.${outcome}`)}
          onPress={() => {
            if (apiUrl !== undefined) void buy(apiUrl, account.token);
          }}
          testID="purchase-buy"
        />
      ) : null}
    </View>
  );
}

/** What the free version and Hela vägen hold of one part, as two numbers in their columns. */
function Row({
  part,
  name,
  what,
  held,
}: {
  part: RowPart;
  name: string;
  /** What the numbers count, such as frågor i provet. */
  what: string;
  held: Held;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  return (
    <View
      accessible
      accessibilityLabel={t('purchase.row', { name, what, ...held })}
      style={[styles.row, { minHeight: 64 * fit, paddingHorizontal: 12 * fit }]}
    >
      <View style={{ marginEnd: 12 * fit }}>
        <RowArt part={part} />
      </View>
      <View style={styles.fill}>
        <AppText style={styles.name}>{name}</AppText>
        <AppText style={styles.what}>{what}</AppText>
      </View>
      <AppText style={[styles.number, { width: columns.free * fit }]}>{held.free}</AppText>
      <AppText style={[styles.number, styles.whole, { width: columns.whole * fit }]}>
        {held.whole}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colours.background,
  },
  title: {
    fontSize: partSizes.page,
    fontWeight: '600',
  },
  status: {
    color: colours.mutedText,
  },
  // The column of Hela vägen stands on a soft ground, which joins its numbers to its name.
  ground: {
    position: 'absolute',
    backgroundColor: colours.selected,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  fill: {
    flex: 1,
    minWidth: 0,
  },
  head: {
    color: colours.mutedText,
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  name: {
    fontSize: fontSizes.body,
    lineHeight: 22,
    fontWeight: '600',
  },
  what: {
    color: colours.mutedText,
    fontSize: 14,
    lineHeight: 20,
  },
  number: {
    fontSize: 20,
    lineHeight: 26,
    fontWeight: '600',
    textAlign: 'center',
  },
  whole: {
    color: colours.accent,
  },
});
