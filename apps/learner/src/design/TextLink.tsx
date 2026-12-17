import { Link, type Href } from 'expo-router';
import { Pressable, StyleSheet } from 'react-native';

import { AppText } from './AppText';
import { useFit } from './fit';
import { colours, minTouchSize } from './tokens';

/**
 * A link in a text's place, such as the terms under the acceptance: its label
 * in the colour of the main action, 48 dp high. It opens another screen.
 * Android shows the press with a ripple, as on a row that opens a screen.
 */
export function TextLink({ href, label, testID }: { href: Href; label: string; testID: string }) {
  const fit = useFit();
  return (
    <Link href={href} asChild>
      <Pressable
        accessibilityRole="link"
        android_ripple={{ color: colours.pressed }}
        // Link hands its child one style, so the style is flat.
        style={StyleSheet.flatten([
          styles.link,
          { minHeight: minTouchSize * fit, minWidth: minTouchSize * fit },
        ])}
        testID={testID}
      >
        <AppText variant="label" style={styles.label}>
          {label}
        </AppText>
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  link: {
    minHeight: minTouchSize,
    minWidth: minTouchSize,
    justifyContent: 'center',
  },
  label: {
    color: colours.accent,
  },
});
