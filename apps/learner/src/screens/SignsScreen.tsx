// S18 Vägmärken (D-189, D-196): the page of the road signs, behind its door
// on Home, in the pattern of Övning (S43). The card on top names what Öva
// skyltar starts and shows the signs that come next (SWR-APP-277). Under it
// stand the groups, each with its typical sign and how many of its signs the
// learner knows (SWR-APP-278), and AI-coachen when the learner has asked it
// about signs (SWR-APP-239). The magnifier finds any sign (SWR-APP-279). The
// free version has the signs of the first group, with the way to the others
// (SWR-APP-267).
import type { Database, InstalledRelease } from '@teoriproffs/local-store';
import { useFocusEffect, useRouter } from 'expo-router';
import Search from 'lucide-react-native/icons/search';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View } from 'react-native';

import { AccessGate } from '../access/AccessGate';
import { useExplainLock } from '../access/LockProvider';
import type { Offer } from '../access/offer';
import { UnlockRow } from '../access/UnlockRow';
import { useOffer } from '../access/useAccess';
import { BookFooter } from '../book/BookFooter';
import { useCountWord } from '../book/stateWords';
import { readConversations } from '../coach/conversations';
import { AppText } from '../design/AppText';
import { Fit, useFit } from '../design/fit';
import { Icon } from '../design/Icon';
import { MessageScreen } from '../design/MessageScreen';
import { RoundTool } from '../design/RoundTool';
import { colours, pageMargin, partSizes, spacing } from '../design/tokens';
import { CardRow, WhiteCard } from '../design/WhiteCard';
import { partColours } from '../home/parts';
import { textIn } from '../i18n/contentText';
import { useLanguage } from '../i18n/LanguageProvider';
import { CoachDrawing } from '../practice/PracticeDrawings';
import { useStudyPackage } from '../practice/useStudyPackage';
import { canPractise, readSignFacts, signCardOf } from '../signs/signFacts';
import { SignGroups } from '../signs/SignGroups';
import { SignsBar } from '../signs/SignsBar';
import { SignsCard } from '../signs/SignsCard';
import { useStore } from '../store/StoreProvider';
import { useSyncRevision } from '../sync/SyncProvider';

const look = partColours.signs;

export function SignsScreen() {
  return (
    <AccessGate what="signs" freeTier target={{ pathname: '/signs' }}>
      <Fit>
        <Signs />
      </Fit>
    </AccessGate>
  );
}

function Signs() {
  const { t } = useTranslation();
  const release = useStudyPackage();
  // The page reads what it shows again after a sync, which may bring another account's answers.
  const revision = useSyncRevision();
  if (release === undefined) return <MessageScreen message={t('start.noContent')} />;
  return <SignsOfPackage key={revision} release={release} />;
}

/** What S18 reads from the device, again each time it comes into view. */
function readPage(db: Database, release: InstalledRelease, offer: Offer) {
  const facts = readSignFacts(db, release, offer);
  return {
    facts,
    card: facts.open.length === 0 ? undefined : signCardOf(facts, Date.now()),
    conversations: readConversations(db, release.package).filter((one) => one.aboutRoadSigns)
      .length,
  };
}

function SignsOfPackage({ release }: { release: InstalledRelease }) {
  const { t } = useTranslation();
  const { direction, language } = useLanguage();
  const router = useRouter();
  const db = useStore();
  const offer = useOffer();
  const explainLock = useExplainLock();
  const fit = useFit();
  const countWord = useCountWord();
  // The answers change in a round, so the page is read again each time it
  // comes into view, in state and effects, because the React Compiler may
  // reuse a value computed while rendering.
  const [page, setPage] = useState(() => readPage(db, release, offer));
  useFocusEffect(
    useCallback(() => {
      setPage(readPage(db, release, offer));
    }, [db, release, offer]),
  );
  const [scrolled, setScrolled] = useState(false);
  const { facts, card, conversations } = page;
  const { all, open, groups } = facts;
  const free = groups.find((group) => group.open);

  function explain() {
    explainLock({ what: 'signs', target: { pathname: '/signs' } });
  }

  return (
    <View style={[styles.screen, { direction }]} testID="signs">
      <SignsBar
        scrolled={scrolled}
        onBack={() => {
          if (router.canGoBack()) router.back();
          else router.replace('/');
        }}
        tool={
          all.length === 0 ? undefined : (
            <RoundTool
              label={t('signs.search.open')}
              onPress={() => {
                router.push('/signs/search');
              }}
              testID="signs-search"
            >
              <Icon icon={Search} colour={colours.text} size={20} />
            </RoundTool>
          )
        }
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
          {t('signs.page.title')}
        </AppText>
        <AppText style={[styles.subtitle, { marginTop: spacing.xs * fit }]}>
          {card === undefined
            ? t('signs.none')
            : t('signs.page.subtitle', {
                signs: t('signs.count', { count: all.length }),
                groups: t('signs.page.groupCount', {
                  count: groups.length,
                  word: countWord(groups.length),
                }),
              })}
        </AppText>
        {card === undefined ? null : (
          <>
            <SignsCard card={card} />
            {open.length === all.length || free === undefined ? null : (
              <UnlockRow
                title={t('signs.unlockAll', { number: all.length })}
                line={t('signs.freeGroup', { group: textIn(free.category.name, language).text })}
                look={look}
                onPress={explain}
                testID="signs-unlock"
              />
            )}
            <SignGroups
              groups={groups}
              onOpen={({ category }) => {
                router.push({ pathname: '/signs/group', params: { id: category.id } });
              }}
              onLocked={explain}
            />
          </>
        )}
        {conversations === 0 ? null : (
          <WhiteCard>
            <CardRow
              ink={look.ink}
              art={<CoachDrawing size={44 * fit} colours={look} />}
              name={t('coach.conversations.title')}
              line={t('coach.conversations.roadSignCount', { count: conversations })}
              onPress={() => {
                router.push({ pathname: '/coach/conversations', params: { part: 'signs' } });
              }}
              testID="coach-conversations-link"
            />
          </WhiteCard>
        )}
      </ScrollView>
      {canPractise(open) ? (
        <BookFooter
          label={t('signs.page.start')}
          onPress={() => {
            router.push('/signs/practice');
          }}
          testID="signs-start"
        />
      ) : null}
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
  subtitle: {
    color: colours.mutedText,
  },
});
