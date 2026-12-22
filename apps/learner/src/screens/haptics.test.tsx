// The haptic of Svara and the setting that turns the app's haptics off
// (D-176), through the app's router and store with the test package.
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { parseRelease } from '@kortklar/content-schema';
import { fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import Storage from 'expo-sqlite/kv-store';

import RootLayout from '../../app/_layout';
import * as releases from '../content/releases';
import { clearStoredChoices, deleteStore, setDeviceLanguage } from '../test/device';

import { PracticeScreen } from './PracticeScreen';
import { PracticeSessionScreen } from './PracticeSessionScreen';
import { SettingsScreen } from './SettingsScreen';
import { StartScreen } from './StartScreen';

jest.mock('expo-haptics', () => ({
  __esModule: true,
  notificationAsync: jest.fn(() => Promise.resolve()),
  selectionAsync: jest.fn(() => Promise.resolve()),
  NotificationFeedbackType: { Success: 'success', Warning: 'warning', Error: 'error' },
}));

const haptics = jest.requireMock<{ notificationAsync: jest.Mock; selectionAsync: jest.Mock }>(
  'expo-haptics',
);

const routes = {
  _layout: RootLayout,
  index: StartScreen,
  settings: SettingsScreen,
  'practice/index': PracticeScreen,
  'practice/session': PracticeSessionScreen,
};

/** The release of the test package alone, as in the tests of practice. */
const testPackageOnly = releases
  .bundledReleases()
  .map(parseRelease)
  .filter((release) => release.package.id === 'test');

beforeEach(() => {
  jest.spyOn(releases, 'bundledReleases').mockReturnValue(testPackageOnly);
  clearStoredChoices();
  deleteStore();
  setDeviceLanguage('sv');
  jest.spyOn(Math, 'random').mockReturnValue(0);
  haptics.notificationAsync.mockClear();
  haptics.selectionAsync.mockClear();
});

afterEach(() => {
  jest.restoreAllMocks();
});

/** Selects the right or a wrong option of the question on the screen and taps Svara. */
async function answerShown(correct: boolean) {
  const id = String(screen.getByTestId(/^question-test-q-/).props.testID).replace('question-', '');
  const option = testPackageOnly[0]?.questions
    .find((question) => question.id === id)
    ?.options.find((candidate) => candidate.correct === correct);
  await fireEvent.press(screen.getByTestId(`option-${option?.id ?? ''}`));
  await fireEvent.press(screen.getByRole('button', { name: 'Svara' }));
}

describe('haptics', () => {
  it('TC-APP-183 gives Svara its own haptic for a right and for a wrong answer', async () => {
    await renderRouter(routes, { initialUrl: '/practice/session' });

    await answerShown(true);
    expect(haptics.notificationAsync).toHaveBeenLastCalledWith('success');

    await fireEvent.press(screen.getByRole('button', { name: 'Nästa fråga' }));
    await answerShown(false);
    expect(haptics.notificationAsync).toHaveBeenLastCalledWith('warning');
    expect(haptics.notificationAsync).toHaveBeenCalledTimes(2);
  });

  it('TC-APP-184 turns the haptics off in Inställningar and keeps the choice', async () => {
    await renderRouter(routes, { initialUrl: '/settings' });
    expect(screen.getByTestId('haptics-on')).toBeChecked();

    await fireEvent.press(screen.getByTestId('haptics-off'));

    expect(screen.getByTestId('haptics-off')).toBeChecked();
    expect(Storage.getItemSync('haptics')).toBe('off');
    expect(haptics.selectionAsync).not.toHaveBeenCalled();
  });

  it('TC-APP-184 gives no haptic for Svara or Spara once the haptics are off', async () => {
    Storage.setItemSync('haptics', 'off');
    await renderRouter(routes, { initialUrl: '/practice/session' });

    await fireEvent.press(screen.getByRole('togglebutton', { name: 'Spara frågan' }));
    await answerShown(true);

    expect(haptics.selectionAsync).not.toHaveBeenCalled();
    expect(haptics.notificationAsync).not.toHaveBeenCalled();
  });
});
