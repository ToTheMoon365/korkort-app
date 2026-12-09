import { useRouter } from 'expo-router';
import ArrowLeft from 'lucide-react-native/icons/arrow-left';
import Check from 'lucide-react-native/icons/check';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '../design/AppText';
import { ContentText } from '../design/ContentText';
import { Icon } from '../design/Icon';
import { Screen } from '../design/Screen';
import { colours, minTouchSize, spacing } from '../design/tokens';
import { useLanguage } from '../i18n/LanguageProvider';
import { languages, ownNames, type Language } from '../i18n/languages';

export function SettingsScreen() {
  const { t } = useTranslation();
  const { language, setLanguage } = useLanguage();
  const router = useRouter();

  function goBack() {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }

  return (
    <Screen>
      <Pressable
        accessibilityRole="button"
        onPress={goBack}
        style={({ pressed }) => [styles.back, pressed && styles.pressed]}
      >
        <Icon icon={ArrowLeft} directional testID="back-arrow" />
        <AppText>{t('settings.back')}</AppText>
      </Pressable>
      <AppText variant="title" accessibilityRole="header" style={styles.title}>
        {t('settings.title')}
      </AppText>
      <AppText accessibilityRole="header" style={styles.sectionTitle}>
        {t('settings.language')}
      </AppText>
      <AppText variant="muted">{t('settings.languageHint')}</AppText>
      <View
        accessibilityRole="radiogroup"
        accessibilityLabel={t('settings.language')}
        style={styles.options}
      >
        {languages.map((option) => (
          <LanguageOption
            key={option}
            language={option}
            selected={option === language}
            onSelect={() => {
              setLanguage(option);
            }}
          />
        ))}
      </View>
    </Screen>
  );
}

interface LanguageOptionProps {
  language: Language;
  selected: boolean;
  onSelect: () => void;
}

/**
 * One language to choose. Its name is written in the language itself, so that
 * a learner finds their language whatever the interface shows, and also in
 * the interface language when that differs.
 */
function LanguageOption({ language, selected, onSelect }: LanguageOptionProps) {
  const { t } = useTranslation();
  const ownName = ownNames[language];
  const name = t(`languageNames.${language}`);
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      onPress={onSelect}
      style={({ pressed }) => [styles.option, pressed && styles.pressed]}
    >
      <View style={styles.optionNames}>
        <ContentText language={language} style={styles.name}>
          {ownName}
        </ContentText>
        {name !== ownName && (
          <AppText variant="muted" style={styles.name}>
            {name}
          </AppText>
        )}
      </View>
      {selected && <Icon icon={Check} colour={colours.accent} testID={`selected-${language}`} />}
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
    marginTop: spacing.s,
    paddingEnd: spacing.m,
  },
  pressed: {
    backgroundColor: colours.pressed,
  },
  title: {
    marginTop: spacing.m,
    marginBottom: spacing.l,
  },
  sectionTitle: {
    fontWeight: '700',
    marginBottom: spacing.xs,
  },
  options: {
    marginTop: spacing.m,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.m,
    minHeight: minTouchSize,
    paddingVertical: spacing.s,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colours.divider,
  },
  optionNames: {
    flex: 1,
  },
  // Each name starts at the start edge of the interface, also when the name
  // itself reads in the other direction.
  name: {
    alignSelf: 'flex-start',
  },
});
