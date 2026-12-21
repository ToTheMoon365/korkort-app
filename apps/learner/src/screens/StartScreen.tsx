import { ongoingExam, submitExam } from '@kortklar/local-store';
import { getRandomBytes } from 'expo-crypto';
import { useRouter } from 'expo-router';
import Settings from 'lucide-react-native/icons/settings';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View } from 'react-native';

import { AccessNotice } from '../access/AccessGate';
import { LockedButton } from '../access/LockedButton';
import { progressLock, studyLock } from '../access/locks';
import { useAccess, useOffer } from '../access/useAccess';
import { AppText } from '../design/AppText';
import { Button } from '../design/Button';
import { LinkRow } from '../design/LinkRow';
import { Screen } from '../design/Screen';
import { spacing } from '../design/tokens';
import { useStudyPackage } from '../practice/useStudyPackage';
import { useStore } from '../store/StoreProvider';
import { UpdateNotice } from '../updates/UpdateNotice';

// The product name is the same in every language.
const productName = 'Kortklar';

export function StartScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const db = useStore();
  const release = useStudyPackage();
  const access = useAccess();
  // The whole package with access, its free tier without access (SWR-APP-096), or nothing.
  const offer = useOffer();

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
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.hero}>
          <AppText variant="display" accessibilityRole="header" style={styles.centred}>
            {productName}
          </AppText>
          <AppText style={styles.centred}>{t('start.tagline')}</AppText>
        </View>
        <UpdateNotice />
        <View style={styles.actions}>
          {release === undefined ? (
            <AppText variant="muted" style={styles.centred}>
              {t('start.noContent')}
            </AppText>
          ) : (
            <>
              {offer === 'nothing' ? (
                <AccessNotice access={access} />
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
                </>
              )}
              {offer === 'free tier' ? <AccessNotice access={access} freeTier /> : null}
              {/* Boken opens its free moments also without access (SWR-APP-183). */}
              {access === 'checking' || access === 'other account' ? null : (
                <Button
                  variant="secondary"
                  label={t('start.book')}
                  onPress={() => {
                    router.push('/book');
                  }}
                  testID="book"
                />
              )}
              {/* What needs an account or access shows locked, and leads to it (SWR-APP-096, SWR-APP-152). */}
              {progressLock(access) === 'open' ? (
                <Button
                  variant="secondary"
                  label={t('start.progress')}
                  onPress={() => {
                    router.push('/progress');
                  }}
                  testID="progress"
                />
              ) : (
                <LockedButton
                  label={t('start.progress')}
                  target={{ pathname: '/progress' }}
                  testID="progress"
                />
              )}
              {studyLock(access) === 'open' ? (
                <Button
                  variant="secondary"
                  label={t('start.signs')}
                  onPress={() => {
                    router.push('/signs');
                  }}
                  testID="signs"
                />
              ) : studyLock(access) === 'locked' ? (
                <LockedButton
                  label={t('start.signs')}
                  target={{ pathname: '/signs' }}
                  testID="signs"
                />
              ) : null}
            </>
          )}
        </View>
        <LinkRow href="/settings" icon={Settings} label={t('start.settings')} testID="settings" />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  /** Fills the screen, so that the title stays in the middle, and scrolls when large text needs more room. */
  content: {
    flexGrow: 1,
    paddingBottom: spacing.l,
  },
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
});
