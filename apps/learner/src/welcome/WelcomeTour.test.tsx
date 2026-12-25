// The welcome tour (SWR-APP-151), rendered with the app's layout and router.
// TC-APP-117 checks the same on a phone, with the look of the drawings.
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { parseRelease } from '@teoriproffs/content-schema';
import { router } from 'expo-router';
import { act, fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import {
  AccessibilityInfo,
  BackHandler,
  Dimensions,
  StyleSheet,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import * as Reanimated from 'react-native-reanimated';

import RootLayout from '../../app/_layout';
import * as config from '../account/config';
import * as releases from '../content/releases';
import type { Language } from '../i18n/languages';
import { fitOf } from '../design/fit';
import { raisedWaveEdge } from '../design/RaisedWave';
import { pageMargin } from '../design/tokens';
import { HomeScreen } from '../screens/HomeScreen';
import { SettingsScreen } from '../screens/SettingsScreen';
import { SignInScreen } from '../screens/SignInScreen';
import { TourScreen } from '../screens/TourScreen';
import { expectAccessible } from '../test/accessibility';
import {
  clearStoredChoices,
  deleteStore,
  secureItems,
  setDevelopmentBuild,
  setDeviceLanguage,
} from '../test/device';
import { openSettings } from '../test/settings';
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
  tour: TourScreen,
};

async function startApp() {
  const app = await renderRouter(routes, { initialUrl: '/' });
  // The first screen shows once the app has read whether someone is signed in.
  await screen.findAllByTestId(/^(welcome-tour|screen|home)$/);
  return app;
}

function pageLabel() {
  return screen.getByTestId('welcome-dots').props.accessibilityLabel as string;
}

/** How much the screens grow in the tests' window (D-136). */
function windowFit() {
  const { width, height } = Dimensions.get('window');
  return fitOf(width, height);
}

async function swipeTo(slot: number) {
  const { width } = Dimensions.get('window');
  await act(async () => {
    await fireEvent(screen.getByTestId('welcome-pager'), 'momentumScrollEnd', {
      nativeEvent: { contentOffset: { x: slot * width, y: 0 } },
    });
  });
}

/** Lays an element out at a size, as the device does; the pages off the screen too. */
async function layout(testID: string, size: { width: number; height: number }) {
  await act(async () => {
    await fireEvent(screen.getByTestId(testID, { includeHiddenElements: true }), 'layout', {
      nativeEvent: { layout: { x: 0, y: 0, ...size } },
    });
  });
}

/** Lays out the labels of pages 2 to 4 at once, small enough to stand beside the wave. */
async function measureLabels() {
  await act(async () => {
    for (const page of [2, 3, 4]) {
      await fireEvent(
        screen.getByTestId(`welcome-page-${String(page)}-label`, { includeHiddenElements: true }),
        'layout',
        { nativeEvent: { layout: { x: 0, y: 0, width: 150, height: 34 } } },
      );
    }
  });
}

/** The style of the row that holds a page's label. */
function labelStyle(page: number): ViewStyle {
  return (
    StyleSheet.flatten(
      screen.getByTestId(`welcome-page-${String(page)}-label-row`, { includeHiddenElements: true })
        .props.style as StyleProp<ViewStyle>,
    ) ?? {}
  );
}

/**
 * Moves the pager under the finger to a share of the way from the first page
 * to the second, without letting it go. The stand-in for Reanimated computes
 * the styles when the tour renders, so a measured width of Skip renders it.
 */
async function movePager(share: number) {
  const { width } = Dimensions.get('window');
  await act(async () => {
    await fireEvent.scroll(screen.getByTestId('welcome-pager'), {
      nativeEvent: { contentOffset: { x: share * width, y: 0 } },
    });
  });
  await layout('welcome-skip', { width: 60 + share, height: 48 });
}

/** The opacity and the transforms of a page. */
function pageMotion(page: number) {
  const style: ViewStyle =
    StyleSheet.flatten(
      screen.getByTestId(`welcome-page-${String(page)}`, { includeHiddenElements: true }).props
        .style as StyleProp<ViewStyle>,
    ) ?? {};
  return { opacity: style.opacity, transform: style.transform };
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

    // Get started becomes the button of the sign-in, which comes in over the
    // tour in place (D-135), while screen readers no longer reach the tour.
    await fireEvent.press(screen.getByRole('button', { name: 'Kom igång' }));
    expect(tourStore.seen()).toBe(true);
    expect(screen).toHavePathname('/');
    expect(screen.getByRole('header', { name: 'Logga in' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Skicka kod' })).toBeOnTheScreen();
    expect(screen.queryByRole('header', { name: 'Ett paket för varje körkort.' })).toBeNull();

    // Back returns to the page that the learner left.
    await fireEvent.press(screen.getByRole('button', { name: 'Tillbaka' }));
    expect(screen.queryByTestId('sign-in-email-step')).toBeNull();
    expect(screen.getByRole('header', { name: 'Ett paket för varje körkort.' })).toBeOnTheScreen();
    expect(pageLabel()).toBe('Sida 4 av 4');
    expect(screen.getByRole('button', { name: 'Kom igång' })).toBeOnTheScreen();
  });

  it('leads to the sign-in from any page with Skip, and back to that page', async () => {
    await startApp();
    await fireEvent.press(screen.getByRole('button', { name: 'Nästa' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Hoppa över' }));

    expect(tourStore.seen()).toBe(true);
    expect(screen).toHavePathname('/');
    expect(screen.getByRole('header', { name: 'Logga in' })).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('button', { name: 'Tillbaka' }));
    expect(screen.getByRole('header', { name: 'Varje svar förklarat.' })).toBeOnTheScreen();
    expect(pageLabel()).toBe('Sida 2 av 4');
  });

  it("leaves the sign-in with the phone's Back for the tour", async () => {
    // The listeners of the phone's Back, newest last, as Android calls them.
    type Listener = Parameters<typeof BackHandler.addEventListener>[1];
    const listeners: Listener[] = [];
    jest.spyOn(BackHandler, 'addEventListener').mockImplementation((_event, listener) => {
      listeners.push(listener);
      return {
        remove: () => {
          listeners.splice(listeners.indexOf(listener), 1);
        },
      };
    });
    await startApp();
    // The navigator listens too, before the sign-in comes.
    const before = listeners.length;
    await fireEvent.press(screen.getByRole('button', { name: 'Hoppa över' }));
    expect(screen.getByRole('header', { name: 'Logga in' })).toBeOnTheScreen();
    expect(listeners).toHaveLength(before + 1);

    await act(async () => {
      await Promise.resolve(
        listeners.at(-1)?.({ type: 'hardwareBackPress', timeStamp: Date.now() }),
      );
    });
    expect(screen.queryByTestId('sign-in-email-step')).toBeNull();
    expect(pageLabel()).toBe('Sida 1 av 4');
    expect(listeners).toHaveLength(before);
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
    expect(screen.getByText('Inget prov bokat än')).toBeOnTheScreen();
  });

  it.each([
    { build: 'development', who: 'nobody', email: undefined },
    { build: 'production', who: 'nobody', email: undefined },
    { build: 'development', who: 'a learner', email: 'learner@example.org' },
  ])(
    'TC-APP-265 shows the tour again from the settings of a $build build with $who signed in, and every way out leads back',
    async ({ build, email }) => {
      setDevelopmentBuild(build === 'development');
      tourStore.markSeen();
      if (email !== undefined) {
        secureItems().set('session.token', 'session-token');
        secureItems().set('session.email', email);
      }
      await startApp();
      await openSettings();
      const openTour = async () => {
        await fireEvent.press(screen.getByRole('button', { name: /^Se touren igen, / }));
        expect(screen).toHavePathname('/tour');
        expect(
          screen.getByRole('header', { name: 'Förstå trafiken. Klara provet.' }),
        ).toBeOnTheScreen();
        expect(pageLabel()).toBe('Sida 1 av 4');
      };
      const isBack = () => {
        expect(screen).toHavePathname('/settings');
        expect(screen.getByTestId('settings-page')).toHaveProp('pointerEvents', 'auto');
        expect(screen.queryAllByTestId('settings-email')).toHaveLength(email === undefined ? 0 : 1);
      };

      await openTour();
      await fireEvent.press(screen.getByRole('button', { name: 'Hoppa över' }));
      isBack();

      // The last page says that the learner is done, and not that they begin.
      await openTour();
      await swipeTo(3);
      expect(screen.queryByRole('button', { name: 'Kom igång' })).toBeNull();
      await fireEvent.press(screen.getByRole('button', { name: 'Klar' }));
      isBack();

      await openTour();
      await act(() => {
        router.back();
      });
      isBack();
      // The first start stays behind the learner.
      expect(tourStore.seen()).toBe(true);
    },
  );

  it('shows the home screen to a learner who is signed in', async () => {
    secureItems().set('session.token', 'session-token');
    secureItems().set('session.email', 'learner@example.org');
    await startApp();
    expect(screen.queryByTestId('welcome-tour')).toBeNull();
    expect(screen.getByText('Inget prov bokat än')).toBeOnTheScreen();
  });

  it('sizes each picture to the space between the wave and the texts, within its least and largest size', async () => {
    const { width } = Dimensions.get('window');
    await startApp();
    const crossroadsWidth = () =>
      (screen.getByTestId('crossroads').props.style as { width: number }).width;
    const { paddingTop: top } = StyleSheet.flatten(
      screen.getByTestId('welcome-page-1').props.contentContainerStyle as StyleProp<ViewStyle>,
    ) as { paddingTop: number };
    // The titles and texts of the four pages: the tallest of the first three sets their room.
    for (const [page, height] of [
      [1, 120],
      [2, 96],
      [3, 136],
      [4, 112],
    ] as const) {
      await layout(`welcome-page-${String(page)}-texts`, { width: 320, height });
    }
    await measureLabels();
    // The crossroads is 230 dp high at the size of the drawings, 410 dp wide.
    await layout('welcome-page-1-art', { width: 410, height: 230 });
    // The pager's height that leaves a space for the picture: below the wave,
    // the space, 24 dp, the tallest texts, 24 dp, and a dp for rounding, the
    // spaces grown with the screen.
    const fit = windowFit();
    const pagerFor = (space: number) => top + space + 24 * fit + 136 + 24 * fit + 1;

    // Room to spare: it grows only to its largest size, here the cap for wide screens.
    await layout('welcome-pager', { width, height: pagerFor(2000) });
    expect(crossroadsWidth()).toBeCloseTo(410 * Math.min((width * 1.25) / 410, 1.4));

    // Less room: it fills the space, whose margins keep room above and below.
    await layout('welcome-pager', { width, height: pagerFor(300) });
    expect(crossroadsWidth()).toBeCloseTo((410 * 300) / 230);

    // Too little room: it keeps 0.6 of its drawn size, and the page scrolls.
    await layout('welcome-pager', { width, height: pagerFor(100) });
    expect(crossroadsWidth()).toBeCloseTo(410 * 0.6);
  });

  it('names what pages 2 to 4 show in a label at the right, beside the wave, which fades out early in a swipe', async () => {
    await startApp();
    for (const label of ['Scenariofrågor', 'Skräddarsydd coach', 'Allt i en app']) {
      expect(screen.getByText(label, { includeHiddenElements: true })).toBeTruthy();
    }
    // Unseen until it is measured, so that it never shows at a passing place.
    expect(labelStyle(2).opacity).toBe(0);
    await measureLabels();

    // At the right, where the wave rises, halfway between the wave and the page.
    const { width, height } = Dimensions.get('window');
    const fit = windowFit();
    const { paddingTop: top } = StyleSheet.flatten(
      screen.getByTestId('welcome-page-2', { includeHiddenElements: true }).props
        .contentContainerStyle as StyleProp<ViewStyle>,
    ) as { paddingTop: number };
    const end = width - pageMargin * fit;
    const wave = raisedWaveEdge(width, height, end - 150, end);
    for (const page of [2, 3, 4]) {
      // At the right in every language, as the wave, which never mirrors.
      expect(labelStyle(page)).toMatchObject({ direction: 'ltr', alignItems: 'flex-end' });
      expect(labelStyle(page).paddingHorizontal).toBeCloseTo(pageMargin * fit);
      expect(labelStyle(page).top).toBeCloseTo((wave + top - 34) / 2);
    }

    // Gone when its page has moved 15 % of the way, before it reaches the
    // wave, and back only when the next page has come as near.
    await movePager(1);
    expect(labelStyle(2).opacity).toBe(1);
    await movePager(1.1);
    expect(labelStyle(2).opacity).toBeCloseTo(1 - 0.1 / 0.15);
    expect(labelStyle(3).opacity).toBe(0);
    await movePager(1.9);
    expect(labelStyle(2).opacity).toBe(0);
    expect(labelStyle(3).opacity).toBeCloseTo(1 - 0.1 / 0.15);
  });

  it('leaves room on the last page for Get started, which stands over the pager', async () => {
    await startApp();
    const bottom = (page: number) =>
      (
        StyleSheet.flatten(
          screen.getByTestId(`welcome-page-${String(page)}`, { includeHiddenElements: true }).props
            .contentContainerStyle as StyleProp<ViewStyle>,
        ) as { paddingBottom: number }
      ).paddingBottom;
    // The first three pages reach down to the row of Skip, the dots and Next,
    // 24 dp grown with the screen.
    const fit = windowFit();
    for (const page of [1, 2, 3]) expect(bottom(page)).toBeCloseTo(24 * fit);
    // The last leaves room for Get started, 48 dp high, and the 8 dp under it.
    expect(bottom(4)).toBeCloseTo((24 + 48 + 8) * fit);
    const footer = StyleSheet.flatten(
      screen.getByTestId('action-bar').props.style as StyleProp<ViewStyle>,
    ) as { marginTop: number };
    expect(footer.marginTop).toBeCloseTo(-(48 + 8) * fit);

    // Its picture gets the space that its own title and text leave above Get started.
    const { paddingTop: top } = StyleSheet.flatten(
      screen.getByTestId('welcome-page-1').props.contentContainerStyle as StyleProp<ViewStyle>,
    ) as { paddingTop: number };
    for (const [page, height] of [
      [1, 120],
      [2, 96],
      [3, 136],
      [4, 112],
    ] as const) {
      await layout(`welcome-page-${String(page)}-texts`, { width: 320, height });
    }
    await measureLabels();
    // The packages are 320 dp wide at the size of the drawings, and here 400 dp high.
    await layout('welcome-page-4-art', { width: 320, height: 400 });
    const { width } = Dimensions.get('window');
    await layout('welcome-pager', { width, height: top + 300 + (24 + 24) * fit + 136 + 1 });
    const space = 300 + 136 - 112 - (48 + 8) * fit;
    const art = StyleSheet.flatten(
      screen.getByTestId('welcome-page-4-art', { includeHiddenElements: true }).props
        .style as StyleProp<ViewStyle>,
    ) as { width: number };
    expect(art.width).toBeCloseTo((320 * space) / 400);
  });

  it('fades a page out as it leaves and the next in, beside it and never over it, and never leaves the screen empty', async () => {
    await startApp();
    expect(pageMotion(1)).toEqual({ opacity: 1, transform: [{ scale: 1 }] });
    expect(pageMotion(2)).toEqual({ opacity: 0, transform: [{ scale: 0.94 }] });
    // The share of the fade at a distance from the middle, eased in and out.
    const faded = (distance: number) => {
      const share = Math.min(1, distance / 0.85);
      return share * share * (3 - 2 * share);
    };

    // A quarter of the way: the first page has begun to fade out and shrink,
    // and the second has begun to fade in. Neither moves from its place in the pager.
    await movePager(0.25);
    expect(pageMotion(1).opacity).toBeCloseTo(1 - faded(0.25));
    expect(pageMotion(1).transform).toEqual([{ scale: 1 - 0.06 * 0.25 }]);
    expect(pageMotion(2).opacity).toBeCloseTo(1 - faded(0.75));

    // Halfway, both show a third.
    await movePager(0.5);
    expect(pageMotion(1).opacity).toBeCloseTo(1 - faded(0.5));
    expect(pageMotion(2).opacity).toBeCloseTo(1 - faded(0.5));
    expect(1 - faded(0.5)).toBeGreaterThan(0.33);

    // Three quarters of the way, the second page is as the first was at a quarter.
    await movePager(0.75);
    expect(pageMotion(2).opacity).toBeCloseTo(1 - faded(0.25));
    expect(pageMotion(2).transform).toEqual([{ scale: 1 - 0.06 * 0.25 }]);
  });

  it('does not shrink the pages when the system reduces motion', async () => {
    jest.spyOn(Reanimated, 'useReducedMotion').mockReturnValue(true);
    await startApp();
    await movePager(0.5);
    expect(pageMotion(1).transform).toEqual([]);
    expect(pageMotion(1).opacity).toBeGreaterThan(0);
    expect(pageMotion(1).opacity).toBeLessThan(1);
  });

  it('lets fingers and screen readers reach only the page on the screen', async () => {
    await startApp();
    const page = (number: number) =>
      screen.getByTestId(`welcome-page-${String(number)}`, { includeHiddenElements: true });
    expect([1, 2, 3, 4].map((number) => page(number).props.pointerEvents as string)).toEqual([
      'auto',
      'none',
      'none',
      'none',
    ]);
    await swipeTo(1);
    expect(page(1).props.pointerEvents).toBe('none');
    expect(page(2).props.pointerEvents).toBe('auto');
    expect(page(2).props.importantForAccessibility).toBe('auto');
    expect(page(1).props.importantForAccessibility).toBe('no-hide-descendants');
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

describe('TC-APP-118 trying without an account after the tour (SWR-APP-153)', () => {
  it('offers the free tier below the sign-in that the tour leads to, as a button that leads to it', async () => {
    jest.spyOn(config, 'apiUrl').mockReturnValue('https://api.teoriproffs.test');
    // Only the test package, whose release has a free tier, in a new store.
    const test = releases
      .bundledReleases()
      .filter((release) => parseRelease(release).package.id === 'test');
    jest.spyOn(releases, 'bundledReleases').mockReturnValue(test);
    deleteStore();
    await startApp();
    await fireEvent.press(screen.getByRole('button', { name: 'Hoppa över' }));
    expect(screen.getByRole('header', { name: 'Logga in' })).toBeOnTheScreen();

    // The home screen no longer stands below the sign-in: this button leads to it (SYS-080).
    await fireEvent.press(screen.getByRole('button', { name: 'Prova gratis utan konto' }));

    expect(screen).toHavePathname('/');
    expect(screen.queryByTestId('welcome-tour')).toBeNull();
    expect(screen.getByTestId('door-plan')).toBeOnTheScreen();
    expect(screen.getByTestId('door-exam')).toBeOnTheScreen();
  });

  it('offers to try everything without an account in a build without the API (D-116)', async () => {
    jest.spyOn(config, 'apiUrl').mockReturnValue(undefined);
    await startApp();
    await fireEvent.press(screen.getByRole('button', { name: 'Hoppa över' }));

    expect(screen.getByRole('button', { name: 'Prova gratis utan konto' })).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Prova gratis utan konto' }));
    expect(screen.getByTestId('door-plan')).toBeOnTheScreen();
  });

  it('offers nothing to try where the package has no free tier and the API is there', async () => {
    jest.spyOn(config, 'apiUrl').mockReturnValue('https://api.teoriproffs.test');
    const withoutFreeTier = releases
      .bundledReleases()
      .map(parseRelease)
      .filter((release) => release.package.id === 'se-b-preview')
      .map((release) => ({ ...release, package: { ...release.package, freeTier: undefined } }));
    jest.spyOn(releases, 'bundledReleases').mockReturnValue(withoutFreeTier);
    deleteStore();
    await startApp();
    await fireEvent.press(screen.getByRole('button', { name: 'Hoppa över' }));

    expect(screen.getByRole('header', { name: 'Logga in' })).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Prova gratis utan konto' })).toBeNull();
  });
});
