// The full-screen image of a question through the app's real layout, router
// and local store, with the release and the images of the test package
// (SWR-APP-004, ADR-011). The system test case TC-APP-003 checks the pinch
// and the pan on a device (WP-038).
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { parseRelease } from '@teoriproffs/content-schema';
import { fireEvent, renderRouter, screen } from 'expo-router/testing-library';

import RootLayout from '../../app/_layout';
import * as releases from '../content/releases';
import { clearStoredChoices, deleteStore, setDeviceLanguage } from '../test/device';

import { ImageScreen } from './ImageScreen';
import { PracticeScreen } from './PracticeScreen';
import { PracticeSessionScreen } from './PracticeSessionScreen';
import { StartScreen } from './StartScreen';

const routes = {
  _layout: RootLayout,
  index: StartScreen,
  'practice/index': PracticeScreen,
  'practice/session': PracticeSessionScreen,
  image: ImageScreen,
};

async function press(name: string) {
  await fireEvent.press(screen.getByRole('button', { name }));
}

const testPackageOnly = releases
  .bundledReleases()
  .map(parseRelease)
  .filter((release) => release.package.id === 'test');

beforeEach(() => {
  jest.spyOn(releases, 'bundledReleases').mockReturnValue(testPackageOnly);
  clearStoredChoices();
  deleteStore();
  setDeviceLanguage('sv');
  // The first question of test area 2 comes first: it has an image that is needed to answer.
  jest.spyOn(Math, 'random').mockReturnValue(0);
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('the image of a question in full screen (SWR-APP-004, SWR-APP-223)', () => {
  it('TC-APP-179 opens the image, zooms it to four times its size with the buttons, and closes it', async () => {
    await renderRouter(routes, { initialUrl: '/practice' });
    await press('Testområde 2, 30 frågor');
    expect(screen.getByRole('image', { name: 'Testmärke Z1' })).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('imagebutton', { name: 'Testmärke Z1' }));
    expect(screen.getByTestId('zoomed-image')).toBeOnTheScreen();
    expect(screen.getByRole('image', { name: 'Testmärke Z1' })).toBeOnTheScreen();
    expect(screen.getByTestId('zoom-hint')).toHaveTextContent(
      'Nyp för att zooma, eller använd knapparna. Tryck på en punkt för att flytta den till mitten.',
    );
    // The size between the buttons, which screen readers announce as it changes.
    expect(screen.getByTestId('zoom-level')).toHaveTextContent('100 %');
    expect(screen.getByTestId('zoom-level')).toHaveProp('accessibilityLiveRegion', 'polite');
    expect(screen.getByRole('button', { name: 'Zooma ut' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Zooma in' })).toBeEnabled();

    for (const level of ['200 %', '300 %', '400 %']) {
      await press('Zooma in');
      expect(screen.getByTestId('zoom-level')).toHaveTextContent(level);
    }
    expect(screen.getByRole('button', { name: 'Zooma in' })).toBeDisabled();
    await press('Zooma ut');
    expect(screen.getByTestId('zoom-level')).toHaveTextContent('300 %');

    await press('Stäng bilden');
    expect(screen.getByTestId('question-test-q-2-01')).toBeOnTheScreen();
  });

  it('says so when the question or its image is missing', async () => {
    await renderRouter(routes, { initialUrl: '/image?package=test&question=no-such-question' });

    expect(screen.getByText('Bilden finns inte.')).toBeOnTheScreen();
  });
});
