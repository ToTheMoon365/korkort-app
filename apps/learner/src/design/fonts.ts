import { ReadexPro_400Regular } from '@expo-google-fonts/readex-pro/400Regular';
import { ReadexPro_500Medium } from '@expo-google-fonts/readex-pro/500Medium';
import { ReadexPro_600SemiBold } from '@expo-google-fonts/readex-pro/600SemiBold';
import { ReadexPro_700Bold } from '@expo-google-fonts/readex-pro/700Bold';
import { useFonts } from 'expo-font';

import { fontFamily } from './tokens';

/**
 * Loads the four weights of Readex Pro as one family, so that a style picks
 * the weight with fontWeight on Android and iOS alike (design language,
 * section 5). Each weight is imported on its own, so that the app holds only
 * these four files. The fonts are under the SIL Open Font License, and the
 * open-source notices show it (SWR-APP-142).
 *
 * @returns whether the fonts are ready. The app shows nothing until then,
 * so that no text first shows in the system font and then changes.
 */
export function useTypeface(): boolean {
  const [loaded, error] = useFonts([
    {
      fontFamily,
      fontDefinitions: [
        { path: ReadexPro_400Regular, weight: 400 },
        { path: ReadexPro_500Medium, weight: 500 },
        { path: ReadexPro_600SemiBold, weight: 600 },
        { path: ReadexPro_700Bold, weight: 700 },
      ],
    },
  ]);
  // Without its files the app still works, in the system font.
  return loaded || error !== null;
}
