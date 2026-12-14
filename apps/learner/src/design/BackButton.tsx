import { useRouter } from 'expo-router';
import ArrowLeft from 'lucide-react-native/icons/arrow-left';
import { Pressable, StyleSheet } from 'react-native';

import { AppText } from './AppText';
import { Icon } from './Icon';
import { colours, minTouchSize, radii, spacing } from './tokens';

/**
 * Goes back to the previous screen, or to the start screen when the app
 * opened on this screen (C02). It has a label as well as the arrow, because
 * many learners read slowly in the interface language. The arrow points to
 * the start edge, so it is mirrored in Arabic (SWR-APP-060).
 */
export function BackButton({ label }: { label: string }) {
  const router = useRouter();

  function goBack() {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }

  return (
    <Pressable
      accessibilityRole="button"
      onPress={goBack}
      testID="back-button"
      style={({ pressed }) => [styles.back, pressed && styles.pressed]}
    >
      <Icon icon={ArrowLeft} colour={colours.accent} directional testID="back-arrow" />
      <AppText style={styles.label}>{label}</AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  back: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: spacing.s,
    minHeight: minTouchSize,
    minWidth: minTouchSize,
    marginTop: spacing.s,
    marginStart: -spacing.s,
    paddingStart: spacing.s,
    paddingEnd: spacing.m,
    borderRadius: radii.control,
    borderCurve: 'continuous',
  },
  pressed: {
    backgroundColor: colours.pressed,
  },
  label: {
    color: colours.accent,
    fontWeight: '600',
  },
});
