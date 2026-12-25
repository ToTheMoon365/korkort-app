// The way between the head of Home and the pages that grow out of it and go
// back into it (C57), Framsteg (D-200) and the settings (D-207), through the
// app's real layout and router: on an iPhone, where the page takes the place of
// Home, and on Android, where Home stays drawn under it.
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { parseRelease } from '@teoriproffs/content-schema';
import { recordAnswer } from '@teoriproffs/local-store';
import { router } from 'expo-router';
import { act, fireEvent, renderRouter, screen, waitFor, within } from 'expo-router/testing-library';
import { BackHandler, Platform } from 'react-native';
import * as Reanimated from 'react-native-reanimated';
import type { TestInstance } from 'test-renderer';

import RootLayout from '../../app/_layout';
import * as releases from '../content/releases';
import * as homeFrame from '../home/homeFrame';
import { openStore } from '../store/StoreProvider';
import { clearStoredChoices, deleteStore, setDeviceLanguage } from '../test/device';

import { LegalScreen } from './LegalScreen';
import { OpenSourceScreen } from './OpenSourceScreen';
import { ProgressScreen } from './ProgressScreen';
import { SettingsScreen } from './SettingsScreen';
import { StartScreen } from './StartScreen';

// A copy of the module, in which a test says which phone it runs on. Jest runs the app as on an iPhone.
jest.mock('../home/homeFrame', () => ({
  __esModule: true,
  ...jest.requireActual<typeof homeFrame>('../home/homeFrame'),
}));

const routes = {
  _layout: RootLayout,
  index: StartScreen,
  progress: ProgressScreen,
  settings: SettingsScreen,
  legal: LegalScreen,
  'open-source': OpenSourceScreen,
  other: () => null,
};

/** The pages: what on Home opens each, its address, and the test ID of the page. */
const pages = [
  { name: 'Framsteg', opener: 'standing-open', address: '/progress', page: 'progress' },
  { name: 'the settings', opener: 'settings', address: '/settings', page: 'settings-page' },
] as const;

const testReleases = releases
  .bundledReleases()
  .map(parseRelease)
  .filter((release) => release.package.id === 'test');

/** The listeners of the phone's Back button, the last one first in line. */
let backs: (() => unknown)[] = [];

beforeEach(() => {
  jest.useFakeTimers();
  jest.spyOn(releases, 'bundledReleases').mockReturnValue(testReleases);
  clearStoredChoices();
  deleteStore();
  setDeviceLanguage('sv');
  backs = [];
  jest.spyOn(BackHandler, 'addEventListener').mockImplementation((_event, listener) => {
    const back = () => listener({ type: 'hardwareBackPress', timeStamp: Date.now() });
    backs.push(back);
    return {
      remove: () => {
        backs = backs.filter((other) => other !== back);
      },
    };
  });
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

/** Waits until the page stands still as itself, and takes touches. */
async function grown(page: string) {
  await waitFor(() => {
    expect(screen.getByTestId(page)).toHaveProp('pointerEvents', 'auto');
  });
}

/** Waits until Home stands there again, with all that it had. */
async function home(page: string) {
  await waitFor(() => {
    expect(screen).toHavePathname('/');
  });
  expect(screen.queryByTestId(page)).toBeNull();
  expect(homeFrame.homeGone.get()).toBe(0);
}

/** How the stack of pages shows the one that holds the element. */
function presentationOf(element: TestInstance | null): unknown {
  if (element === null) return undefined;
  return element.props.stackPresentation ?? presentationOf(element.parent);
}

/** The phones, with how a page opens there that lies over one that stays drawn. */
const phones = [
  { phone: 'an iPhone', os: 'ios', presentation: 'push' },
  { phone: 'Android', os: 'android', presentation: 'transparentModal' },
] as const;

function runOn(os: 'ios' | 'android') {
  jest.replaceProperty(Platform, 'OS', os);
  jest.replaceProperty(homeFrame, 'pageStaysUnder', os === 'android');
}

/** Each page on each phone. */
const everyWay = pages.flatMap((page) => phones.map((phone) => ({ ...page, ...phone })));

describe.each(everyWay)('TC-APP-239 the way between Home and $name on $phone (C57)', (on) => {
  const { opener, address, page } = on;
  const open = () => fireEvent.press(screen.getByTestId(opener));

  beforeEach(() => {
    runOn(on.os);
  });

  it('grows out of the head of Home and goes back into it, time after time', async () => {
    await renderRouter(routes, { initialUrl: '/' });
    await open();
    await grown(page);
    expect(screen).toHavePathname(address);
    expect(screen).toHaveSearchParams({ from: 'home' });
    // Only an ordinary page has the swipe back of an iPhone, and only a page that lets Home through keeps it drawn on Android.
    expect(presentationOf(screen.getByTestId(page))).toBe(on.presentation);

    await fireEvent.press(screen.getByRole('button', { name: 'Tillbaka' }));
    await home(page);

    await open();
    await grown(page);
    await act(() => {
      backs.at(-1)?.();
    });
    await home(page);
  });

  it('goes back into Home with the figures that have changed since', async () => {
    await renderRouter(routes, { initialUrl: '/' });
    const before = String(screen.getByTestId('standing-open').props.accessibilityLabel);
    await open();
    await grown(page);

    await act(() => {
      router.push('/other');
    });
    recordAnswer(
      openStore(),
      { package: 'test', questionId: 'test-q-1-01', answer: 'a', sessionId: 'session' },
      { now: Date.now(), random: new Uint8Array(10) },
    );
    await act(() => {
      router.back();
    });
    expect(screen).toHavePathname(address);

    await fireEvent.press(screen.getByRole('button', { name: 'Tillbaka' }));
    await home(page);
    expect(screen.getByTestId('standing-open').props.accessibilityLabel).not.toBe(before);
  });

  it('closes at once with the phone’s Back before it has grown', async () => {
    await renderRouter(routes, { initialUrl: '/' });
    await act(() => {
      router.push({ pathname: address, params: { from: 'home' } });
    });
    expect(screen.getByTestId(page)).toHaveProp('pointerEvents', 'box-only');
    await act(() => {
      backs.at(-1)?.();
    });
    await home(page);
  });
});

describe.each(pages)('TC-APP-239 the way between Home and $name (C57)', (way) => {
  const { opener, address, page } = way;
  const open = () => fireEvent.press(screen.getByTestId(opener));

  it('stands as itself again when another page opened over it on its way back', async () => {
    await renderRouter(routes, { initialUrl: '/' });
    await open();
    await grown(page);
    await fireEvent.press(screen.getByRole('button', { name: 'Tillbaka' }));
    await act(() => {
      router.push('/other');
    });
    // The page closes the other one as it arrives, and is still there itself.
    await waitFor(() => {
      expect(screen).toHavePathname(address);
    });
    await grown(page);
    await fireEvent.press(screen.getByRole('button', { name: 'Tillbaka' }));
    await home(page);
  });

  it('opens as any other page when the phone asks for reduced motion', async () => {
    jest.spyOn(Reanimated, 'useReducedMotion').mockReturnValue(true);
    await renderRouter(routes, { initialUrl: '/' });
    await open();
    expect(screen).toHavePathname(address);
    expect(screen).toHaveSearchParams({});
    expect(screen.getByTestId(page)).toHaveProp('pointerEvents', 'auto');
    await fireEvent.press(screen.getByRole('button', { name: 'Tillbaka' }));
    await home(page);
  });
});

describe.each(phones)('the pages that fade in over the settings on $phone (S26, S27)', (on) => {
  it.each([
    { link: 'settings-privacy-notice', page: 'legal' },
    { link: 'settings-terms-of-use', page: 'legal' },
    { link: 'open-source', page: 'open-source-page' },
  ])('keeps the settings drawn under the page of $link', async ({ link, page }) => {
    runOn(on.os);
    await renderRouter(routes, { initialUrl: '/settings' });
    await fireEvent.press(screen.getByTestId(link));
    const opened = screen.getByTestId(page);
    expect(presentationOf(opened)).toBe(on.presentation);
    await fireEvent.press(within(opened).getByTestId('back-button'));
    expect(screen).toHavePathname('/settings');
  });
});
