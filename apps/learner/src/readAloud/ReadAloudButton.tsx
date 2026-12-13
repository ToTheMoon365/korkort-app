import Square from 'lucide-react-native/icons/square';
import Volume2 from 'lucide-react-native/icons/volume-2';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '../design/AppText';
import { Icon } from '../design/Icon';
import { colours, minTouchSize, radius, spacing } from '../design/tokens';
import type { Language } from '../i18n/languages';

import { speakAll, stopSpeaking, voiceFor } from './speech';
import { readSpeed } from './speed';

interface ReadAloudButtonProps {
  /** The texts to read, in order. */
  texts: readonly string[];
  /** The language that the texts are in. */
  language: Language;
}

/**
 * Reads the question, its options and its explanation aloud, at the
 * learner's speed (SWR-APP-064, SWR-APP-067). Without a device voice for the
 * language, it tells the learner how to add one instead (SWR-APP-065).
 * Somali comes with the generated audio (SWR-APP-066). Give it a key that
 * changes with the question and the language, so that a new question stops
 * the reading.
 */
export function ReadAloudButton({ texts, language }: ReadAloudButtonProps) {
  const { t } = useTranslation();
  const [speaking, setSpeaking] = useState(false);
  const [notice, setNotice] = useState<string>();

  // The reading stops when the question or the screen goes.
  useEffect(() => stopSpeaking, []);

  async function start() {
    setNotice(undefined);
    if (language === 'so') {
      setNotice(t('readAloud.somaliLater'));
      return;
    }
    const voice = await voiceFor(language);
    if (voice === undefined) {
      setNotice(t('readAloud.noVoice', { language: t(`languageNames.${language}`) }));
      return;
    }
    setSpeaking(true);
    speakAll(texts, voice, readSpeed(), () => {
      setSpeaking(false);
    });
  }

  return (
    <View style={styles.box}>
      <Pressable
        accessibilityRole="button"
        onPress={() => {
          if (speaking) {
            stopSpeaking();
            setSpeaking(false);
          } else {
            void start();
          }
        }}
        style={({ pressed }) => [styles.button, pressed && styles.pressed]}
        testID="read-aloud"
      >
        <Icon icon={speaking ? Square : Volume2} colour={colours.mutedText} />
        <AppText>{speaking ? t('readAloud.stop') : t('readAloud.read')}</AppText>
      </Pressable>
      {notice !== undefined && (
        <AppText variant="muted" accessibilityLiveRegion="polite" testID="read-aloud-notice">
          {notice}
        </AppText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    gap: spacing.xs,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: spacing.s,
    minHeight: minTouchSize,
    minWidth: minTouchSize,
    paddingHorizontal: spacing.s,
    borderRadius: radius,
  },
  pressed: {
    backgroundColor: colours.pressed,
  },
});
