import { useRouter } from 'expo-router';
import Check from 'lucide-react-native/icons/check';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { AppText } from '../design/AppText';
import { Button } from '../design/Button';
import { ContentText } from '../design/ContentText';
import { Icon } from '../design/Icon';
import { Screen } from '../design/Screen';
import { colours, minTouchSize, radii, spacing } from '../design/tokens';
import { useLanguage } from '../i18n/LanguageProvider';
import { languages, ownNames, type Language } from '../i18n/languages';

import { TopBar } from './TopBar';

interface WelcomeViewProps {
  /** A notice at the top, such as a new version of the app (C25). */
  notice?: ReactNode;
  /** Opens the sign-in; the screen gallery opens its own against a fake API. */
  onSignIn?: () => void;
}

/**
 * The home screen while nobody is signed in (S01), which every new learner
 * sees first. It looks like a Swedish blue information sign, with a white
 * border inside its edge (design language, section 8). It says what the app
 * is for, offers the four interface languages in their own names, and asks
 * the learner to sign in (S02). Progress and the settings stay in reach
 * (SWR-APP-001, SWR-APP-100).
 */
export function WelcomeView({ notice, onSignIn }: WelcomeViewProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const { language, setLanguage } = useLanguage();
  return (
    <Screen tone="sign">
      <View style={styles.sign}>
        <ScrollView contentContainerStyle={styles.content}>
          <TopBar onSign />
          {notice}
          <View style={styles.message}>
            <AppText variant="display" accessibilityRole="header" style={styles.onSign}>
              {t('welcome.title')}
            </AppText>
            <AppText style={styles.onSignMuted}>{t('welcome.intro')}</AppText>
          </View>
          <View style={styles.languages}>
            <AppText style={styles.label}>{t('settings.language')}</AppText>
            <View
              accessibilityRole="radiogroup"
              accessibilityLabel={t('settings.language')}
              style={styles.chips}
            >
              {languages.map((option) => (
                <LanguageChip
                  key={option}
                  language={option}
                  selected={option === language}
                  onSelect={() => {
                    setLanguage(option);
                  }}
                />
              ))}
            </View>
          </View>
          <AppText style={styles.onSignMuted}>{t('access.signedOut')}</AppText>
        </ScrollView>
        <View style={styles.actions} testID="action-bar">
          <Button
            variant="onSign"
            label={t('account.signIn')}
            onPress={() => {
              if (onSignIn === undefined) router.push('/sign-in');
              else onSignIn();
            }}
            testID="welcome-sign-in"
          />
          <Button
            variant="quietOnSign"
            label={t('start.progress')}
            onPress={() => {
              router.push('/progress');
            }}
            testID="progress"
          />
        </View>
      </View>
    </Screen>
  );
}

interface LanguageChipProps {
  language: Language;
  selected: boolean;
  onSelect: () => void;
}

/**
 * One interface language, named in the language itself, so that a learner
 * finds their language whatever the screen shows. The chosen one is white
 * with a check mark, so that the choice never shows by colour alone.
 */
function LanguageChip({ language, selected, onSelect }: LanguageChipProps) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      onPress={onSelect}
      testID={`welcome-language-${language}`}
      style={({ pressed }) => [
        styles.chip,
        selected && styles.chosen,
        pressed && !selected && styles.chipPressed,
      ]}
    >
      {selected && <Icon icon={Check} colour={colours.sign} />}
      <ContentText language={language} style={[styles.chipLabel, selected && styles.chosenLabel]}>
        {ownNames[language]}
      </ContentText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  /** The white border of the sign, a little inside the edge of the screen. */
  sign: {
    flex: 1,
    marginHorizontal: -spacing.s,
    marginTop: spacing.s,
    marginBottom: spacing.s,
    paddingHorizontal: spacing.m,
    borderWidth: 3,
    borderColor: colours.onSign,
    borderRadius: radii.panel,
    borderCurve: 'continuous',
  },
  content: {
    flexGrow: 1,
    gap: spacing.l,
    paddingTop: spacing.s,
    paddingBottom: spacing.l,
  },
  message: {
    gap: spacing.m,
    marginTop: spacing.l,
  },
  onSign: {
    color: colours.onSign,
  },
  onSignMuted: {
    color: colours.onSignMuted,
  },
  languages: {
    gap: spacing.s,
  },
  label: {
    color: colours.onSign,
    fontWeight: '600',
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.s,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    minHeight: minTouchSize,
    minWidth: minTouchSize,
    paddingHorizontal: spacing.m,
    borderRadius: radii.pill,
    borderWidth: 1.5,
    borderColor: colours.onSignMuted,
  },
  chosen: {
    backgroundColor: colours.onSign,
    borderColor: colours.onSign,
  },
  chipPressed: {
    backgroundColor: colours.signPressed,
  },
  chipLabel: {
    color: colours.onSign,
  },
  chosenLabel: {
    color: colours.sign,
    fontWeight: '600',
  },
  actions: {
    gap: spacing.s,
    paddingTop: spacing.s,
    paddingBottom: spacing.m,
  },
});
