// Saved questions through the app's real layout, router and local store, with
// the release of the test package (SWR-APP-006, SWR-APP-007). The system test
// case TC-APP-005 checks the same on a device (WP-038).
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { parseRelease } from '@teoriproffs/content-schema';
import { fireEvent, renderRouter, screen } from 'expo-router/testing-library';

import RootLayout from '../../app/_layout';
import * as releases from '../content/releases';
import { clearStoredChoices, deleteStore, setDeviceLanguage } from '../test/device';

import { PracticeScreen } from './PracticeScreen';
import { PracticeSessionScreen } from './PracticeSessionScreen';
import { StartScreen } from './StartScreen';

const routes = {
  _layout: RootLayout,
  index: StartScreen,
  'practice/index': PracticeScreen,
  'practice/session': PracticeSessionScreen,
};

async function press(name: string | RegExp) {
  await fireEvent.press(screen.getByRole('button', { name }));
}

/** The ID of the question on the screen. */
function shownQuestion(): string {
  const card = screen.getByTestId(/^question-test-q-/);
  return String(card.props.testID).replace(/^question-/, '');
}

async function answerShownQuestion() {
  await fireEvent.press(screen.getByTestId('option-b'));
  await press('Svara');
}

/** Whether the toggle says that the question on the screen is saved. */
function isSavedOnScreen(): boolean {
  const toggle = screen.getByRole('togglebutton', { name: 'Spara frågan' });
  return (toggle.props.accessibilityState as { checked?: boolean } | undefined)?.checked === true;
}

async function toggleSave() {
  await fireEvent.press(screen.getByRole('togglebutton', { name: 'Spara frågan' }));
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
  jest.spyOn(Math, 'random').mockReturnValue(0);
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('saved questions (SWR-APP-006, SWR-APP-007)', () => {
  it('TC-APP-005 saves from the question and the explanation, removes one, and practises the rest', async () => {
    await renderRouter(routes, { initialUrl: '/practice' });
    expect(
      screen.getByRole('button', { name: 'Sparade frågor, Inga sparade frågor än' }),
    ).toBeDisabled();
    await press('Testområde 1, 30 frågor');

    // Two questions saved on the question screen, before the answer.
    const first = shownQuestion();
    await toggleSave();
    expect(isSavedOnScreen()).toBe(true);
    // A note under the bar says it for a moment, and the round fills in Övning's ink.
    expect(screen.getByTestId('saved-note', { includeHiddenElements: true })).toHaveTextContent(
      'Sparad i Sparade frågor',
    );
    await answerShownQuestion();
    await press('Nästa fråga');
    const second = shownQuestion();
    await toggleSave();
    await answerShownQuestion();
    await press('Nästa fråga');

    // One saved with its explanation, and then taken off the list again.
    const third = shownQuestion();
    expect(new Set([first, second, third]).size).toBe(3);
    await answerShownQuestion();
    expect(isSavedOnScreen()).toBe(false);
    await toggleSave();
    expect(isSavedOnScreen()).toBe(true);
    await toggleSave();
    expect(isSavedOnScreen()).toBe(false);
    expect(screen.getByTestId('saved-note', { includeHiddenElements: true })).toHaveTextContent(
      'Borttagen från Sparade frågor',
    );

    await press('Avsluta');
    await press('Klar');
    await press('Sparade frågor, 2 frågor');

    const shown = new Set<string>();
    for (let step = 0; step < 4; step += 1) {
      shown.add(shownQuestion());
      await answerShownQuestion();
      await press('Nästa fråga');
    }
    expect([...shown].sort()).toEqual([first, second].sort());
  });
});
