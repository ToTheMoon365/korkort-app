import Square from 'lucide-react-native/icons/square';
import Volume2 from 'lucide-react-native/icons/volume-2';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Icon } from '../design/Icon';
import { RoundTool } from '../design/RoundTool';
import { colours } from '../design/tokens';
import type { Language } from '../i18n/languages';

import { speakAll, stopSpeaking, voiceFor } from './speech';
import { readSpeed } from './speed';

interface ReadAloudButtonProps {
  /** The texts to read, in order. */
  texts: readonly string[];
  /** The language that the texts are in. */
  language: Language;
  /** Hands the screen a notice to show, such as that the device lacks a voice, or takes it away. */
  onNotice: (notice: string | undefined) => void;
  /** The haptic of the page's tools, when it is not the light tick of a tool. */
  haptic?: () => void;
}

/**
 * Reads the question, its options and its explanation aloud, at the
 * learner's speed (SWR-APP-064, SWR-APP-067), from a round tool at the top of
 * the question (D-175). Without a device voice for the language, it tells the
 * learner how to add one instead (SWR-APP-065). Somali comes with the
 * generated audio (SWR-APP-066). Give it a key that changes with the question
 * and the language, so that a new question stops the reading.
 */
export function ReadAloudButton({ texts, language, onNotice, haptic }: ReadAloudButtonProps) {
  const { t } = useTranslation();
  const [speaking, setSpeaking] = useState(false);

  // The reading stops when the question or the screen goes.
  useEffect(() => stopSpeaking, []);

  async function start() {
    onNotice(undefined);
    if (language === 'so') {
      onNotice(t('readAloud.somaliLater'));
      return;
    }
    const voice = await voiceFor(language);
    if (voice === undefined) {
      onNotice(t('readAloud.noVoice', { language: t(`languageNames.${language}`) }));
      return;
    }
    setSpeaking(true);
    speakAll(texts, voice, readSpeed(), () => {
      setSpeaking(false);
    });
  }

  function toggle() {
    if (speaking) {
      stopSpeaking();
      setSpeaking(false);
    } else {
      void start();
    }
  }

  return (
    <RoundTool
      label={speaking ? t('readAloud.stop') : t('readAloud.read')}
      haptic={haptic}
      onPress={toggle}
      testID="read-aloud"
    >
      <Icon icon={speaking ? Square : Volume2} colour={colours.text} size={20} />
    </RoundTool>
  );
}
