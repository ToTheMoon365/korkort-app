import { ReadexPro_400Regular } from '@expo-google-fonts/readex-pro/400Regular';
import { ReadexPro_600SemiBold } from '@expo-google-fonts/readex-pro/600SemiBold';
import { useFonts } from 'expo-font';

import { fontFamily } from './tokens';

/**
 * Loads the two weights of Readex Pro as one family, so that a style picks
 * the weight with fontWeight on Android and iOS alike: 400 to read, and 600
 * for titles, labels and buttons (ADR-012). Each weight is imported on its
 * own, so that the app holds only these two files. The fonts are under the
 * SIL Open Font License, and the open-source notices show it (SWR-APP-142).
 *
 * @returns whether the fonts are ready. The app shows nothing until then, and
 * the native splash screen stays, so that no text first shows in the system
 * font and then changes.
 */
export function useTypeface(): boolean {
  const [loaded, error] = useFonts([
    {
      fontFamily,
      fontDefinitions: [
        { path: ReadexPro_400Regular, weight: 400 },
        { path: ReadexPro_600SemiBold, weight: 600 },
      ],
    },
  ]);
  // Without its files the app still works, in the system font.
  return loaded || error !== null;
}
