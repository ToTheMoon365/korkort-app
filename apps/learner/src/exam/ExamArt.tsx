import { StyleSheet, View } from 'react-native';

import { useFit } from '../design/fit';
import { PartDrawing } from '../home/PartDrawing';

/** Prov's drawing over the title of a sheet of the exam, as over the start of one (S11). */
export function ExamArt() {
  const fit = useFit();
  return (
    <View
      style={[styles.art, { width: 56 * fit, height: 56 * fit, borderRadius: 15 * fit }]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <PartDrawing part="exam" size={56 * fit} />
    </View>
  );
}

const styles = StyleSheet.create({
  art: {
    overflow: 'hidden',
  },
});
