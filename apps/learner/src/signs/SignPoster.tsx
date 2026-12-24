// The signs of a group as on a poster (S46, D-196): three columns of
// pictures, each with the symbol of what the learner knows of it on its
// corner. A new sign has none. The name and the meaning stand in the sign's
// sheet (S47), and screen readers hear the name and the state here.
import type { SignRecord } from '@teoriproffs/core';
import type { StoredRoadSign } from '@teoriproffs/local-store';
import { StyleSheet, View } from 'react-native';

import { useFit } from '../design/fit';
import { Pressable } from '../design/Pressable';
import { colours } from '../design/tokens';
import { textIn } from '../i18n/contentText';
import { useLanguage } from '../i18n/LanguageProvider';

import { SignPicture } from './SignPicture';
import { SignCorner, useSignStateWord } from './SignState';

/** How many signs stand in a row of the poster. */
const columns = 3;

/** The room between two signs of the poster, in dp at a fit of 1. */
const posterGap = 12;

/** The rows of the poster. */
export function posterRows(signs: readonly StoredRoadSign[]): StoredRoadSign[][] {
  return Array.from({ length: Math.ceil(signs.length / columns) }, (_, row) =>
    signs.slice(row * columns, (row + 1) * columns),
  );
}

interface PosterRowProps {
  signs: readonly StoredRoadSign[];
  records: ReadonlyMap<string, SignRecord>;
  onOpen: (signId: string) => void;
}

export function PosterRow({ signs, records, onOpen }: PosterRowProps) {
  const { language } = useLanguage();
  const fit = useFit();
  const stateWord = useSignStateWord();
  return (
    <View style={[styles.row, { gap: posterGap * fit, marginTop: posterGap * fit }]}>
      {signs.map((sign) => {
        const state = records.get(sign.id)?.state ?? 'new';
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
              styles.cell,
              { height: 104 * fit, borderRadius: 18 * fit },
              pressed && styles.pressed,
            ]}
            testID={`sign-${sign.id}`}
          >
            <SignPicture sign={sign} room={[90, 72]} testID={`sign-${sign.id}-picture`} />
            <SignCorner state={state} size={24} out={4} />
          </Pressable>
        );
      })}
      {/* A row that is not full keeps the width of its signs. */}
      {Array.from({ length: columns - signs.length }, (_, place) => (
        <View key={place} style={styles.empty} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
  },
  cell: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colours.surface,
    boxShadow: '0 1px 2px rgba(30, 42, 59, 0.05), 0 6px 16px rgba(30, 42, 59, 0.06)',
  },
  pressed: {
    backgroundColor: colours.pressed,
  },
  empty: {
    flex: 1,
  },
});
