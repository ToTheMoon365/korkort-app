import { ongoingExam, submitExam } from '@kortklar/local-store';
import { getRandomBytes } from 'expo-crypto';
import { Link, useRouter } from 'expo-router';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import Settings from 'lucide-react-native/icons/settings';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '../design/AppText';
import { Button } from '../design/Button';
import { Icon } from '../design/Icon';
import { Screen } from '../design/Screen';
import { colours, minTouchSize, spacing } from '../design/tokens';
import { useStudyPackage } from '../practice/useStudyPackage';
import { useStore } from '../store/StoreProvider';

// The product name is the same in every language.
const productName = 'Kortklar';

export function StartScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const db = useStore();
  const release = useStudyPackage();

  // An exam in progress when the app starts continues at once, with the
  // answers given and the time left (SWR-APP-018). One whose time ran out
  // while the app was closed is submitted with the answers given, and the
  // learner sees its result (SWR-APP-017).
  const [examAtStart] = useState(() => ongoingExam(db));
  useEffect(() => {
    if (examAtStart === undefined) return;
    const { id, endsAt } = examAtStart;
    const now = Date.now();
    if (now < endsAt) {
      router.push({ pathname: '/exam/session', params: { id } });
      return;
    }
    if (ongoingExam(db)?.id === id) submitExam(db, id, { now, randomBytes: getRandomBytes });
    router.push({ pathname: '/exam/result', params: { id } });
  }, [db, examAtStart, router]);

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
          <>
            <Button
              label={t('start.practise')}
              onPress={() => {
                router.push('/practice');
              }}
              testID="practise"
            />
            <Button
              variant="secondary"
              label={t('start.exam')}
              onPress={() => {
                router.push('/exam');
              }}
              testID="exam"
            />
            <Button
              variant="secondary"
              label={t('start.progress')}
              onPress={() => {
                router.push('/progress');
              }}
              testID="progress"
            />
            <Button
              variant="secondary"
              label={t('start.signs')}
              onPress={() => {
                router.push('/signs');
              }}
              testID="signs"
            />
          </>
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
    gap: spacing.m,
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
