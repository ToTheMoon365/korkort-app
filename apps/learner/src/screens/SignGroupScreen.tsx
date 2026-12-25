// S46 A group of road signs (D-189, D-196): how to know the group on the
// road, how the learner stands with its signs, the lesson about it, and its
// signs as on a poster, each with the symbol of what the learner knows of it
// (SWR-APP-280). A sign opens in its sheet (S47), and the button starts a
// round with the signs of the group. A group that comes with Hela vägen says so
// in the free version (SWR-APP-262).
import { freeMoments } from '@teoriproffs/core';
import {
  lessonOf,
  publishedMoments,
  type Database,
  type InstalledRelease,
} from '@teoriproffs/local-store';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, StyleSheet, View } from 'react-native';

import type { Access } from '../access/access';
import { AccessGate } from '../access/AccessGate';
import { LockedPage } from '../access/LockedPage';
import { useExplainLock } from '../access/LockProvider';
import { momentLock } from '../access/locks';
import type { Offer } from '../access/offer';
import { useAccess, useOffer } from '../access/useAccess';
import { readingMinutes } from '../book/book';
import { BookFooter } from '../book/BookFooter';
import { ContentText } from '../design/ContentText';
import { Fit, useFit } from '../design/fit';
import { MessageScreen } from '../design/MessageScreen';
import { colours, pageMargin, partSizes, spacing } from '../design/tokens';
import { CardRow, WhiteCard } from '../design/WhiteCard';
import { PartDrawing } from '../home/PartDrawing';
import { partColours } from '../home/parts';
import { textIn } from '../i18n/contentText';
import { useLanguage } from '../i18n/LanguageProvider';
import { HeroCard } from '../practice/HeroCard';
import { useStudyPackage } from '../practice/useStudyPackage';
import { sentenceRows } from '../signs/sentences';
import { canPractise, readSignFacts, type SignGroup } from '../signs/signFacts';
import { SignTile } from '../signs/SignPicture';
import { PosterRow, posterRows } from '../signs/SignPoster';
import { SignsBar } from '../signs/SignsBar';
import { SignSheet } from '../signs/SignSheet';
import { signStateColours, signStates, SignTally, useSpokenTally } from '../signs/SignState';
import { useStore } from '../store/StoreProvider';
import { useSyncRevision } from '../sync/SyncProvider';

const look = partColours.signs;

export function SignGroupScreen() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const release = useStudyPackage();
  const revision = useSyncRevision();
  if (release === undefined) return <MessageScreen message={t('start.noContent')} />;
  return (
    <AccessGate what="signs" freeTier target={{ pathname: '/signs/group', params: { id } }}>
      <Fit>
        <Group key={`${id}-${String(revision)}`} release={release} id={id} />
      </Fit>
    </AccessGate>
  );
}

/** What S46 reads from the device, again each time it comes into view. */
function readGroup(
  db: Database,
  release: InstalledRelease,
  offer: Offer,
  access: Access,
  id: string,
) {
  const facts = readSignFacts(db, release, offer);
  const group = facts.groups.find(({ category }) => category.id === id);
  return { facts, group, lesson: lessonAbout(db, release, access, group) };
}

/** The lesson of the moment about the group, when the release has one, and whether it is locked. */
function lessonAbout(
  db: Database,
  release: InstalledRelease,
  access: Access,
  group: SignGroup | undefined,
) {
  const moment = group?.category.moment;
  if (moment === undefined) return undefined;
  const lesson = lessonOf(db, release.package, moment);
  if (lesson === undefined) return undefined;
  const free = freeMoments(publishedMoments(db, release.package)).has(moment);
  const lock = momentLock(access, free);
  return lock === 'hidden'
    ? undefined
    : { moment, minutes: readingMinutes(lesson), locked: lock === 'locked' };
}

function Group({ release, id }: { release: InstalledRelease; id: string }) {
  const { t } = useTranslation();
  const { direction, language } = useLanguage();
  const router = useRouter();
  const db = useStore();
  const offer = useOffer();
  const access = useAccess();
  const explainLock = useExplainLock();
  const fit = useFit();
  const [page, setPage] = useState(() => readGroup(db, release, offer, access, id));
  useFocusEffect(
    useCallback(() => {
      setPage(readGroup(db, release, offer, access, id));
    }, [db, release, offer, access, id]),
  );
  const [scrolled, setScrolled] = useState(false);
  /** The sign in the sheet. */
  const [shown, setShown] = useState<string>();
  const { facts, group, lesson } = page;

  if (group === undefined) return <MessageScreen message={t('signs.none')} />;
  if (!group.open) {
    return <LockedPage what="signs" target={{ pathname: '/signs/group', params: { id } }} />;
  }
  const name = textIn(group.category.name, language);
  const about = textIn(group.category.about, language);
  // In the middle of the button's words, the name begins with a small letter.
  const inText = name.text.charAt(0).toLocaleLowerCase(name.language) + name.text.slice(1);

  return (
    <View style={[styles.screen, { direction }]} testID="sign-group">
      <SignsBar
        scrolled={scrolled}
        onBack={() => {
          if (router.canGoBack()) router.back();
          else router.replace('/signs');
        }}
      />
      {/* The rows under the first ones are drawn as the learner scrolls. */}
      <FlatList
        data={posterRows(group.signs)}
        keyExtractor={(row) => row[0]?.id ?? ''}
        initialNumToRender={4}
        contentContainerStyle={{
          paddingHorizontal: pageMargin * fit,
          paddingTop: 14 * fit,
          paddingBottom: spacing.l * fit,
        }}
        onScroll={(event) => {
          setScrolled(event.nativeEvent.contentOffset.y > 0);
        }}
        scrollEventThrottle={32}
        ListHeaderComponent={
          <>
            <ContentText language={name.language} accessibilityRole="header" style={styles.title}>
              {name.text}
            </ContentText>
            <ContentText
              language={about.language}
              style={[styles.about, { marginTop: spacing.xs * fit }]}
            >
              {sentenceRows(about.text)}
            </ContentText>
            <GroupCard group={group} />
            {lesson === undefined ? null : (
              <WhiteCard>
                <CardRow
                  ink={look.ink}
                  art={
                    <View style={[styles.art, { borderRadius: 12 * fit }]}>
                      <PartDrawing part="book" size={44 * fit} />
                    </View>
                  }
                  name={t('signs.group.lesson')}
                  line={`${t('home.parts.book')} · ${t('plan.session.minutes', { minutes: lesson.minutes })}`}
                  onPress={() => {
                    const target = {
                      pathname: '/book/lesson',
                      params: { moment: lesson.moment },
                    } as const;
                    if (lesson.locked) explainLock({ what: 'moment', target });
                    else router.push(target);
                  }}
                  testID="sign-group-lesson"
                />
              </WhiteCard>
            )}
            <View style={{ height: spacing.xs * fit }} />
          </>
        }
        renderItem={({ item }) => (
          <PosterRow signs={item} records={facts.records} onOpen={setShown} />
        )}
        testID="sign-poster"
      />
      {canPractise(facts.open) ? (
        <BookFooter
          label={t('signs.page.startGroup', { group: inText })}
          onPress={() => {
            router.push({ pathname: '/signs/practice', params: { group: id } });
          }}
          testID="sign-group-start"
        />
      ) : null}
      <SignSheet
        signs={group.signs}
        shown={shown}
        onShow={setShown}
        onClose={() => {
          setShown(undefined);
        }}
        facts={facts}
        provisions={release.provisions}
      />
    </View>
  );
}

/** How the learner stands with the signs of the group: a part of the bar for each state, and its number. */
function GroupCard({ group }: { group: SignGroup }) {
  const { t } = useTranslation();
  const fit = useFit();
  const spokenTally = useSpokenTally();
  const { counts, face, signs } = group;
  const figure = t('signs.group.figure', { known: counts.known, count: signs.length });
  return (
    <HeroCard
      label={t('signs.group.known')}
      title={figure}
      art={<SignTile sign={face} room={[42, 42]} height={56} ground={colours.surface} />}
      meter={
        <View style={[styles.bar, { gap: 3 * fit }]} testID="sign-group-bar">
          {signStates.map((state) =>
            counts[state] === 0 ? null : (
              <View
                key={state}
                style={[
                  styles.part,
                  {
                    flexGrow: counts[state],
                    height: 10 * fit,
                    borderRadius: 5 * fit,
                    backgroundColor:
                      state === 'new' ? colours.surface : signStateColours[state].mark,
                  },
                ]}
                testID={`sign-group-bar-${state}`}
              />
            ),
          )}
        </View>
      }
      meterHeight={14}
      figure=""
      foot={<SignTally counts={counts} states={signStates} spread over={12} testID="sign-tally" />}
      spoken={`${t('signs.group.known')} ${figure}. ${spokenTally(counts)}`}
      look={look}
      testID="sign-group-card"
    />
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
  about: {
    color: colours.mutedText,
  },
  art: {
    overflow: 'hidden',
  },
  bar: {
    flexDirection: 'row',
  },
  part: {
    flexBasis: 0,
    minWidth: 6,
    boxShadow: 'inset 0 1px 2px rgba(30, 42, 59, 0.06)',
  },
});
