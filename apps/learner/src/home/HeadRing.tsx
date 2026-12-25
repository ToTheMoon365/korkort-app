// The learner's card in its ring on the blue head of Home (C36), of Framsteg
// and of the settings (C57): the green arc is the likely score, and the dot on
// the track is the pass mark.
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSharedValue } from 'react-native-reanimated';

import { useFit } from '../design/fit';
import { colours } from '../design/tokens';
import { CardRing, cardInRing } from '../newLearner/CardRing';
import { LearnerCard } from '../newLearner/LearnerCard';
import { useLearnerOnCard, type OnCard } from '../newLearner/learnerOnCard';

import { headColours, headMeasures, ringGreen } from './headField';
import type { Standing } from './home';

interface HeadRingProps extends OnCard {
  /** Whether nobody is signed in, whose card has nothing on it. */
  nobody?: boolean;
  standing: Standing;
  /** How far the ring has filled, from 0 to 1. */
  ring: number;
}

export function HeadRing({ name, picture, test, nobody = false, standing, ring }: HeadRingProps) {
  const card = useLearnerOnCard({ name, picture, test });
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
        <LearnerCard width={place.width} {...(nobody ? {} : card)} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    position: 'absolute',
  },
});
