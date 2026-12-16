// The welcome tour (SWR-APP-151), rendered with the app's layout and router.
// TC-APP-117 checks the same on a phone, with the look of the drawings.
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import { AccessibilityInfo, Dimensions } from 'react-native';

import RootLayout from '../../app/_layout';
import type { Language } from '../i18n/languages';
import { HomeScreen } from '../screens/HomeScreen';
import { SignInScreen } from '../screens/SignInScreen';
import { expectAccessible } from '../test/accessibility';
import { clearStoredChoices, secureItems, setDeviceLanguage } from '../test/device';
import { shownTexts, textsOf } from '../test/texts';

import { tourStore } from './tourStore';

const routes = { _layout: RootLayout, index: HomeScreen, 'sign-in': SignInScreen };

async function startApp() {
  const app = await renderRouter(routes, { initialUrl: '/' });
  // The first screen shows once the app has read whether someone is signed in.
  await screen.findAllByTestId(/^(welcome-tour|screen)$/);
  return app;
}

function pageLabel() {
  return screen.getByTestId('welcome-dots').props.accessibilityLabel as string;
}

async function swipeTo(slot: number) {
  const { width } = Dimensions.get('window');
  await act(async () => {
    await fireEvent(screen.getByTestId('welcome-pager'), 'momentumScrollEnd', {
      nativeEvent: { contentOffset: { x: slot * width, y: 0 } },
    });
  });
}

beforeEach(() => {
  clearStoredChoices();
  setDeviceLanguage('sv');
  jest.mocked(tourStore.seen).mockReturnValue(false);
  jest.mocked(tourStore.markSeen).mockClear();
});

afterEach(() => {
  jest.mocked(tourStore.seen).mockReturnValue(true);
  jest.restoreAllMocks();
});

describe('TC-APP-117 the welcome tour (SWR-APP-151)', () => {
  it('shows the tour at the first start, pages through it with Next and leads to the sign-in', async () => {
    const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility');
    await startApp();

    expect(
      screen.getByRole('header', { name: 'Förstå trafiken. Klara provet.' }),
    ).toBeOnTheScreen();
    expect(
      screen.getByRole('image', {
        name: 'En korsning med trafikljus, där en buss, en lastbil, en taxi, en motorcykel och en bil möts.',
      }),
    ).toBeOnTheScreen();
    expect(pageLabel()).toBe('Sida 1 av 4');

    await fireEvent.press(screen.getByRole('button', { name: 'Nästa' }));
    expect(pageLabel()).toBe('Sida 2 av 4');
    expect(screen.getByRole('header', { name: 'Varje svar förklarat.' })).toBeOnTheScreen();
    expect(announce).toHaveBeenLastCalledWith('Sida 2 av 4. Varje svar förklarat.');

    await fireEvent.press(screen.getByRole('button', { name: 'Nästa' }));
    expect(screen.getByRole('header', { name: 'Fastnat? Fråga coachen.' })).toBeOnTheScreen();
    // The coach's answer is marked as made by AI, as every answer of the coach is (SYS-035).
    expect(screen.getByText('Svar skapat av AI')).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('button', { name: 'Nästa' }));
    expect(pageLabel()).toBe('Sida 4 av 4');
    expect(screen.getByRole('header', { name: 'Ett paket för varje körkort.' })).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Nästa' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Hoppa över' })).toBeNull();

    await fireEvent.press(screen.getByRole('button', { name: 'Kom igång' }));
    expect(tourStore.markSeen).toHaveBeenCalledTimes(1);
    expect(screen).toHavePathname('/sign-in');

    // The home screen is below the sign-in, so the app is open without an account (SYS-080).
    await fireEvent.press(screen.getByRole('button', { name: 'Tillbaka' }));
    expect(screen.getByText('Förbered dig inför kunskapsprovet för körkort')).toBeOnTheScreen();
    expect(screen.queryByTestId('welcome-tour')).toBeNull();
  });

  it('leads to the sign-in from any page with Skip', async () => {
    await startApp();
    await fireEvent.press(screen.getByRole('button', { name: 'Nästa' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Hoppa över' }));

    expect(tourStore.markSeen).toHaveBeenCalledTimes(1);
    expect(screen).toHavePathname('/sign-in');
  });

  it('follows a swipe to another page', async () => {
    await startApp();
    await swipeTo(2);
    expect(pageLabel()).toBe('Sida 3 av 4');
    await swipeTo(3);
    expect(screen.getByRole('button', { name: 'Kom igång' })).toBeOnTheScreen();
    await swipeTo(0);
    expect(pageLabel()).toBe('Sida 1 av 4');
  });

  it('shows the home screen once the tour is seen', async () => {
    jest.mocked(tourStore.seen).mockReturnValue(true);
    await startApp();
    expect(screen.queryByTestId('welcome-tour')).toBeNull();
    expect(screen.getByText('Förbered dig inför kunskapsprovet för körkort')).toBeOnTheScreen();
  });

  it('shows the home screen to a learner who is signed in', async () => {
    secureItems().set('session.token', 'session-token');
    secureItems().set('session.email', 'learner@example.org');
    await startApp();
    expect(screen.queryByTestId('welcome-tour')).toBeNull();
    expect(screen.getByText('Förbered dig inför kunskapsprovet för körkort')).toBeOnTheScreen();
  });

  it('reads from right to left in Arabic, with the first page on the right', async () => {
    setDeviceLanguage('ar', 'rtl');
    const { width } = Dimensions.get('window');
    await startApp();

    expect(screen.getByTestId('welcome-tour')).toHaveStyle({ direction: 'rtl' });
    const pager = screen.getByTestId('welcome-pager');
    expect(pager).toHaveStyle({ direction: 'ltr' });
    expect(pager.props.contentOffset).toEqual({ x: 3 * width, y: 0 });
    expect(pageLabel()).toBe('الصفحة 1 من 4');

    // The page to the left of the first is the second.
    await swipeTo(2);
    expect(pageLabel()).toBe('الصفحة 2 من 4');
    expect(screen.getByRole('header', { name: 'كل إجابة مشروحة.' })).toBeOnTheScreen();
  });

  it.each<Language>(['sv', 'en', 'ar', 'so'])(
    'shows only interface texts of %s, and is accessible on every page',
    async (language) => {
      setDeviceLanguage(language, language === 'ar' ? 'rtl' : 'ltr');
      await startApp();
      const allowed = textsOf(language);
      for (let page = 1; page <= 4; page++) {
        expect(shownTexts().filter((text) => !allowed.has(text))).toEqual([]);
        expectAccessible();
        if (page < 4) await fireEvent.press(screen.getByTestId('welcome-next'));
      }
    },
  );
});
