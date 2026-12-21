import ChevronRight from 'lucide-react-native/icons/chevron-right';
import Lock from 'lucide-react-native/icons/lock';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { Icon } from '../design/Icon';
import { colours, fontSizes, partSizes } from '../design/tokens';

import { PartDrawing } from './PartDrawing';
import { coloursOf, type Part } from './parts';

interface DoorProps {
  part: Part;
  /** The part's name, such as Boken. */
  name: string;
  /** A line made for the learner, such as how many moments they have understood. */
  line: string;
  /** How far the plan has come, from 0 to 1, which deepens Din plan's green. */
  share: number;
  /** Whether the part needs an account or access, which its lock leads to. */
  locked: boolean;
  /** What TalkBack reads, which for a locked part says where its lock leads. */
  label: string;
  onPress: () => void;
}

/**
 * A door on Home (home.js): the part's drawing, its name and a line made for
 * the learner, on the part's colour, with a chevron in the part's ink, or a
 * lock when the part needs an account or access.
 */
export function Door({ part, name, line, share, locked, label, onPress }: DoorProps) {
  const fit = useFit();
  const look = coloursOf(part, share);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [
        styles.door,
        {
          backgroundColor: look.tint,
          minHeight: 76 * fit,
          borderRadius: 20 * fit,
          paddingStart: 14 * fit,
          paddingEnd: 16 * fit,
          paddingVertical: 8 * fit,
          gap: 14 * fit,
        },
        pressed && styles.pressed,
      ]}
      testID={`door-${part}`}
    >
      <View style={[styles.art, { width: 48 * fit, height: 48 * fit, borderRadius: 13 * fit }]}>
        <PartDrawing part={part} size={48 * fit} share={share} />
      </View>
      <View style={styles.words}>
        <AppText style={styles.name}>{name}</AppText>
        <AppText style={styles.line} testID={`door-${part}-line`}>
          {line}
        </AppText>
      </View>
      <Icon
        icon={locked ? Lock : ChevronRight}
        directional={!locked}
        colour={look.ink}
        size={20 * fit}
        testID={`door-${part}-chevron`}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  door: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  pressed: {
    opacity: 0.85,
  },
  art: {
    overflow: 'hidden',
    backgroundColor: colours.surface,
  },
  words: {
    flex: 1,
  },
  name: {
    fontSize: partSizes.lesson,
    fontWeight: '600',
    color: colours.text,
  },
  line: {
    fontSize: fontSizes.small,
    color: colours.mutedText,
  },
});
