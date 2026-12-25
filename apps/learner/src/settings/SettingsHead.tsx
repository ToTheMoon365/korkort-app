import Pencil from 'lucide-react-native/icons/pencil';
import UserRound from 'lucide-react-native/icons/user-round';
import { useTranslation } from 'react-i18next';
import { StyleSheet, useWindowDimensions } from 'react-native';
import type { SharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { partSizes } from '../design/tokens';
import type { Growth } from '../home/growth';
import { leastHeadHeight } from '../home/headField';
import { HeadRing } from '../home/HeadRing';
import { ringShare, type Standing } from '../home/home';
import {
  besideRing,
  HeadLine,
  HeadWordsBox,
  lineRoom,
  PageHeadBox,
  PageHeadField,
  pageHeadMeasures,
  PageRing,
  usePageHead,
} from '../home/PageHead';
import type { LearnerAnswers } from '../newLearner/answers';

import { HeadPill } from './HeadPill';

/** The title in dp at a fit of 1: its line, and what is under it before the way to the card. */
const title = { height: 36, under: 10, small: 20 } as const;
/** The most letters that the title has room for in its full size beside the ring. */
const longest = { name: 14, words: 16 } as const;

/** The title of the head: the learner's name, or what an account is for (SWR-APP-318). */
export function useSettingsTitle(learner: LearnerAnswers, nobody: boolean): string {
  const { t } = useTranslation();
  if (nobody) return t('settings.head.noAccount');
  const name = learner.name.trim();
  return name === '' ? t('settings.card') : name;
}

/**
 * The head of the settings (S24): Home's, which stands still as the settings
 * open (C57), with the learner's name and the way to their card, or without an
 * account what it is for and the way in. It speaks and takes the touches
 * through the page under it.
 */
export function SettingsHead({
  learner,
  nobody,
  standing,
  words,
  pressed,
  scroll,
  growth,
}: {
  learner: LearnerAnswers;
  /** Whether nobody is signed in. */
  nobody: boolean;
  standing: Standing;
  words: string;
  /** Whether the learner presses the head, which shows on the way that it leads. */
  pressed: boolean;
  scroll: SharedValue<number>;
  growth: Growth;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  const { width } = useWindowDimensions();
  const { top } = useSafeAreaInsets();
  const height = Math.round(top + leastHeadHeight * fit);
  const head = usePageHead({ height, scroll, growth });
  const wordsTop = top + pageHeadMeasures.words * fit;
  const room = lineRoom(head, { top: wordsTop, statusBar: top, fit });
  const beside = besideRing(width, fit);
  const small = Array.from(words).length > (nobody ? longest.words : longest.name);
  return (
    <PageHeadBox height={height} testID="settings-head">
      <PageHeadField head={head} stands />
      <HeadWordsBox head={head} top={wordsTop} width={beside} testID="settings-words">
        <HeadLine room={room} style={[styles.title, { height: title.height * fit }]}>
          <AppText
            style={[styles.name, small && { fontSize: title.small }]}
            numberOfLines={1}
            testID="settings-name"
          >
            {words}
          </AppText>
        </HeadLine>
        <HeadLine room={room} style={{ marginTop: title.under * fit, maxWidth: beside }}>
          <HeadPill
            icon={nobody ? UserRound : Pencil}
            label={nobody ? t('account.signIn') : t('settings.head.change')}
            pressed={pressed}
            testID="settings-pill"
          />
        </HeadLine>
      </HeadWordsBox>
      <PageRing head={head}>
        <HeadRing
          name={learner.name.trim()}
          picture={learner.picture}
          test={learner.test}
          nobody={nobody}
          standing={standing}
          ring={ringShare(standing)}
        />
      </PageRing>
    </PageHeadBox>
  );
}

const styles = StyleSheet.create({
  title: {
    justifyContent: 'center',
    maxWidth: '100%',
  },
  name: {
    fontSize: partSizes.page,
    fontWeight: '600',
  },
});
