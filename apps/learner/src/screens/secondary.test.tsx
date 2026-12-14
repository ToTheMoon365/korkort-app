// The secondary language and the switch on a question (D-117), through the
// app's real layout, router and local store, with the release of the test
// package, whose questions have all four languages. TC-APP-047 also runs on
// a device (WP-038).
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { parseRelease } from '@kortklar/content-schema';
import { within } from '@testing-library/react-native';
import { fireEvent, renderRouter, screen } from 'expo-router/testing-library';

import RootLayout from '../../app/_layout';
import * as releases from '../content/releases';
import { languageStore } from '../i18n/languageStore';
import { clearStoredChoices, deleteStore, setDeviceLanguage } from '../test/device';

import { PracticeScopeScreen } from './PracticeScopeScreen';
import { PracticeSessionScreen } from './PracticeSessionScreen';
import { SettingsScreen } from './SettingsScreen';
import { StartScreen } from './StartScreen';

const routes = {
  _layout: RootLayout,
  index: StartScreen,
  settings: SettingsScreen,
  'practice/index': PracticeScopeScreen,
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

function secondaryLanguages() {
  return within(screen.getByTestId('secondary-languages'));
}

function isChecked(name: string | RegExp): boolean {
  const radio = secondaryLanguages().getByRole('radio', { name });
  return (radio.props.accessibilityState as { checked?: boolean } | undefined)?.checked === true;
}

/** From the settings to the first question of test area 1. */
async function practiseFromSettings() {
  await press('Tillbaka');
  await press('Öva');
  await press('Testområde 1, 30 frågor');
}

beforeEach(() => {
  jest.spyOn(releases, 'bundledReleases').mockReturnValue([testRelease]);
  clearStoredChoices();
  deleteStore();
  setDeviceLanguage('sv');
  jest.spyOn(Math, 'random').mockReturnValue(0);
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('the secondary language (SWR-APP-145, SWR-APP-062)', () => {
  it('TC-APP-111 offers one secondary language other than the primary one, or none', async () => {
    await renderRouter(routes, { initialUrl: '/settings' });

    expect(isChecked('Inget')).toBe(true);
    expect(
      secondaryLanguages()
        .getAllByRole('radio')
        .map((radio) => String(radio.props.testID)),
    ).toEqual(['secondary-none', 'secondary-en', 'secondary-ar', 'secondary-so']);

    await practiseFromSettings();
    expect(screen.getByTestId(/^question-test-q-1-/)).toBeOnTheScreen();
    expect(screen.queryByTestId('question-language')).not.toBeOnTheScreen();

    await press('Avsluta');
    await press('Tillbaka');
    await fireEvent.press(screen.getByRole('button', { name: 'Inställningar' }));
    await fireEvent.press(secondaryLanguages().getByRole('radio', { name: /English/ }));
    expect(isChecked(/English/)).toBe(true);
    await fireEvent.press(secondaryLanguages().getByRole('radio', { name: /العربية/ }));
    expect(isChecked(/العربية/)).toBe(true);
    expect(isChecked(/English/)).toBe(false);
    expect(isChecked('Inget')).toBe(false);

    await practiseFromSettings();
    const languageSwitch = within(screen.getByTestId('question-language'));
    expect(languageSwitch.getAllByRole('radio').map((radio) => String(radio.props.testID))).toEqual(
      ['question-language-sv', 'question-language-ar'],
    );
  });

  it('TC-APP-047 switches the question and its explanation to Somali and back, keeping the answer', async () => {
    languageStore.writeSecondary('so');
    const question = testRelease.questions.find((candidate) => candidate.id === 'test-q-2-01');
    if (question === undefined) throw new Error('The test package has no question test-q-2-01.');
    const optionB = question.options.find((option) => option.id === 'b');
    const swedish = question.text.sv;
    const somali = question.text.so;
    if (optionB?.explanation?.so === undefined || somali === undefined) {
      throw new Error('test-q-2-01 needs Somali texts and an explanation of option b.');
    }

    await renderRouter(routes, { initialUrl: '/practice' });
    await press('Testområde 2, 30 frågor');
    expect(screen.getByRole('header', { name: swedish })).toBeOnTheScreen();

    await fireEvent.press(screen.getByTestId('option-b'));
    await press('Svara');
    const answered = () =>
      screen.getAllByTestId(/^option-b-(correct|incorrect)$/, { includeHiddenElements: true });
    expect(answered()).toHaveLength(1);

    await fireEvent.press(screen.getByTestId('question-language-so'));
    expect(screen.getByRole('header', { name: somali })).toBeOnTheScreen();
    expect(screen.getByText(optionB.explanation.so)).toBeOnTheScreen();
    expect(answered()).toHaveLength(1);

    await fireEvent.press(screen.getByTestId('question-language-sv'));
    expect(screen.getByRole('header', { name: swedish })).toBeOnTheScreen();
    expect(answered()).toHaveLength(1);
  });
});
