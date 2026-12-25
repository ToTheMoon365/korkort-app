import { StyleSheet } from 'react-native';

import { AppText } from './AppText';
import { useFit } from './fit';
import { Pressable } from './Pressable';
import { PressGround } from './PressGround';
import { colours, minTouchSize } from './tokens';

/** A small link in the accent beside others at the end of a page, such as the terms and the privacy notice (S24, S28). */
export function SmallLink({
  label,
  onPress,
  testID,
}: {
  label: string;
  onPress: () => void;
  testID: string;
}) {
  const fit = useFit();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={[styles.link, { minHeight: minTouchSize * fit, minWidth: minTouchSize * fit }]}
      testID={testID}
    >
      {({ pressed }) => (
        <>
          <PressGround pressed={pressed} start={-12} end={-12} top={4} bottom={4} />
          <AppText style={styles.label}>{label}</AppText>
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  link: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    color: colours.accent,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600',
    textAlign: 'center',
  },
});
