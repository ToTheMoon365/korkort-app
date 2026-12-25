import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { useFit } from '../design/fit';
import { choiceHaptic, readHaptics, writeHaptics } from '../design/haptics';
import { Hairline, WhiteCard } from '../design/WhiteCard';
import { useLanguage } from '../i18n/LanguageProvider';
import { languages, ownNames, type Language } from '../i18n/languages';
import { readSpeed, writeSpeed, type ReadAloudSpeed } from '../readAloud/speed';
import { markSettingsChanged } from '../sync/settings';

import { ChoiceSheet } from './ChoiceSheet';
import { BubblesDrawing, BuzzDrawing, GlobeDrawing, rowArt, SpeakerDrawing } from './RowDrawings';
import { SettingRow } from './SettingRow';
import { SpeedSheet, speedWords } from './SpeedSheet';

/**
 * Språk och ljud in the settings (S24): the language of the app
 * (SWR-APP-058) and the second one of the questions (SWR-APP-145), how fast
 * the app reads aloud (SWR-APP-067), and the vibrations (SWR-APP-227), whose
 * row is itself a switch.
 */
export function SoundCard() {
  const { t } = useTranslation();
  const fit = useFit();
  const { language, setLanguage, secondary, setSecondary } = useLanguage();
  const [open, setOpen] = useState<'language' | 'secondary' | 'speed'>();
  const [speed, setSpeed] = useState(readSpeed);
  const [haptics, setHaptics] = useState(readHaptics);
  const close = () => {
    setOpen(undefined);
  };
  /** A language by its own name, which a learner finds whatever the app shows. Screen readers say it in the app's language too. */
  const optionOf = (value: Language) => {
    const label = ownNames[value];
    const name = t(`languageNames.${value}`);
    return { value, label, spoken: label === name ? label : `${label}, ${name}` };
  };
  function choose(next: ReadAloudSpeed) {
    writeSpeed(next);
    setSpeed(next);
    markSettingsChanged();
  }
  return (
    <>
      <WhiteCard title={t('settings.sound')} testID="settings-sound">
        <SettingRow
          art={<GlobeDrawing size={rowArt * fit} />}
          name={t('settings.language')}
          line={ownNames[language]}
          onPress={() => {
            setOpen('language');
          }}
          testID="settings-language"
        />
        <Hairline />
        <SettingRow
          art={<BubblesDrawing size={rowArt * fit} />}
          name={t('settings.secondaryLanguage')}
          line={secondary === undefined ? t('settings.noSecondaryLanguage') : ownNames[secondary]}
          onPress={() => {
            setOpen('secondary');
          }}
          testID="settings-secondary"
        />
        <Hairline />
        <SettingRow
          art={<SpeakerDrawing size={rowArt * fit} />}
          name={t('settings.readAloud')}
          line={t(`settings.speedLine.${speedWords[speed]}`)}
          onPress={() => {
            setOpen('speed');
          }}
          testID="settings-speed"
        />
        <Hairline />
        <SettingRow
          art={<BuzzDrawing size={rowArt * fit} />}
          name={t('settings.haptics')}
          line={t('settings.hapticsHint')}
          on={haptics}
          // The click follows the choice: it comes as the vibrations go on, and not as they go off.
          feel="none"
          onPress={() => {
            writeHaptics(!haptics);
            setHaptics(!haptics);
            choiceHaptic();
          }}
          testID="settings-haptics"
        />
      </WhiteCard>
      <ChoiceSheet
        open={open === 'language'}
        onClose={close}
        title={t('settings.language')}
        line={t('settings.languageHint')}
        options={languages.map((value) => ({ ...optionOf(value), testID: `language-${value}` }))}
        chosen={language}
        onChoose={setLanguage}
        testID="language-sheet"
      />
      <ChoiceSheet<Language | undefined>
        open={open === 'secondary'}
        onClose={close}
        title={t('settings.secondaryLanguage')}
        line={t('settings.secondaryLanguageHint')}
        options={[
          { value: undefined, label: t('settings.noSecondaryLanguage'), testID: 'secondary-none' },
          ...languages
            .filter((value) => value !== language)
            .map((value) => ({ ...optionOf(value), testID: `secondary-${value}` })),
        ]}
        chosen={secondary}
        onChoose={setSecondary}
        testID="secondary-sheet"
      />
      <SpeedSheet open={open === 'speed'} onClose={close} speed={speed} onChoose={choose} />
    </>
  );
}
