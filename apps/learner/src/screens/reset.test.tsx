// The development build's reset (the PO, 2026-12-22): it deletes the
// learner's data on the device and starts the app again from the first start.
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { parseRelease } from '@teoriproffs/content-schema';
import { answerEvents, recordAnswer } from '@teoriproffs/local-store';
import Storage from 'expo-sqlite/kv-store';
import { fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import { DevSettings } from 'react-native';

import RootLayout from '../../app/_layout';
import * as releases from '../content/releases';
import { languageStore } from '../i18n/languageStore';
import { openStore } from '../store/StoreProvider';
import { clearStoredChoices, deleteStore, setDeviceLanguage } from '../test/device';

import { SettingsScreen } from './SettingsScreen';
import { StartScreen } from './StartScreen';

const routes = { _layout: RootLayout, index: StartScreen, settings: SettingsScreen };

const testPackageOnly = releases
  .bundledReleases()
  .map(parseRelease)
  .filter((release) => release.package.id === 'test');

beforeEach(() => {
  jest.spyOn(releases, 'bundledReleases').mockReturnValue(testPackageOnly);
  clearStoredChoices();
  deleteStore();
  setDeviceLanguage('sv');
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('the reset of the development build', () => {
  it('deletes the answers and the stored choices after a confirmation, and starts the app again', async () => {
    const reload = jest.spyOn(DevSettings, 'reload').mockImplementation(() => undefined);
    languageStore.writeSecondary('ar');
    const question = testPackageOnly[0]?.questions[0];
    const option = question?.options[0];
    if (question === undefined || option === undefined) throw new Error('No question.');
    recordAnswer(
      openStore(),
      { package: 'test', questionId: question.id, answer: option.id, sessionId: 'earlier' },
      { now: Date.now() - 60_000, random: new Uint8Array(10).fill(3) },
    );
    await renderRouter(routes, { initialUrl: '/settings' });

    await fireEvent.press(screen.getByRole('button', { name: 'Nollställ appen' }));
    expect(screen.getByText('Nollställa appen?')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Avbryt' }));
    expect(reload).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByRole('button', { name: 'Nollställ appen' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Nollställ' }));

    await waitFor(() => {
      expect(reload).toHaveBeenCalledTimes(1);
    });
    expect(Storage.getItemSync('secondaryLanguage')).toBeNull();
    expect(answerEvents(openStore(), 'test')).toEqual([]);
  });
});
