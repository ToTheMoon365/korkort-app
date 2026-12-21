// The road sign library and road sign practice through the app's real layout,
// router and local store, with the release of the test package: 12 signs in
// 3 categories. The system test cases TC-APP-034 and TC-APP-035 check the
// same on a device (WP-038).
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { parseRelease } from '@kortklar/content-schema';
import { signPractice } from '@kortklar/core';
import { within } from '@testing-library/react-native';
import { fireEvent, renderRouter, screen } from 'expo-router/testing-library';

import RootLayout from '../../app/_layout';
import * as releases from '../content/releases';
import { clearStoredChoices, deleteStore, setDeviceLanguage } from '../test/device';

import { SignLibraryScreen } from './SignLibraryScreen';
import { SignPracticeScreen } from './SignPracticeScreen';
import { StartScreen } from './StartScreen';

const routes = {
  _layout: RootLayout,
  index: StartScreen,
  'signs/index': SignLibraryScreen,
  'signs/practice': SignPracticeScreen,
};

async function press(name: string | RegExp) {
  await fireEvent.press(screen.getByRole('button', { name }));
}

const [testRelease] = releases
  .bundledReleases()
  .map(parseRelease)
  .filter((release) => release.package.id === 'test');
if (testRelease === undefined) throw new Error('The development build has no test package.');
/** The signs in the order in which the store gives them: by ID. */
const signs = [...testRelease.roadSigns].sort((a, b) => (a.id < b.id ? -1 : 1));
/** The items that the screen makes while Math.random gives 0. */
const items = signPractice(signs, () => 0);

function signOf(id: string) {
  const sign = signs.find((candidate) => candidate.id === id);
  if (sign === undefined) throw new Error(`The test package has no sign ${id}.`);
  return sign;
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

describe('road sign library (SWR-APP-043)', () => {
  it('TC-APP-034 shows every sign, grouped by category, with its image, name and meaning', async () => {
    await renderRouter(routes, { initialUrl: '/' });
    await press(/^Vägmärken, /);

    for (const category of testRelease.package.roadSignCategories) {
      const group = screen.getByTestId(`category-${category.id}`);
      expect(within(group).getByRole('header', { name: category.name.sv })).toBeOnTheScreen();
      for (const sign of signs.filter((candidate) => candidate.category === category.id)) {
        const row = within(group).getByTestId(`sign-${sign.id}`);
        expect(within(row).getByRole('image', { name: sign.name.sv })).toBeOnTheScreen();
        expect(within(row).getByText(`${sign.code} ${sign.name.sv}`)).toBeOnTheScreen();
        expect(within(row).getByText(sign.meaning.sv)).toBeOnTheScreen();
      }
    }
    expect(screen.getAllByTestId(/^sign-test/)).toHaveLength(signs.length);
  });
});

describe('road sign practice (SWR-APP-044 to SWR-APP-046)', () => {
  it.each([
    ['sign to name', 'Öva: märke till namn'],
    ['name to sign', 'Öva: namn till märke'],
  ])(
    'TC-APP-035 offers four choices and shows the correct sign after a wrong choice: %s',
    async (mode, button) => {
      const [first] = items;
      if (first === undefined) throw new Error('Road sign practice has no items.');
      const sign = signOf(first.signId);
      await renderRouter(routes, { initialUrl: '/signs' });
      await press(button);

      expect(screen.getByTestId('sign-progress')).toHaveTextContent(
        `Märke 1 av ${String(signs.length)}`,
      );
      if (mode === 'sign to name') {
        expect(screen.getByRole('image', { name: 'Vägmärket' })).toBeOnTheScreen();
      } else {
        expect(screen.getByRole('header', { name: sign.name.sv })).toBeOnTheScreen();
      }
      expect(screen.getAllByRole('radio')).toHaveLength(4);

      const wrong = first.choiceIds.find((id) => id !== first.signId);
      await fireEvent.press(screen.getByTestId(`choice-${String(wrong)}`));
      await press('Svara');
      expect(screen.getByTestId('sign-result')).toHaveTextContent('Fel');
      const correct = screen.getByTestId('correct-sign');
      expect(within(correct).getByRole('image', { name: sign.name.sv })).toBeOnTheScreen();
      expect(within(correct).getByText(`${sign.code} ${sign.name.sv}`)).toBeOnTheScreen();
      expect(within(correct).getByText(sign.meaning.sv)).toBeOnTheScreen();

      await press('Nästa märke');
      expect(screen.getByTestId('sign-progress')).toHaveTextContent(
        `Märke 2 av ${String(signs.length)}`,
      );
    },
  );

  it('counts the right choices and starts a new round at the end', async () => {
    await renderRouter(routes, { initialUrl: '/signs' });
    await press('Öva: märke till namn');

    for (const item of items) {
      await fireEvent.press(screen.getByTestId(`choice-${item.signId}`));
      await press('Svara');
      expect(screen.getByTestId('sign-result')).toHaveTextContent('Rätt!');
      expect(screen.queryByTestId('correct-sign')).not.toBeOnTheScreen();
      await press('Nästa märke');
    }

    expect(screen.getByRole('header', { name: `Klart! Du hade 12 av 12 rätt.` })).toBeOnTheScreen();
    await press('Öva igen');
    expect(screen.getByTestId('sign-progress')).toHaveTextContent('Märke 1 av 12');
  });
});
