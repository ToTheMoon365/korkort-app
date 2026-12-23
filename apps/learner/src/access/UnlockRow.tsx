import ChevronRight from 'lucide-react-native/icons/chevron-right';
import Lock from 'lucide-react-native/icons/lock';
import { StyleSheet, View } from 'react-native';

import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { Icon } from '../design/Icon';
import { Pressable } from '../design/Pressable';
import { colours } from '../design/tokens';
import type { PartColours } from '../home/parts';

interface UnlockRowProps {
  /** What the learner gets, such as Logga in för hela provet. */
  title: string;
  /** What it holds, or what is free meanwhile. */
  line: string;
  /** The colours of the part whose page the row stands on. */
  look: PartColours;
  /** Opens the sign-in, or access and purchase when the account has no access. */
  onPress: () => void;
  testID: string;
}

/**
 * The way from the free tier to the whole of a part (SWR-APP-096), as a white
 * row with a lock under the card on top of Övning (S43) and Prov (S33).
 */
export function UnlockRow({ title, line, look, onPress, testID }: UnlockRowProps) {
  const fit = useFit();
  const round = 40 * fit;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}, ${line}`}
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        {
          minHeight: 60 * fit,
          marginTop: 12 * fit,
          borderRadius: 16 * fit,
          paddingStart: 10 * fit,
          paddingEnd: 12 * fit,
          gap: 12 * fit,
        },
        pressed && styles.pressed,
      ]}
      testID={testID}
    >
      <View
        style={[
          styles.round,
          { width: round, height: round, borderRadius: 11 * fit, backgroundColor: look.pill },
        ]}
      >
        <Icon icon={Lock} colour={look.ink} size={18} />
      </View>
      <View style={styles.text}>
        <AppText style={styles.title}>{title}</AppText>
        <AppText variant="muted">{line}</AppText>
      </View>
      <Icon icon={ChevronRight} directional colour={look.ink} size={20} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colours.surface,
    boxShadow: '0 1px 2px rgba(30, 42, 59, 0.05), 0 8px 22px rgba(30, 42, 59, 0.07)',
  },
  pressed: {
    backgroundColor: colours.pressed,
  },
  round: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    fontWeight: '600',
  },
});
