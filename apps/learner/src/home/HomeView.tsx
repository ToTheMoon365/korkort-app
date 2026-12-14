import { useRouter } from 'expo-router';
import ArrowRight from 'lucide-react-native/icons/arrow-right';
import Signpost from 'lucide-react-native/icons/signpost';
import Timer from 'lucide-react-native/icons/timer';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { mayStudy, type Access } from '../access/access';
import { AccessNotice } from '../access/AccessGate';
import { AppText } from '../design/AppText';
import { Icon } from '../design/Icon';
import { MenuRow } from '../design/MenuRow';
import { Screen } from '../design/Screen';
import { colours, minTouchSize, radii, spacing } from '../design/tokens';

import { ReadinessPanel, type ReadinessFacts } from './ReadinessPanel';
import { TopBar } from './TopBar';

interface HomeViewProps {
  /** The name of the package that the learner studies, such as körkort B, or undefined when the device holds none. */
  packageName: string | undefined;
  readiness: ReadinessFacts;
  access: Access;
  /** A notice at the top, such as a new version of the app (C25). */
  notice?: ReactNode;
}

/**
 * The home screen of a learner who is signed in, or of a build without an
 * account (S01): the package, how far the learner has come, practice as the
 * main action, and then the exam and the road signs. Without access to the
 * package, the notice says why instead of the study, and progress and the
 * settings stay (SWR-APP-001, SWR-APP-100). The design language, section 8,
 * shows its layout.
 */
export function HomeView({ packageName, readiness, access, notice }: HomeViewProps) {
  const { t } = useTranslation();
  const router = useRouter();
  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content}>
        <TopBar />
        {notice}
        {packageName === undefined ? (
          <AppText variant="muted">{t('start.noContent')}</AppText>
        ) : (
          <>
            <AppText variant="muted">{t('home.package', { package: packageName })}</AppText>
            <ReadinessPanel
              facts={readiness}
              onPress={() => {
                router.push('/progress');
              }}
            />
            {mayStudy(access) ? (
              <>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('start.practise')}
                  accessibilityHint={t('home.practiseHint')}
                  onPress={() => {
                    router.push('/practice');
                  }}
                  testID="practise"
                  style={({ pressed }) => [styles.practise, pressed && styles.practisePressed]}
                >
                  <View style={styles.practiseWords}>
                    <AppText variant="title" style={styles.onAccent}>
                      {t('start.practise')}
                    </AppText>
                    <AppText style={styles.onAccentMuted}>{t('home.practiseHint')}</AppText>
                  </View>
                  <Icon
                    icon={ArrowRight}
                    colour={colours.onAccent}
                    directional
                    testID="practise-arrow"
                  />
                </Pressable>
                <View>
                  <MenuRow
                    icon={Timer}
                    title={t('start.exam')}
                    description={t('home.examHint')}
                    onPress={() => {
                      router.push('/exam');
                    }}
                    testID="exam"
                  />
                  <View style={styles.divider} />
                  <MenuRow
                    icon={Signpost}
                    title={t('start.signs')}
                    description={t('home.signsHint')}
                    onPress={() => {
                      router.push('/signs');
                    }}
                    testID="signs"
                  />
                </View>
              </>
            ) : (
              <AccessNotice access={access} />
            )}
          </>
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: spacing.l,
    paddingTop: spacing.s,
    paddingBottom: spacing.xl,
  },
  /** Practice is the main action, so it is the one filled block of the screen. */
  practise: {
    minHeight: minTouchSize,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.m,
    padding: spacing.l,
    borderRadius: radii.panel,
    borderCurve: 'continuous',
    backgroundColor: colours.accent,
  },
  practisePressed: {
    backgroundColor: colours.accentPressed,
  },
  practiseWords: {
    flex: 1,
    gap: spacing.xs,
  },
  onAccent: {
    color: colours.onAccent,
  },
  onAccentMuted: {
    color: colours.onAccentMuted,
  },
  divider: {
    height: 1,
    backgroundColor: colours.divider,
  },
});
