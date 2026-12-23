// A short note under the bar of a question, which says what the learner just
// did with a round tool, such as Sparad (the PO, 2026-12-22) or that a marked
// question is in the overview of the exam (S12, D-184). It fades in, stands
// for a moment and fades out. Its place never moves the page.
import type { LucideIcon } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';

import { AppText } from './AppText';
import { useFit } from './fit';
import { Icon } from './Icon';
import { colours, spacing } from './tokens';

/** How long a note stands, in milliseconds. */
const stays = 1800;

interface Note {
  text: string;
  icon: LucideIcon;
  /** When the note came, so that a new note fades in in place of the one before it. */
  at: number;
}

/** The note that shows now, with a function that shows a new one, or none. */
export function useShortNote(): [Note | undefined, (note: Omit<Note, 'at'> | undefined) => void] {
  const [note, setNote] = useState<Note>();
  useEffect(() => {
    if (note === undefined) return undefined;
    const timer = setTimeout(() => {
      setNote(undefined);
    }, stays);
    return () => {
      clearTimeout(timer);
    };
  }, [note]);
  return [
    note,
    (next) => {
      setNote(next === undefined ? undefined : { ...next, at: Date.now() });
    },
  ];
}

interface ShortNoteProps {
  note: Note | undefined;
  /** Where the note stands: right under the bar. */
  top: number;
  /** The colour of its ground, behind white text. */
  ground: string;
  testID: string;
}

/** The note itself. Screen readers hear it through an announcement when it comes, so they skip it here. */
export function ShortNote({ note, top, ground, testID }: ShortNoteProps) {
  const fit = useFit();
  if (note === undefined) return null;
  return (
    <View style={[styles.place, { top: top + spacing.s * fit }]}>
      <Animated.View
        key={note.at}
        entering={FadeIn.duration(160)}
        exiting={FadeOut.duration(200)}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={[
          styles.note,
          {
            gap: spacing.s * fit,
            minHeight: 36 * fit,
            borderRadius: 18 * fit,
            paddingHorizontal: spacing.m * fit,
            backgroundColor: ground,
          },
        ]}
        testID={testID}
      >
        <Icon icon={note.icon} colour={colours.surface} size={16} />
        <AppText style={styles.text}>{note.text}</AppText>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  place: {
    position: 'absolute',
    start: 0,
    end: 0,
    alignItems: 'center',
    pointerEvents: 'none',
  },
  note: {
    flexDirection: 'row',
    alignItems: 'center',
    boxShadow: '0 4px 14px rgba(30, 42, 59, 0.22)',
  },
  text: {
    color: colours.surface,
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '600',
  },
});
