import ArrowLeft from 'lucide-react-native/icons/arrow-left';
import { useTranslation } from 'react-i18next';
import { Keyboard, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { type AnimatedStyle } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useFit } from '../design/fit';
import { Icon } from '../design/Icon';
import { Pressable } from '../design/Pressable';
import { colours, minTouchSize, spacing } from '../design/tokens';

import { roundSize, roundTop } from './stepLayout';

/**
 * The round back button on the wave of a step of the sign-in: 40 dp in a
 * target of 48, at the start edge under the status bar. It closes the
 * keyboard before it goes back.
 */
export function RoundBack({
  onPress,
  style,
}: {
  onPress: () => void;
  /** How it comes and goes, and moves with the content. */
  style?: StyleProp<AnimatedStyle<StyleProp<ViewStyle>>>;
}) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const fit = useFit();
  return (
    <Animated.View
      style={[
        styles.back,
        { top: insets.top + roundTop * fit, start: (spacing.m - spacing.xs) * fit },
        style,
      ]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('common.back')}
        onPress={() => {
          Keyboard.dismiss();
          onPress();
        }}
        style={[styles.target, { width: minTouchSize * fit, height: minTouchSize * fit }]}
        testID="back-button"
      >
        {({ pressed }) => (
          <View
            style={[
              styles.round,
              {
                width: roundSize * fit,
                height: roundSize * fit,
                borderRadius: (roundSize * fit) / 2,
              },
              pressed && styles.pressed,
            ]}
          >
            <Icon icon={ArrowLeft} directional testID="back-arrow" />
          </View>
        )}
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  back: {
    position: 'absolute',
  },
  target: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  round: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colours.surface,
  },
  pressed: {
    backgroundColor: colours.pressed,
  },
});
