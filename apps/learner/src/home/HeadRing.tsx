// The learner's card in its ring on the blue head of Home (C36) and of Framsteg
// (C57): the green arc is the likely score, and the dot on the track is the
// pass mark.
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { useSharedValue } from 'react-native-reanimated';

import { dayAndMonth } from '../dates';
import { useFit } from '../design/fit';
import { colours } from '../design/tokens';
import { useLanguage } from '../i18n/LanguageProvider';
import { initialOf } from '../newLearner/answers';
import type { AvatarId } from '../newLearner/avatars';
import { CardRing, cardInRing } from '../newLearner/CardRing';
import { LearnerCard } from '../newLearner/LearnerCard';

import { headColours, headMeasures, ringGreen } from './headField';
import type { Standing } from './home';

/** What the card shows of the learner. */
export interface HeadLearner {
  name: string;
  picture: AvatarId | '';
  /** The day of the test, such as 2027-03-14, or an empty string. */
  test: string;
}

interface HeadRingProps extends HeadLearner {
  standing: Standing;
  /** How far the ring has filled, from 0 to 1. */
  ring: number;
}

export function HeadRing({ name, picture, test, standing, ring }: HeadRingProps) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const size = headMeasures.ring * useFit();
  const filled = useSharedValue(ring);
  useEffect(() => {
    filled.set(ring);
  }, [filled, ring]);
  const place = cardInRing(0, 0, size);
  const mark =
    standing.kind === 'score'
      ? {
          at: standing.passMark / standing.scored,
          colour: standing.expected >= standing.passMark ? ringGreen : headColours.ink,
        }
      : undefined;
  return (
    <View style={{ width: size, height: size }}>
      <CardRing
        size={size}
        filled={filled}
        colours={{ disc: colours.surface, track: headColours.track, arc: ringGreen }}
        mark={mark}
      />
      <View style={[styles.card, { left: place.x, top: place.y }]}>
        <LearnerCard
          width={place.width}
          name={name}
          letter={initialOf(name)}
          picture={picture}
          licence={{ mark: 'B', name: t('welcome.packages.car'), vehicle: 'car' }}
          test={test === '' ? '' : t('newLearner.testOnCard', { day: dayAndMonth(test, language) })}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    position: 'absolute',
  },
});
