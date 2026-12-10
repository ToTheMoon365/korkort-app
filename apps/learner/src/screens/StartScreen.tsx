import { Link, useRouter } from 'expo-router';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import Settings from 'lucide-react-native/icons/settings';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '../design/AppText';
import { Button } from '../design/Button';
import { Icon } from '../design/Icon';
import { Screen } from '../design/Screen';
import { colours, minTouchSize, spacing } from '../design/tokens';
import { useStudyPackage } from '../practice/useStudyPackage';

// The product name is the same in every language.
const productName = 'Kortklar';

export function StartScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const release = useStudyPackage();
  return (
    <Screen>
      <View style={styles.hero}>
        <AppText variant="display" accessibilityRole="header" style={styles.centred}>
          {productName}
        </AppText>
        <AppText style={styles.centred}>{t('start.tagline')}</AppText>
      </View>
      <View style={styles.actions}>
        {release === undefined ? (
          <AppText variant="muted" style={styles.centred}>
            {t('start.noContent')}
          </AppText>
        ) : (
          <Button
            label={t('start.practise')}
            onPress={() => {
              router.push('/practice');
            }}
            testID="practise"
          />
        )}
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
  actions: {
    marginBottom: spacing.l,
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
