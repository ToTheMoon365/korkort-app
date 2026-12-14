import type { LucideIcon } from 'lucide-react-native';
import { Pressable, StyleSheet } from 'react-native';

import { Icon } from './Icon';
import { colours, minTouchSize, radii } from './tokens';

interface IconButtonProps {
  icon: LucideIcon;
  /** What the button does, which the screen reader says, because the button shows no text. */
  label: string;
  onPress: () => void;
  /** The colour of the icon, such as the text on the welcome sign. */
  colour?: string;
  /** The background while pressed. */
  pressedColour?: string;
  testID?: string;
}

/** A button that shows only an icon, such as the settings: 48 by 48 dp, with its name for screen readers. */
export function IconButton({
  icon,
  label,
  onPress,
  colour = colours.text,
  pressedColour = colours.pressed,
  testID,
}: IconButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      testID={testID}
      style={({ pressed }) => [styles.button, pressed && { backgroundColor: pressedColour }]}
    >
      <Icon icon={icon} colour={colour} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: minTouchSize,
    minWidth: minTouchSize,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.control,
    borderCurve: 'continuous',
  },
});
