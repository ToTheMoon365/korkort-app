// Reading aloud with the device's own voices (SWR-APP-064, SWR-APP-065,
// ADR-006). The app reads a language only with a voice for that language,
// never with a voice of another language.
import * as Speech from 'expo-speech';

import type { Language } from '../i18n/languages';

/** A device voice for the language, or undefined when the device has none. */
export async function voiceFor(language: Language): Promise<Speech.Voice | undefined> {
  const voices = await Speech.getAvailableVoicesAsync();
  return voices.find(
    (voice) => voice.language.toLowerCase().replace('_', '-').split('-')[0] === language,
  );
}

/**
 * Reads the texts one after the other with the voice, at the speed, and
 * calls `onEnd` after the last one or when the reading stops.
 */
export function speakAll(
  texts: readonly string[],
  voice: Speech.Voice,
  rate: number,
  onEnd: () => void,
): void {
  const [first, ...rest] = texts;
  if (first === undefined) {
    onEnd();
    return;
  }
  Speech.speak(first, {
    voice: voice.identifier,
    language: voice.language,
    rate,
    onDone: () => {
      speakAll(rest, voice, rate, onEnd);
    },
    onStopped: onEnd,
    onError: onEnd,
  });
}

/** Stops the reading. */
export function stopSpeaking(): void {
  void Speech.stop();
}
