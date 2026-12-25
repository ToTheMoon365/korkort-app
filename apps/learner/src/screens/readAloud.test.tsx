// Read-aloud through the app's real layout, router and local store, with the
// release of the test package and a device with Swedish and English voices
// but no Arabic one (src/test/setup.ts). The system test case TC-APP-049
// checks the same with the voices of a real device (WP-038).
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { parseRelease } from '@teoriproffs/content-schema';
import { fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import * as Speech from 'expo-speech';

import RootLayout from '../../app/_layout';
import * as releases from '../content/releases';
import { languageStore } from '../i18n/languageStore';
import { clearStoredChoices, deleteStore, setDeviceLanguage } from '../test/device';
import { choose, rowSays } from '../test/settings';

import { PracticeScreen } from './PracticeScreen';
import { PracticeSessionScreen } from './PracticeSessionScreen';
import { SettingsScreen } from './SettingsScreen';
import { StartScreen } from './StartScreen';

const routes = {
  _layout: RootLayout,
  index: StartScreen,
  settings: SettingsScreen,
  'practice/index': PracticeScreen,
  'practice/session': PracticeSessionScreen,
};

async function press(name: string | RegExp) {
  await fireEvent.press(screen.getByRole('button', { name }));
}

const [testRelease] = releases
  .bundledReleases()
  .map(parseRelease)
  .filter((release) => release.package.id === 'test');
if (testRelease === undefined) throw new Error('The development build has no test package.');
const question = testRelease.questions.find((candidate) => candidate.id === 'test-q-2-01');
if (question === undefined) throw new Error('The test package has no question test-q-2-01.');

const speak = jest.mocked(Speech.speak);

/** What the device was asked to read, in order. */
function spoken(): string[] {
  return speak.mock.calls.map(([text]) => text);
}

async function practiseFirstQuestion() {
  await renderRouter(routes, { initialUrl: '/practice' });
  await press('Testområde 2, 30 frågor');
}

beforeEach(() => {
  jest.spyOn(releases, 'bundledReleases').mockReturnValue([testRelease]);
  clearStoredChoices();
  deleteStore();
  setDeviceLanguage('sv');
  jest.spyOn(Math, 'random').mockReturnValue(0);
  speak.mockClear();
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('read-aloud (SWR-APP-064, SWR-APP-065, SWR-APP-067)', () => {
  it('TC-APP-049 reads the question and each option with the Swedish voice, and then the explanation', async () => {
    await practiseFirstQuestion();
    await press('Läs upp');

    await waitFor(() => {
      expect(spoken()).toHaveLength(1 + question.options.length);
    });
    // The options in the order that the screen shows them (SWR-APP-298).
    const options = screen.getAllByTestId(/^option-[a-z]$/u).map((shown) => {
      const id = String(shown.props.testID).slice('option-'.length);
      const option = question.options.find((candidate) => candidate.id === id);
      return (option?.text ?? option?.image?.alt)?.sv;
    });
    expect(options).toHaveLength(question.options.length);
    expect(spoken()).toEqual([question.text.sv, ...options]);
    expect(speak.mock.calls[0]?.[1]).toMatchObject({
      voice: 'sv-se-x-voice',
      language: 'sv-SE',
      rate: 1,
    });

    speak.mockClear();
    await fireEvent.press(screen.getByTestId('option-b'));
    await press('Svara');
    await press('Läs upp');
    await waitFor(() => {
      expect(spoken().at(-1)).toBe(
        question.options.find((option) => option.id === 'b')?.explanation?.sv,
      );
    });
  });

  it('reads at the speed that the learner chose in the settings', async () => {
    await renderRouter(routes, { initialUrl: '/settings' });
    await choose('settings-speed', 'speed-1.25');
    expect(rowSays('settings-speed')).toBe('Uppläsning, Snabb fart');
    await press('Tillbaka');
    await press(/^Övning, /);
    await press('Testområde 2, 30 frågor');
    speak.mockClear();
    await press('Läs upp');

    await waitFor(() => {
      expect(speak.mock.calls[0]?.[1]).toMatchObject({ rate: 1.25 });
    });
  });

  it('TC-APP-049 tells how to add a voice instead of reading Arabic with another voice', async () => {
    languageStore.writeSecondary('ar');
    await practiseFirstQuestion();
    await fireEvent.press(screen.getByTestId('question-language-ar'));
    await press('Läs upp');

    expect(
      await screen.findByText(
        'Telefonen har ingen röst för Arabiska. Lägg till en under Text till tal i telefonens inställningar.',
      ),
    ).toBeOnTheScreen();
    expect(speak).not.toHaveBeenCalled();
  });

  it('leaves Somali to the generated audio, which comes later (SWR-APP-066)', async () => {
    languageStore.writeSecondary('so');
    await practiseFirstQuestion();
    await fireEvent.press(screen.getByTestId('question-language-so'));
    await press('Läs upp');

    expect(
      await screen.findByText('Uppläsning på somaliska kommer i en senare version av appen.'),
    ).toBeOnTheScreen();
    expect(speak).not.toHaveBeenCalled();
  });
});
