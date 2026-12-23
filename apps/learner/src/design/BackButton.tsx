import { useRouter } from 'expo-router';
import ArrowLeft from 'lucide-react-native/icons/arrow-left';
import { StyleSheet } from 'react-native';

import { AppText } from './AppText';
import { Icon } from './Icon';
import { Pressable } from './Pressable';
import { PressGround } from './PressGround';
import { minTouchSize, spacing } from './tokens';

/**
 * Goes back to the previous screen, or to the start screen when the app
 * opened on this screen. The arrow points to the start edge, so it is
 * mirrored in Arabic (SWR-APP-060).
 */
export function BackButton({ label }: { label: string }) {
  const router = useRouter();

  function goBack() {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }

  return (
    <Pressable accessibilityRole="button" onPress={goBack} testID="back-button" style={styles.back}>
      {({ pressed }) => (
        <>
          <PressGround pressed={pressed} start={-10} end={4} radius={minTouchSize / 2} />
          <Icon icon={ArrowLeft} directional testID="back-arrow" />
          <AppText>{label}</AppText>
        </>
      )}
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
    paddingEnd: spacing.m,
  },
});
