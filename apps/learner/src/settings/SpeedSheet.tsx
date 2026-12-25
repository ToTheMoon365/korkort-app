import Volume2 from 'lucide-react-native/icons/volume-2';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { AppText } from '../design/AppText';
import { SheetNote } from '../design/SheetNote';
import { colours } from '../design/tokens';
import { useLanguage } from '../i18n/LanguageProvider';
import { speakAll, stopSpeaking, voiceFor } from '../readAloud/speech';
import { readAloudSpeeds, speedNames, type ReadAloudSpeed } from '../readAloud/speed';

import { ChoiceSheet } from './ChoiceSheet';

/** The word of each speed. */
export const speedWords = {
  0.75: 'slow',
  1: 'normal',
  1.25: 'fast',
  1.5: 'fastest',
} as const satisfies Record<ReadAloudSpeed, string>;

/**
 * How fast the app reads aloud (S24, SWR-APP-067). Each press reads the
 * sentence over the options at its speed (SWR-APP-325), and the sentence
 * stands there too, for a learner who has the sound off. Without a voice for
 * the app's language, it says how to get one instead (SWR-APP-065).
 */
export function SpeedSheet({
  open,
  onClose,
  speed,
  onChoose,
}: {
  open: boolean;
  onClose: () => void;
  speed: ReadAloudSpeed;
  onChoose: (speed: ReadAloudSpeed) => void;
}) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const [voiceless, setVoiceless] = useState(false);
  // The reading that the latest press asked for. An earlier one that still looks for its voice says nothing.
  const latest = useRef(0);
  useEffect(() => stopSpeaking, []);

  async function read(rate: ReadAloudSpeed) {
    latest.current += 1;
    const asked = latest.current;
    stopSpeaking();
    // Somali comes with audio of its own (SWR-APP-066).
    const voice = language === 'so' ? undefined : await voiceFor(language);
    if (asked !== latest.current) return;
    setVoiceless(voice === undefined);
    if (voice !== undefined) {
      speakAll([t('settings.readAloudSentence')], voice, rate, () => undefined);
    }
  }

  return (
    <ChoiceSheet
      open={open}
      onClose={() => {
        latest.current += 1;
        stopSpeaking();
        onClose();
      }}
      title={t('settings.readAloud')}
      line={t('settings.readAloudHint')}
      note={
        <SheetNote
          icon={Volume2}
          text={
            !voiceless
              ? t('settings.readAloudSentence')
              : language === 'so'
                ? t('readAloud.somaliLater')
                : t('readAloud.noVoice', { language: t(`languageNames.${language}`) })
          }
          top={14}
          testID="speed-sentence"
        />
      }
      options={readAloudSpeeds.map((value) => ({
        value,
        label: t(`settings.speed.${speedWords[value]}`),
        end: <AppText style={{ color: colours.mutedText }}>{t(speedNames[value])}</AppText>,
        spoken: `${t(`settings.speed.${speedWords[value]}`)}, ${t(speedNames[value])}`,
        testID: `speed-${String(value)}`,
      }))}
      chosen={speed}
      onChoose={(chosen) => {
        onChoose(chosen);
        void read(chosen);
      }}
      testID="speed-sheet"
    />
  );
}
