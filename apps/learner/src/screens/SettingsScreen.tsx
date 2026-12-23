import { useRouter } from 'expo-router';
import Check from 'lucide-react-native/icons/check';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View } from 'react-native';

import { AppText } from '../design/AppText';
import { BackButton } from '../design/BackButton';
import { Button } from '../design/Button';
import { ContentText } from '../design/ContentText';
import { choiceHaptic, readHaptics, writeHaptics } from '../design/haptics';
import { Icon } from '../design/Icon';
import { Pressable, type Feel } from '../design/Pressable';
import { PressGround } from '../design/PressGround';
import { Screen } from '../design/Screen';
import { Sheet } from '../design/Sheet';
import { developmentPackageNames } from '../content/releases';
import { colours, minTouchSize, spacing } from '../design/tokens';
import { useLanguage } from '../i18n/LanguageProvider';
import { languages, ownNames, type Language } from '../i18n/languages';
import { AccountSection } from '../account/AccountSection';
import { AboutSection } from '../legal/AboutSection';
import { useStudyPackages } from '../practice/StudyPackageProvider';
import { readAloudSpeeds, readSpeed, speedNames, writeSpeed } from '../readAloud/speed';
import { markSettingsChanged } from '../sync/settings';
import { readUpdateMode, writeUpdateMode, type UpdateMode } from '../updates/mode';
import { tourStore } from '../welcome/tourStore';

/** The update modes in the order the settings show them, the default first (D-125). */
const updateModes: readonly UpdateMode[] = ['ask', 'automatic'];

/**
 * Deletes all that the learner has done on this device and starts the app
 * again (the PO, 2026-12-22). Only the development build shows the button.
 * Metro drops a require in a __DEV__ branch from a production build, so the
 * reset never reaches its bundles, which `pnpm check:licences` checks.
 */
function resetDevice(): void {
  if (__DEV__) {
    /* eslint-disable @typescript-eslint/no-require-imports -- an import would put the reset into every build */
    const { resetDevice: reset } =
      require('../dev/resetDevice') as typeof import('../dev/resetDevice');
    /* eslint-enable @typescript-eslint/no-require-imports */
    void reset();
  }
}

export function SettingsScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { language, setLanguage, secondary, setSecondary } = useLanguage();
  const { packages, packageId, choose } = useStudyPackages();
  const [speed, setSpeed] = useState(readSpeed);
  const [haptics, setHaptics] = useState(readHaptics);
  const [updateMode, setUpdateMode] = useState(readUpdateMode);
  const [resetting, setResetting] = useState(false);

  function packageName(id: string): string {
    const name = developmentPackageNames()[id];
    return name === undefined ? id : t(name);
  }

  return (
    <Screen>
      <BackButton label={t('common.back')} />
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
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
          testID="interface-languages"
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
        <View style={styles.section}>
          <AppText accessibilityRole="header" style={styles.sectionTitle}>
            {t('settings.secondaryLanguage')}
          </AppText>
          <AppText variant="muted">{t('settings.secondaryLanguageHint')}</AppText>
          <View
            accessibilityRole="radiogroup"
            accessibilityLabel={t('settings.secondaryLanguage')}
            style={styles.options}
            testID="secondary-languages"
          >
            <OptionRow
              checked={secondary === undefined}
              onPress={() => {
                setSecondary(undefined);
              }}
              testID="secondary-none"
            >
              <AppText style={styles.optionNames}>{t('settings.noSecondaryLanguage')}</AppText>
            </OptionRow>
            {languages
              .filter((option) => option !== language)
              .map((option) => (
                <LanguageOption
                  key={option}
                  language={option}
                  selected={option === secondary}
                  onSelect={() => {
                    setSecondary(option);
                  }}
                  testID={`secondary-${option}`}
                />
              ))}
          </View>
        </View>
        <View style={styles.section}>
          <AppText accessibilityRole="header" style={styles.sectionTitle}>
            {t('settings.readAloudSpeed')}
          </AppText>
          <AppText variant="muted">{t('settings.readAloudSpeedHint')}</AppText>
          <View
            accessibilityRole="radiogroup"
            accessibilityLabel={t('settings.readAloudSpeed')}
            style={styles.options}
          >
            {readAloudSpeeds.map((option) => (
              <OptionRow
                key={option}
                checked={option === speed}
                onPress={() => {
                  writeSpeed(option);
                  setSpeed(option);
                  markSettingsChanged();
                }}
                testID={`speed-${String(option)}`}
              >
                <AppText style={styles.optionNames}>{t(speedNames[option])}</AppText>
              </OptionRow>
            ))}
          </View>
        </View>
        <View style={styles.section}>
          <AppText accessibilityRole="header" style={styles.sectionTitle}>
            {t('settings.haptics')}
          </AppText>
          <AppText variant="muted">{t('settings.hapticsHint')}</AppText>
          <View
            accessibilityRole="radiogroup"
            accessibilityLabel={t('settings.haptics')}
            style={styles.options}
          >
            {([true, false] as const).map((option) => (
              <OptionRow
                key={String(option)}
                checked={option === haptics}
                // The click follows the choice: it comes as the haptics go on, and not as they go off.
                feel="none"
                onPress={() => {
                  writeHaptics(option);
                  setHaptics(option);
                  choiceHaptic();
                }}
                testID={option ? 'haptics-on' : 'haptics-off'}
              >
                <AppText style={styles.optionNames}>
                  {option ? t('settings.hapticsOn') : t('settings.hapticsOff')}
                </AppText>
              </OptionRow>
            ))}
          </View>
        </View>
        <View style={styles.section}>
          <AppText accessibilityRole="header" style={styles.sectionTitle}>
            {t('updates.title')}
          </AppText>
          <AppText variant="muted">{t('updates.hint')}</AppText>
          <View
            accessibilityRole="radiogroup"
            accessibilityLabel={t('updates.title')}
            style={styles.options}
          >
            {updateModes.map((option) => (
              <OptionRow
                key={option}
                checked={option === updateMode}
                onPress={() => {
                  writeUpdateMode(option);
                  setUpdateMode(option);
                }}
                testID={`updates-${option}`}
              >
                <AppText style={styles.optionNames}>{t(`updates.${option}`)}</AppText>
              </OptionRow>
            ))}
          </View>
        </View>
        {/* Only the development build carries more than one package (StudyPackageProvider). */}
        {__DEV__ && packages.length > 1 && (
          <View style={styles.section}>
            <AppText accessibilityRole="header" style={styles.sectionTitle}>
              {t('settings.package')}
            </AppText>
            <AppText variant="muted">{t('settings.packageHint')}</AppText>
            <View
              accessibilityRole="radiogroup"
              accessibilityLabel={t('settings.package')}
              style={styles.options}
            >
              {packages.map((option) => (
                <OptionRow
                  key={option}
                  checked={option === packageId}
                  onPress={() => {
                    choose(option);
                  }}
                  checkID={`selected-${option}`}
                >
                  <AppText style={styles.optionNames}>{packageName(option)}</AppText>
                </OptionRow>
              ))}
            </View>
          </View>
        )}
        {/* A tester sees the first start again without reinstalling the app (SWR-APP-151). */}
        {__DEV__ && (
          <View style={styles.section}>
            <AppText accessibilityRole="header" style={styles.sectionTitle}>
              {t('settings.tour')}
            </AppText>
            <AppText variant="muted">{t('settings.tourHint')}</AppText>
            <View style={styles.options}>
              <Button
                label={t('settings.showTour')}
                variant="secondary"
                onPress={() => {
                  tourStore.reset();
                  router.dismissTo('/');
                }}
                testID="show-tour"
              />
            </View>
          </View>
        )}
        {/* A tester follows the data from the first start again, on the same device (the PO, 2026-12-22). */}
        {__DEV__ && (
          <View style={styles.section}>
            <AppText accessibilityRole="header" style={styles.sectionTitle}>
              {t('settings.reset')}
            </AppText>
            <AppText variant="muted">{t('settings.resetHint')}</AppText>
            <View style={styles.options}>
              <Button
                label={t('settings.resetApp')}
                variant="secondary"
                onPress={() => {
                  setResetting(true);
                }}
                testID="reset-app"
              />
            </View>
            <Sheet
              open={resetting}
              onClose={() => {
                setResetting(false);
              }}
              title={t('settings.resetTitle')}
              action={{
                label: t('settings.resetConfirm'),
                onPress: resetDevice,
                testID: 'confirm-reset',
              }}
              quiet={{
                label: t('practice.cancel'),
                onPress: () => {
                  setResetting(false);
                },
                testID: 'cancel-reset',
              }}
              testID="reset-sheet"
            >
              <AppText style={styles.sheetText}>{t('settings.resetText')}</AppText>
            </Sheet>
          </View>
        )}
        <AccountSection />
        <View style={styles.section}>
          <AboutSection />
        </View>
      </ScrollView>
    </Screen>
  );
}

interface LanguageOptionProps {
  language: Language;
  selected: boolean;
  onSelect: () => void;
  testID?: string;
}

/**
 * One language to choose. Its name is written in the language itself, so that
 * a learner finds their language whatever the interface shows, and also in
 * the interface language when that differs.
 */
function LanguageOption({ language, selected, onSelect, testID }: LanguageOptionProps) {
  const { t } = useTranslation();
  const ownName = ownNames[language];
  const name = t(`languageNames.${language}`);
  return (
    <OptionRow
      checked={selected}
      onPress={onSelect}
      testID={testID}
      checkID={`selected-${language}`}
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
    </OptionRow>
  );
}

interface OptionRowProps {
  checked: boolean;
  onPress: () => void;
  /** The haptic of the press, unless it is that of a choice. */
  feel?: Feel;
  testID?: string;
  /** The test ID of the check mark. */
  checkID?: string;
  /** The name of the option. */
  children: ReactNode;
}

/** One option of a choice: its name, a check mark when it is chosen, and the ground of a press behind them. */
function OptionRow({ checked, onPress, feel, testID, checkID, children }: OptionRowProps) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked }}
      feel={feel}
      onPress={onPress}
      style={styles.option}
      testID={testID}
    >
      {({ pressed }) => (
        <>
          <PressGround pressed={pressed} start={-10} end={-10} top={2} bottom={2} />
          {children}
          {checked && <Icon icon={Check} colour={colours.accent} testID={checkID} />}
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  sheetText: {
    marginTop: spacing.xs,
  },
  // The page scrolls from edge to edge of the screen, so that the ground of a press is never cut off.
  scroll: {
    marginHorizontal: -spacing.m,
  },
  content: {
    paddingHorizontal: spacing.m,
    paddingBottom: spacing.l,
  },
  title: {
    marginTop: spacing.m,
    marginBottom: spacing.l,
  },
  section: {
    marginTop: spacing.xl,
  },
  sectionTitle: {
    fontWeight: '600',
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
