import { Link } from 'expo-router';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import Settings from 'lucide-react-native/icons/settings';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '../design/AppText';
import { Icon } from '../design/Icon';
import { Screen } from '../design/Screen';
import { colours, minTouchSize, spacing } from '../design/tokens';

// The product name is the same in every language.
const productName = 'Kortklar';

export function StartScreen() {
  const { t } = useTranslation();
  return (
    <Screen>
      <View style={styles.hero}>
        <AppText variant="display" accessibilityRole="header" style={styles.centred}>
          {productName}
        </AppText>
        <AppText style={styles.centred}>{t('start.tagline')}</AppText>
      </View>
      <Link href="/settings" asChild>
        <Pressable style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
          <Icon icon={Settings} />
          <AppText style={styles.rowLabel}>{t('start.settings')}</AppText>
          <Icon icon={ChevronRight} directional testID="settings-chevron" />
        </Pressable>
      </Link>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: {
    flex: 1,
    justifyContent: 'center',
    gap: spacing.s,
  },
  centred: {
    textAlign: 'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.m,
    minHeight: minTouchSize,
    marginBottom: spacing.l,
    paddingHorizontal: spacing.s,
  },
  pressed: {
    backgroundColor: colours.pressed,
  },
  rowLabel: {
    flex: 1,
  },
});
