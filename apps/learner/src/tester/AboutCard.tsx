import type { Database } from '@teoriproffs/local-store';
import { useSyncExternalStore } from 'react';
import { Share, StyleSheet, View } from 'react-native';

import { dateOf, dayAndMonth } from '../dates';
import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { colours } from '../design/tokens';
import { WhiteCard } from '../design/WhiteCard';
import { useStudyPackage } from '../practice/useStudyPackage';
import { FootRow } from '../settings/FootRow';
import { useStore } from '../store/StoreProvider';
import { onStudy } from '../sync/changes';
import { useWaitingAnswers } from '../sync/waiting';
import { appVersion } from '../updates/version';

import { contents } from './contents';

/** How many answers to the questions of the package the store has. */
function answersIn(db: Database, packageId: string | undefined): number {
  const [row] = db.getAllSync<{ answers: number }>(
    'SELECT COUNT(*) AS answers FROM answer_events WHERE package = ?',
    [packageId ?? ''],
  );
  return row?.answers ?? 0;
}

const number = new Intl.NumberFormat('sv-SE');

/**
 * Om bygget: what the app is and holds, and Dela, which sends the same facts
 * as text, so that a tester who finds a fault can say in which build it was
 * (SWR-APP-345).
 */
export function AboutCard() {
  const fit = useFit();
  const db = useStore();
  const release = useStudyPackage();
  const answers = useSyncExternalStore(onStudy, () => answersIn(db, release?.package));
  const waiting = useWaitingAnswers();
  const content =
    release === undefined
      ? 'Inget innehåll'
      : `${contents[release.package]?.name ?? release.package}, ${dayAndMonth(dateOf(new Date(release.builtAt)), 'sv')}`;
  const facts = [
    { name: 'Version', value: `${appVersion}, utveckling`, testID: 'fact-version' },
    { name: 'Innehåll', value: content, testID: 'fact-content' },
    { name: 'Svar på telefonen', value: number.format(answers), testID: 'fact-answers' },
    {
      name: 'Synk',
      value: waiting === 0 ? 'Allt är skickat' : `${number.format(waiting)} svar väntar`,
      testID: 'fact-sync',
    },
  ];
  return (
    <WhiteCard
      title="Om bygget"
      foot={
        <FootRow
          label="Dela"
          onPress={() => {
            void Share.share({
              message: facts.map(({ name, value }) => `${name}: ${value}`).join('\n'),
            });
          }}
          testID="share-facts"
        />
      }
      testID="tester-about"
    >
      <View style={{ paddingHorizontal: 16 * fit, paddingBottom: 6 * fit }}>
        {facts.map(({ name, value, testID }, index) => (
          <View
            key={name}
            accessible
            accessibilityLabel={`${name}, ${value}`}
            style={[
              styles.fact,
              { minHeight: 40 * fit, gap: 12 * fit },
              index > 0 && { borderTopWidth: fit },
            ]}
            testID={testID}
          >
            <AppText style={styles.name}>{name}</AppText>
            <AppText style={styles.value}>{value}</AppText>
          </View>
        ))}
      </View>
    </WhiteCard>
  );
}

const styles = StyleSheet.create({
  fact: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopColor: '#f0ebe3',
  },
  name: {
    flexShrink: 1,
    color: colours.mutedText,
    fontSize: 15,
    lineHeight: 22,
  },
  value: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '600',
  },
});
