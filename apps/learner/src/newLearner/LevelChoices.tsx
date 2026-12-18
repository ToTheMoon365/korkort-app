import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Choice } from '../design/Choice';
import { useFit } from '../design/fit';
import { spacing } from '../design/tokens';

import { levels, type Level } from './answers';

/**
 * The level question of S31 (D-140): three options, each with what it means
 * for practice, as new-learner-flow-v2.png draws them. None is chosen until
 * the learner taps one, and without a choice practice starts with the basics
 * (SWR-APP-155).
 */
export function LevelChoices({
  chosen,
  onChoose,
}: {
  chosen: Level | '';
  onChoose: (level: Level) => void;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  return (
    <View
      accessibilityRole="radiogroup"
      style={[
        styles.list,
        { gap: (spacing.s + spacing.xs) * fit, marginTop: (spacing.l + spacing.xs) * fit },
      ]}
      testID="level-choices"
    >
      {levels.map((level) => (
        <Choice
          key={level}
          role="radio"
          label={t(`newLearner.levels.${level}`)}
          detail={t(`newLearner.levels.${level}Detail`)}
          checked={chosen === level}
          onPress={() => {
            onChoose(level);
          }}
          testID={`level-${level}`}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: {
    flexDirection: 'column',
  },
});
