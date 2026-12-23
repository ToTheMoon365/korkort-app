import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { footRoom } from '../book/BookFooter';
import { Button } from '../design/Button';
import { useFit } from '../design/fit';
import { examSkipHaptic, examStepHaptic } from '../design/haptics';
import { colours } from '../design/tokens';

/** The room between the two buttons, in dp at a fit of 1: that between two answers. */
const between = 10;

interface StepFooterProps {
  /** Goes to the question before, which the first question lacks. */
  onPrevious: (() => void) | undefined;
  next: {
    label: string;
    onPress: () => void;
    /** Whether the way on leaves the question without an answer, as Hoppa över, and then stands in white. */
    skips?: boolean;
    testID: string;
  };
  /** Whether the feedback stands behind the foot, whose colour then shows through. */
  onFeedback?: boolean;
}

/**
 * The foot of a question in an exam (S12) and in its review (S15): Föregående
 * and the way on side by side, at the place of a page's main button (D-187).
 * Both keep their places on every question, so Föregående waits on the first.
 * Each gives a light tick, and a way on that leaves the question without an
 * answer gives the thud of Hoppa över (SWR-APP-257).
 */
export function StepFooter({ onPrevious, next, onFeedback = false }: StepFooterProps) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const fit = useFit();
  const skips = next.skips === true;
  return (
    <View
      style={[
        styles.row,
        footRoom(insets.bottom, fit),
        { gap: between * fit },
        !onFeedback && styles.solid,
      ]}
      testID="action-bar"
    >
      <Button
        half
        variant="white"
        label={t('exam.previous')}
        onPress={() => {
          examStepHaptic();
          onPrevious?.();
        }}
        disabled={onPrevious === undefined}
        testID="previous"
      />
      <Button
        half
        variant={skips ? 'white' : 'primary'}
        label={next.label}
        onPress={() => {
          if (skips) examSkipHaptic();
          else examStepHaptic();
          next.onPress();
        }}
        testID={next.testID}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
  },
  solid: {
    backgroundColor: colours.background,
  },
});
