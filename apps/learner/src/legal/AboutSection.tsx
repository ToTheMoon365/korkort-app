import { Link } from 'expo-router';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet } from 'react-native';

import { AppText } from '../design/AppText';
import { Icon } from '../design/Icon';
import { colours, minTouchSize, spacing } from '../design/tokens';

/** The section of the settings about the app itself. */
export function AboutSection() {
  const { t } = useTranslation();
  return (
    <>
      <AppText accessibilityRole="header" style={styles.sectionTitle}>
        {t('settings.about')}
      </AppText>
      <Link href="/open-source" asChild>
        <Pressable style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
          <AppText style={styles.rowLabel}>{t('settings.openSource')}</AppText>
          <Icon icon={ChevronRight} directional testID="open-source-chevron" />
        </Pressable>
      </Link>
    </>
  );
}

const styles = StyleSheet.create({
  sectionTitle: {
    fontWeight: '700',
    marginTop: spacing.l,
    marginBottom: spacing.xs,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.m,
    minHeight: minTouchSize,
  },
  pressed: {
    backgroundColor: colours.pressed,
  },
  rowLabel: {
    flex: 1,
  },
});
