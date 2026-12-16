// The typeface of the app (ADR-012). The test setup stands in for expo-font,
// whose fonts load through a native module.
import { afterEach, describe, expect, it, jest } from '@jest/globals';
import { renderHook } from '@testing-library/react-native';
import { useFonts } from 'expo-font';
import { renderRouter, screen } from 'expo-router/testing-library';
import * as SplashScreen from 'expo-splash-screen';
import { Text } from 'react-native';

import RootLayout from '../../app/_layout';

import { useTypeface } from './fonts';
import { fontFamily } from './tokens';

const fonts = jest.mocked(useFonts);

afterEach(() => {
  fonts.mockReturnValue([true, null]);
});

describe('the typeface (ADR-012)', () => {
  it('loads the weights 400 and 600 of Readex Pro as one family', async () => {
    await renderHook(() => useTypeface());

    expect(fonts).toHaveBeenLastCalledWith([
      {
        fontFamily,
        fontDefinitions: [
          { path: expect.anything(), weight: 400 },
          { path: expect.anything(), weight: 600 },
        ],
      },
    ]);
  });

  it('is ready when the fonts have loaded, and not while they load', async () => {
    fonts.mockReturnValue([false, null]);
    const loading = await renderHook(() => useTypeface());
    expect(loading.result.current).toBe(false);

    fonts.mockReturnValue([true, null]);
    const loaded = await renderHook(() => useTypeface());
    expect(loaded.result.current).toBe(true);
  });

  it('lets the app show the system font when the fonts fail to load', async () => {
    fonts.mockReturnValue([false, new Error('The font file is missing')]);
    const failed = await renderHook(() => useTypeface());

    expect(failed.result.current).toBe(true);
  });

  it('keeps the native splash screen, and shows no text, until the fonts have loaded', async () => {
    jest.mocked(SplashScreen.hide).mockClear();
    fonts.mockReturnValue([false, null]);
    await renderRouter(
      { _layout: RootLayout, index: () => <Text>The first screen</Text> },
      { initialUrl: '/' },
    );

    expect(screen.queryByText('The first screen', { includeHiddenElements: true })).toBeNull();
    expect(SplashScreen.hide).not.toHaveBeenCalled();
  });
});
