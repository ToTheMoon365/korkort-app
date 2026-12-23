// S44 The end of a round of road signs (D-189, D-196, SWR-APP-283), in the
// pattern of the end of a practice session: how many signs the learner had
// right at the first try and how many they know now, the signs of the round
// with their new states, the missed ones first, and Din plan with the
// minutes of today. A sign opens in its sheet (S47). Klar goes back to where
// the round began, and Öva 10 till starts the next one.
import { studiedActivities, type Database, type InstalledRelease } from '@teoriproffs/local-store';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View } from 'react-native';

import type { Offer } from '../access/offer';
import { useOffer } from '../access/useAccess';
import { BookBar, PartTag } from '../book/BookBar';
import { BookFooter } from '../book/BookFooter';
import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { Pressable } from '../design/Pressable';
import { colours, meaningColours, pageMargin, partSizes, spacing } from '../design/tokens';
import { CardRow, WhiteCard } from '../design/WhiteCard';
import { PartDrawing } from '../home/PartDrawing';
import { partColours } from '../home/parts';
import { usePlanToday } from '../home/planNext';
import { textIn } from '../i18n/contentText';
import { useLanguage } from '../i18n/LanguageProvider';
import { learnerAnswers } from '../newLearner/answers';
import { planOfToday } from '../plan/planFacts';
import { sessionOf } from '../plan/planView';
import { HeroCard, ProgressMeter } from '../practice/HeroCard';
import { useStore } from '../store/StoreProvider';

import { endStates, roundEndOf, type RoundEnd } from './roundEnd';
import { readSignFacts } from './signFacts';
import { SignPicture, signGround } from './SignPicture';
import { SignSheet } from './SignSheet';
import { SignCorner, SignTally, useSignStateWord } from './SignState';

const look = partColours.signs;

/** How many signs stand in a row. */
const columns = 5;

interface EndOfRoundProps {
  release: InstalledRelease;
  roundId: string;
  /** How many signs the next round has, or undefined when it would only have the same signs again. */
  more: number | undefined;
  onDone: () => void;
  onGoOn: () => void;
  onPlan: () => void;
}

/** What the end reads from the device, once the round's study time is kept. */
function readEnd(db: Database, release: InstalledRelease, offer: Offer, roundId: string) {
  const facts = readSignFacts(db, release, offer);
  const studied = studiedActivities(db, release.package, '').find(
    (activity) => activity.activityId === roundId,
  );
  const plan = planOfToday(db, release, learnerAnswers.get(), new Date(), offer);
  return {
    facts,
    end: roundEndOf(facts, roundId),
    minutes: Math.max(1, Math.round(studied?.minutes ?? 0)),
    session: plan === undefined ? undefined : sessionOf(plan),
  };
}

export function EndOfRound({ release, roundId, more, onDone, onGoOn, onPlan }: EndOfRoundProps) {
  const { t } = useTranslation();
  const { direction } = useLanguage();
  const db = useStore();
  const offer = useOffer();
  const fit = useFit();
  const [read, setRead] = useState(() => readEnd(db, release, offer, roundId));
  // The round's study time is kept as its activity ends, after this first
  // rendering, so the end reads its facts again as it shows.
  useFocusEffect(
    useCallback(() => {
      setRead(readEnd(db, release, offer, roundId));
    }, [db, release, offer, roundId]),
  );
  const [shown, setShown] = useState<string>();
  const { facts, end, minutes, session } = read;
  const planToday = usePlanToday(session);
  const line = useEndLine()(end);
  const figure = t('practice.sessionEnd.figure', { right: end.right, total: end.signs.length });

  return (
    <View style={[styles.screen, { direction }]} testID="round-end">
      <BookBar kind="close" onPress={onDone} scrolled={false}>
        <PartTag label={t('home.parts.signs')} pill={look.pill} ink={look.ink} />
      </BookBar>
      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: pageMargin * fit,
          paddingTop: 14 * fit,
          paddingBottom: spacing.l * fit,
        }}
      >
        <AppText accessibilityRole="header" style={styles.title}>
          {t('signs.end.title')}
        </AppText>
        <AppText style={[styles.subtitle, { marginTop: spacing.xs * fit }]} testID="round-end-sub">
          {t('signs.end.subtitle', {
            signs: t('signs.count', { count: end.signs.length }),
            minutes: t('practice.sessionEnd.minutes', { count: minutes }),
          })}
        </AppText>
        <HeroCard
          label={t('signs.end.firstTry')}
          title={figure}
          art={<PartDrawing part="signs" size={56 * fit} />}
          meter={<ProgressMeter share={end.known / end.total} testID="round-end-known" />}
          figure={t('practice.page.ofCount', { done: end.known, total: end.total })}
          figureColour={end.known === end.total ? meaningColours.good.ink : colours.text}
          line={line}
          spoken={`${t('signs.end.firstTry')}: ${figure}. ${t('signs.page.knownSpoken', { known: end.known, total: end.total })} ${line}`}
          look={look}
          testID="round-end-card"
        />
        <WhiteCard title={t('signs.end.signs')} padded>
          <EndSigns end={end} onOpen={setShown} />
          <SignTally
            counts={end.counts}
            states={endStates.filter((state) => end.counts[state] > 0)}
            over={14}
            testID="round-end-tally"
          />
          <View style={{ height: 6 * fit }} />
        </WhiteCard>
        {planToday === undefined ? null : (
          <WhiteCard>
            <CardRow
              ink={look.ink}
              art={
                <View style={[styles.art, { borderRadius: 12 * fit }]}>
                  <PartDrawing part="plan" size={44 * fit} share={planToday.today?.share ?? 0} />
                </View>
              }
              name={t('home.parts.plan')}
              line={planToday.line}
              onPress={onPlan}
              testID="round-end-plan"
            />
          </WhiteCard>
        )}
      </ScrollView>
      <BookFooter
        label={t('practice.sessionEnd.done')}
        onPress={onDone}
        link={{
          label: more === undefined ? t('signs.end.again') : t('signs.end.more', { count: more }),
          onPress: onGoOn,
          testID: 'round-go-on',
        }}
        testID="round-done"
      />
      <SignSheet
        signs={end.signs.map(({ sign }) => sign)}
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

/** The line of the card: how many more signs the learner knows, or else how the round moved them on. */
function useEndLine(): (end: RoundEnd) => string {
  const { t } = useTranslation();
  return ({ gained, started, counts }) => {
    if (gained > 0) return t('signs.end.gained', { count: gained });
    if (started > 0) return t('signs.end.started', { count: started });
    return t(counts.missed > 0 ? 'signs.end.comeBack' : 'signs.end.kept');
  };
}

/** The signs of the round, five in a row, each with the symbol of its new state on its corner. */
function EndSigns({ end, onOpen }: { end: RoundEnd; onOpen: (signId: string) => void }) {
  const { language } = useLanguage();
  const fit = useFit();
  const stateWord = useSignStateWord();
  const rows = Array.from({ length: Math.ceil(end.signs.length / columns) }, (_, row) =>
    end.signs.slice(row * columns, (row + 1) * columns),
  );
  return (
    <View style={{ gap: 12 * fit, marginTop: 4 * fit }} testID="round-end-signs">
      {rows.map((row, index) => (
        <View key={index} style={[styles.row, { gap: 12 * fit }]}>
          {row.map(({ sign, state }) => {
            const name = textIn(sign.name, language);
            return (
              <Pressable
                key={sign.id}
                accessibilityRole="button"
                accessibilityLabel={`${name.text}, ${stateWord(state)}`}
                accessibilityLanguage={name.language}
                onPress={() => {
                  onOpen(sign.id);
                }}
                style={({ pressed }) => [
                  styles.sign,
                  { height: 56 * fit, borderRadius: 14 * fit },
                  pressed && styles.pressed,
                ]}
                testID={`round-end-sign-${sign.id}`}
              >
                <SignPicture sign={sign} room={[42, 42]} />
                <SignCorner state={state} size={20} out={5} />
              </Pressable>
            );
          })}
          {Array.from({ length: columns - row.length }, (_, place) => (
            <View key={place} style={styles.empty} />
          ))}
        </View>
      ))}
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
  art: {
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
  },
  sign: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: signGround,
  },
  pressed: {
    backgroundColor: colours.divider,
  },
  empty: {
    flex: 1,
  },
});
