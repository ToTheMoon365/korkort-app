// The welcome tour (SWR-APP-151), rendered with the app's layout and router.
// TC-APP-117 checks the same on a phone, with the look of the drawings.
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import {
  AccessibilityInfo,
  Dimensions,
  StyleSheet,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import RootLayout from '../../app/_layout';
import type { Language } from '../i18n/languages';
import { HomeScreen } from '../screens/HomeScreen';
import { SettingsScreen } from '../screens/SettingsScreen';
import { SignInScreen } from '../screens/SignInScreen';
import { expectAccessible } from '../test/accessibility';
import {
  clearStoredChoices,
  secureItems,
  setDevelopmentBuild,
  setDeviceLanguage,
} from '../test/device';
import { shownTexts, textsOf } from '../test/texts';

import { tourStore } from './tourStore';

// The other tests start on the home screen with a mock of the store (setup.ts).
// These use the store itself, which clearStoredChoices() empties, so that each
// starts as a new install.
jest.unmock('./tourStore');

const routes = {
  _layout: RootLayout,
  index: HomeScreen,
  'sign-in': SignInScreen,
  settings: SettingsScreen,
};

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
});

afterEach(() => {
  jest.restoreAllMocks();
  setDevelopmentBuild(true);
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
    expect(tourStore.seen()).toBe(true);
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

    expect(tourStore.seen()).toBe(true);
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
    tourStore.markSeen();
    await startApp();
    expect(screen.queryByTestId('welcome-tour')).toBeNull();
    expect(screen.getByText('Förbered dig inför kunskapsprovet för körkort')).toBeOnTheScreen();
  });

  it('shows the tour again from the settings of a development build', async () => {
    tourStore.markSeen();
    await startApp();
    await fireEvent.press(screen.getByText('Inställningar'));
    expect(screen.getByRole('header', { name: 'Välkomsttouren' })).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('button', { name: 'Visa touren igen' }));
    expect(tourStore.seen()).toBe(false);
    expect(screen).toHavePathname('/');
    expect(
      screen.getByRole('header', { name: 'Förstå trafiken. Klara provet.' }),
    ).toBeOnTheScreen();
    expect(pageLabel()).toBe('Sida 1 av 4');
  });

  it('offers no way back to the tour in a production build', async () => {
    setDevelopmentBuild(false);
    tourStore.markSeen();
    await startApp();
    await fireEvent.press(screen.getByText('Inställningar'));
    expect(screen.getByRole('header', { name: 'Inställningar' })).toBeOnTheScreen();
    expect(screen.queryByRole('header', { name: 'Välkomsttouren' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Visa touren igen' })).toBeNull();
  });

  it('shows the home screen to a learner who is signed in', async () => {
    secureItems().set('session.token', 'session-token');
    secureItems().set('session.email', 'learner@example.org');
    await startApp();
    expect(screen.queryByTestId('welcome-tour')).toBeNull();
    expect(screen.getByText('Förbered dig inför kunskapsprovet för körkort')).toBeOnTheScreen();
  });

  it('sizes each picture to the space between the wave and the texts, within its least and largest size', async () => {
    const { width } = Dimensions.get('window');
    await startApp();
    // The pages off the screen are hidden from screen readers, but are laid out.
    const layout = async (testID: string, size: { width: number; height: number }) => {
      await act(async () => {
        await fireEvent(screen.getByTestId(testID, { includeHiddenElements: true }), 'layout', {
          nativeEvent: { layout: { x: 0, y: 0, ...size } },
        });
      });
    };
    const crossroadsWidth = () =>
      (screen.getByTestId('crossroads').props.style as { width: number }).width;
    const { paddingTop: top } = StyleSheet.flatten(
      screen.getByTestId('welcome-page-1').props.contentContainerStyle as StyleProp<ViewStyle>,
    ) as { paddingTop: number };
    // The titles and texts of the four pages: the tallest sets the room of all.
    for (const [page, height] of [
      [1, 120],
      [2, 96],
      [3, 136],
      [4, 112],
    ] as const) {
      await layout(`welcome-page-${String(page)}-texts`, { width: 320, height });
    }
    // The crossroads is 230 dp high at the size of the drawings, 410 dp wide.
    await layout('welcome-page-1-art', { width: 410, height: 230 });
    // The pager's height that leaves a space for the picture: below the wave,
    // the space, 24 dp, the tallest texts, 24 dp, and a dp for rounding.
    const pagerFor = (space: number) => top + space + 24 + 136 + 24 + 1;

    // Room to spare: it grows only to its largest size, here the cap for wide screens.
    await layout('welcome-pager', { width, height: pagerFor(2000) });
    expect(crossroadsWidth()).toBeCloseTo(410 * Math.min((width * 1.25) / 410, 1.4));

    // Less room: it fills 85 % of the space, and keeps room above and below.
    await layout('welcome-pager', { width, height: pagerFor(300) });
    expect(crossroadsWidth()).toBeCloseTo((410 * (300 * 0.85)) / 230);

    // Too little room: it keeps 0.6 of its drawn size, and the page scrolls.
    await layout('welcome-pager', { width, height: pagerFor(100) });
    expect(crossroadsWidth()).toBeCloseTo(410 * 0.6);
  });

  it('keeps the dots between Skip and Next, or under them when they leave no room', async () => {
    await startApp();
    const place = () => screen.getByTestId('welcome-dots-place');
    expect(place()).toHaveStyle({ position: 'absolute' });
    // At a large text size, Skip is too wide for the dots beside it.
    await act(async () => {
      await fireEvent(screen.getByTestId('welcome-skip'), 'layout', {
        nativeEvent: { layout: { x: 0, y: 0, width: 400, height: 48 } },
      });
    });
    expect(place()).not.toHaveStyle({ position: 'absolute' });
    expect(pageLabel()).toBe('Sida 1 av 4');
  });

  it('scrolls a page only when its content is taller than the screen', async () => {
    await startApp();
    const page = () => screen.getByTestId('welcome-page-1');
    await act(async () => {
      await fireEvent(page(), 'layout', {
        nativeEvent: { layout: { x: 0, y: 0, width: 360, height: 600 } },
      });
      await fireEvent(page(), 'contentSizeChange', 360, 600);
    });
    expect(page().props.scrollEnabled).toBe(false);
    await act(async () => {
      await fireEvent(page(), 'contentSizeChange', 360, 720);
    });
    expect(page().props.scrollEnabled).toBe(true);
    expect(page().props.showsVerticalScrollIndicator).toBe(true);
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
