// The small drawing of a part before a row that says what the free version
// or Hela vägen holds, in the popup of the free version (C53) and the offer (S28).
import { StyleSheet, View } from 'react-native';

import { useFit } from '../design/fit';
import { PartDrawing } from '../home/PartDrawing';
import { CoachDrawing } from '../practice/PracticeDrawings';

/** The parts that the free version and Hela vägen hold something of, and the coach. */
export type RowPart = 'practice' | 'exam' | 'book' | 'signs' | 'coach';

/** The drawing at 40 dp. The coach's keeps its mark outside its corner. */
export function RowArt({ part }: { part: RowPart }) {
  const size = 40 * useFit();
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={part === 'coach' ? null : [styles.tile, { borderRadius: size * 0.27 }]}
    >
      {part === 'coach' ? <CoachDrawing size={size} /> : <PartDrawing part={part} size={size} />}
    </View>
  );
}

const styles = StyleSheet.create({
  tile: {
    overflow: 'hidden',
  },
});
