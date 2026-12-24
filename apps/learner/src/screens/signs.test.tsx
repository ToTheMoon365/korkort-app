// Vägmärken through the app's real routes, layout and local store, with the
// release of the test package: 12 signs in 3 groups of 6, 4 and 2. The system
// test cases TC-APP-034 and TC-APP-035 check the same on a device (WP-038).
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { parseRelease } from '@teoriproffs/content-schema';
import type { SignDirection } from '@teoriproffs/core';
import { recordSignAnswer, signAnswers } from '@teoriproffs/local-store';
import { within } from '@testing-library/react-native';
import { fireEvent, renderRouter, screen } from 'expo-router/testing-library';

import * as releases from '../content/releases';
import { openStore } from '../store/StoreProvider';
import { clearStoredChoices, deleteStore, setDeviceLanguage } from '../test/device';

const appDirectory = './app';

const [testRelease] = releases
  .bundledReleases()
  .map(parseRelease)
  .filter((release) => release.package.id === 'test');
if (testRelease === undefined) throw new Error('The development build has no test package.');
const { roadSignCategories: categories } = testRelease.package;
const signs = testRelease.roadSigns;

function signOf(id: string) {
  const sign = signs.find((candidate) => candidate.id === id);
  if (sign === undefined) throw new Error(`The test package has no sign ${id}.`);
  return sign;
}
const signsOf = (category: string) => signs.filter((sign) => sign.category === category);

async function press(name: string | RegExp) {
  await fireEvent.press(screen.getByRole('button', { name }));
}
/** The test IDs of the elements, in the order of the page. */
const idsOf = (elements: readonly { props: Record<string, unknown> }[]) =>
  elements.map(({ props }) => String(props.testID));
async function tap(testID: string) {
  await fireEvent.press(screen.getByTestId(testID));
}

let made = 0;
/** Stores an answer about a sign from an earlier round, right or as another sign. */
function answered(signId: string, direction: SignDirection, chosenId = signId) {
  made += 1;
  recordSignAnswer(
    openStore(),
    { package: 'test', signId, direction, chosenId, roundId: `before-${String(made)}` },
    {
      now: Date.now() - 60 * 60_000 + made,
      random: new Uint8Array(10).fill(made),
    },
  );
}
function known(...ids: readonly string[]) {
  for (const id of ids) {
    answered(id, 'sign-to-name');
    answered(id, 'name-to-sign');
  }
}

/** The sign that the round asks about now. */
function asked(): string {
  const node = screen.getByTestId(/^round-test-sign-/);
  return String(node.props.testID).slice('round-'.length);
}
const options = () =>
  screen.getAllByRole('radio').map((option) => String(option.props.testID).slice('option-'.length));
/** Answers the sign that the round asks about, right or wrong, and goes on when `goOn` is set. */
async function answer(right: boolean, goOn = true): Promise<{ id: string; chosen: string }> {
  const id = asked();
  const chosen = right ? id : options().find((option) => option !== id);
  if (chosen === undefined) throw new Error('The question has no other choice.');
  await tap(`option-${chosen}`);
  await press('Svara');
  if (goOn) await tap('next');
  return { id, chosen };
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

describe('the page of the road signs (S18)', () => {
  const card = () => within(screen.getByTestId('signs-card'));
  const nextSigns = () =>
    screen
      .getAllByTestId(/^signs-next-test-sign-/, { includeHiddenElements: true })
      .map((picture) => String(picture.props.testID).slice('signs-next-'.length));

  it('TC-APP-232 shows the groups, the signs that come next and how many the learner knows', async () => {
    await renderRouter(appDirectory, { initialUrl: '/' });
    await press('Vägmärken, Alla skyltar och vad de betyder');

    expect(screen).toHavePathname('/signs');
    expect(screen.getByRole('header', { name: 'Vad skylten säger' })).toBeOnTheScreen();
    expect(screen.getByText('Börja här')).toBeOnTheScreen();
    expect(card().getByText('0 av 12')).toBeOnTheScreen();
    // The card's own words say what comes next, so a screen reader skips the pictures.
    expect(nextSigns()).toEqual(['01', '02', '03', '04', '05'].map((id) => `test-sign-${id}`));
    expect(
      screen.getByTestId('signs-next-more', { includeHiddenElements: true }),
    ).toHaveTextContent('+5');
    expect(idsOf(screen.getAllByRole('button', { name: /^Testkategori/ }))).toEqual(
      categories.map(({ id }) => `sign-group-${id}`),
    );
    expect(screen.queryByTestId('signs-unlock')).toBeNull();

    // One sign known, one on the way, and one to practise again, which comes first.
    known('test-sign-01');
    answered('test-sign-02', 'sign-to-name');
    answered('test-sign-08', 'sign-to-name', 'test-sign-09');
    await tap('sign-group-sign-category-2');
    await tap('back-button');

    expect(screen.getByText('Att öva igen')).toBeOnTheScreen();
    expect(card().getByText('1 skylt')).toBeOnTheScreen();
    expect(card().getByText('1 av 12')).toBeOnTheScreen();
    expect(nextSigns()[0]).toBe('test-sign-08');
    expect(screen.getByRole('button', { name: 'Testkategori 1, du kan 1 av 6' })).toBeOnTheScreen();
  });

  it('TC-APP-232 says when the learner knows every sign, and still practises', async () => {
    known(...signs.map(({ id }) => id));
    await renderRouter(appDirectory, { initialUrl: '/signs' });

    expect(screen.getByText('Du kan alla skyltar')).toBeOnTheScreen();
    expect(card().getByText('12 av 12')).toBeOnTheScreen();
    await press('Öva skyltar');
    expect(screen.getByTestId('round-progress')).toHaveTextContent('1 av 10');
  });
});

describe('the search of the road signs', () => {
  it('TC-APP-233 finds a sign by its name, its code and its meaning, and opens it', async () => {
    known('test-sign-07');
    await renderRouter(appDirectory, { initialUrl: '/signs' });
    await press('Sök skylt');

    expect(screen).toHavePathname('/signs/search');
    const field = screen.getByTestId('signs-search-field');
    expect(screen.getByTestId('signs-search-count')).toHaveTextContent(/^Sök på ett namn/);

    // Z1 is the beginning of four codes, and of no other name.
    await fireEvent.changeText(field, 'z1');
    expect(screen.getByTestId('signs-search-count')).toHaveTextContent('4 skyltar');
    expect(
      screen.getAllByTestId(/^signs-hit-/).map((hit) => String(hit.props.accessibilityLabel)),
    ).toEqual([
      'Testmärke Z1, Z1 · Testkategori 1, Ny',
      'Testmärke Z10, Z10 · Testkategori 2, Ny',
      'Testmärke Z11, Z11 · Testkategori 3, Ny',
      'Testmärke Z12, Z12 · Testkategori 3, Ny',
    ]);
    await fireEvent.changeText(field, 'testregel 9.7');
    expect(screen.getByTestId('signs-search-count')).toHaveTextContent('1 skylt');
    await press('Testmärke Z7, Z7 · Testkategori 2, Kan');
    expect(screen.getByRole('header', { name: 'Testmärke Z7' })).toBeOnTheScreen();
    await press('Klar');

    await tap('signs-search-field-clear');
    expect(screen.queryAllByTestId(/^signs-hit-/)).toHaveLength(0);
    await fireEvent.changeText(field, 'enhörning');
    expect(screen.getByTestId('signs-search-count')).toHaveTextContent(
      'Ingen skylt matchar ”enhörning”.',
    );
  });
});

describe('the page of a group (S46) and the sheet of a sign (S47)', () => {
  it('TC-APP-034 shows every sign, grouped by category, with its image, name and meaning', async () => {
    await renderRouter(appDirectory, { initialUrl: '/signs' });
    for (const category of categories) {
      await tap(`sign-group-${category.id}`);
      expect(screen.getByRole('header', { name: category.name.sv })).toBeOnTheScreen();
      const inGroup = signsOf(category.id);
      expect(screen.getAllByTestId(/^sign-test-sign-\d+$/)).toHaveLength(inGroup.length);

      // The sheet goes through the whole group with Nästa, and closes with Klar.
      await tap(`sign-${String(inGroup[0]?.id)}`);
      for (const [index, sign] of inGroup.entries()) {
        const page = within(screen.getByTestId(`sign-page-${sign.id}`));
        expect(page.getByRole('header', { name: sign.name.sv })).toBeOnTheScreen();
        // The name says what the picture is, so a screen reader skips the picture.
        expect(
          page.getByTestId(`sign-page-${sign.id}-picture`, { includeHiddenElements: true }),
        ).toBeOnTheScreen();
        expect(page.getByText(sign.code)).toBeOnTheScreen();
        expect(page.getByText(sign.meaning.sv)).toBeOnTheScreen();
        await press(index + 1 < inGroup.length ? 'Nästa' : 'Klar');
      }
      expect(screen.queryByTestId('sign-sheet')).toBeNull();
      await tap('back-button');
    }
  });

  it('TC-APP-234 counts the signs of a group in each state, on its card and on their pictures', async () => {
    known('test-sign-07', 'test-sign-08');
    answered('test-sign-09', 'sign-to-name');
    answered('test-sign-10', 'sign-to-name', 'test-sign-07');
    await renderRouter(appDirectory, { initialUrl: '/signs/group?id=sign-category-2' });

    expect(
      within(screen.getByTestId('sign-group-card')).getByText('2 av 4 skyltar'),
    ).toBeOnTheScreen();
    expect(screen.getByTestId('sign-tally')).toHaveTextContent('2 kan1 på väg1 öva igen0 nya');
    for (const [id, state] of [
      ['07', 'Kan'],
      ['09', 'På väg'],
      ['10', 'Öva igen'],
    ] as const) {
      expect(screen.getByTestId(`sign-test-sign-${id}`)).toHaveAccessibleName(
        `Testmärke Z${String(Number(id))}, ${state}`,
      );
    }

    await press(/^Läs lektionen, /);
    expect(screen).toHavePathname('/book/lesson');
  });

  it('TC-APP-234 opens a sign beside one that it is easily taken for, and the law', async () => {
    // The learner took Z9 for Z7, which comes before the sign that looks like it.
    answered('test-sign-07', 'sign-to-name', 'test-sign-09');
    await renderRouter(appDirectory, { initialUrl: '/signs/group?id=sign-category-2' });
    await tap('sign-test-sign-07');

    expect(screen.getByTestId('sign-page-test-sign-07-state')).toHaveTextContent('Öva igen');
    const alike = within(screen.getByTestId('sign-look-alikes'));
    expect(idsOf(alike.getAllByTestId(/^sign-look-alike-/))).toEqual([
      'sign-look-alike-test-sign-09',
      'sign-look-alike-test-sign-11',
    ]);

    await tap('sign-look-alike-test-sign-09');
    expect(screen.getByRole('header', { name: 'Lätt att blanda ihop' })).toBeOnTheScreen();
    for (const id of ['test-sign-07', 'test-sign-09']) {
      const side = within(screen.getByTestId(`sign-pair-${id}`));
      expect(side.getByText(signOf(id).name.sv)).toBeOnTheScreen();
      expect(side.getByText(signOf(id).meaning.sv)).toBeOnTheScreen();
    }
    await press('Klar');
    expect(screen.getByRole('header', { name: 'Testmärke Z7' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Föregående' })).toBeDisabled();
  });
});

describe('a round of road signs (S19)', () => {
  it.each<[string, SignDirection]>([
    ['a picture with four names', 'sign-to-name'],
    ['a name with four pictures', 'name-to-sign'],
  ])(
    'TC-APP-035 offers four choices and shows the correct sign after a wrong choice: %s',
    async (_, direction) => {
      if (direction === 'name-to-sign') {
        for (const { id } of signs) answered(id, 'sign-to-name');
      }
      await renderRouter(appDirectory, { initialUrl: '/signs' });
      await press('Öva skyltar');

      expect(screen.getByTestId('round-progress')).toHaveTextContent('1 av 10');
      expect(options()).toHaveLength(4);
      const sign = signOf(asked());
      if (direction === 'sign-to-name') {
        expect(screen.getByRole('image', { name: 'Skylten' })).toBeOnTheScreen();
        expect(screen.queryByText(sign.code)).toBeNull();
      } else {
        expect(screen.getByText('Vilken skylt är det?')).toBeOnTheScreen();
        expect(screen.getByRole('header', { name: sign.name.sv })).toBeOnTheScreen();
        expect(screen.getAllByRole('radio')[0]).toHaveAccessibleName(/^Skylt \d$/);
      }
      expect(screen.getByRole('button', { name: 'Svara' })).toBeDisabled();

      const { id, chosen } = await answer(false, false);
      const feedback = within(screen.getByTestId('round-feedback'));
      expect(feedback.getByText('Inte riktigt')).toBeOnTheScreen();
      for (const [side, label] of [
        [chosen, 'Du valde'],
        [id, 'Rätt svar'],
      ] as const) {
        const half = within(screen.getByTestId(`round-pair-${side}`));
        expect(half.getByText(label)).toBeOnTheScreen();
        expect(half.getByText(signOf(side).name.sv)).toBeOnTheScreen();
        expect(half.getByText(signOf(side).meaning.sv)).toBeOnTheScreen();
      }
      expect(signAnswers(openStore(), 'test').at(-1)).toMatchObject({
        signId: id,
        direction,
        chosenId: chosen,
      });

      await press('Nästa skylt');
      expect(screen.getByTestId('round-progress')).toHaveTextContent('2 av 10');
      await answer(true, false);
      expect(screen.queryByText('Inte riktigt')).toBeNull();
      expect(within(screen.getByTestId('round-feedback')).getByText('Rätt')).toBeOnTheScreen();
    },
  );

  it('TC-APP-235 brings a missed sign back until it is right, and ends with the signs and their states', async () => {
    await renderRouter(appDirectory, { initialUrl: '/signs' });
    await press('Öva skyltar');
    const { id: missed } = await answer(false);
    const seen = [missed];
    while (screen.queryByTestId('round-end') === null) {
      if (asked() === missed) {
        expect(screen.getByTestId('round-progress')).toHaveTextContent('4 av 10 · en gång till');
      }
      const { id } = await answer(true);
      seen.push(id);
    }

    // After three others, and then the rest: ten signs in eleven questions.
    expect(seen).toHaveLength(11);
    expect(seen.indexOf(missed, 1)).toBe(4);
    const end = within(screen.getByTestId('round-end'));
    expect(end.getByRole('header', { name: 'Omgången är klar' })).toBeOnTheScreen();
    expect(end.getByTestId('round-end-sub')).toHaveTextContent('10 skyltar på 1 minut.');
    expect(end.getByText('9 av 10 rätt')).toBeOnTheScreen();
    expect(end.getByText('0 av 12')).toBeOnTheScreen();
    expect(end.getByTestId('round-end-tally')).toHaveTextContent('1 öva igen9 på väg');
    const tiles = end.getAllByTestId(/^round-end-sign-/);
    expect(tiles).toHaveLength(10);
    expect(tiles[0]).toHaveAccessibleName(`${signOf(missed).name.sv}, Öva igen`);

    // A sign of the round opens in its sheet, over the signs of the round.
    await tap(`round-end-sign-${missed}`);
    expect(screen.getByRole('header', { name: signOf(missed).name.sv })).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId('sign-sheet-scrim', { includeHiddenElements: true }));

    // The next round begins with the missed sign, and Klar goes back to the page.
    await press('Öva 10 till');
    expect(screen.getByTestId('round-progress')).toHaveTextContent('1 av 10');
    await tap('close-button');
    expect(screen).toHavePathname('/signs');
    expect(screen.getByText('Att öva igen')).toBeOnTheScreen();
  });

  it('TC-APP-235 asks about the signs of a group, and shows the end when the learner closes the round', async () => {
    await renderRouter(appDirectory, { initialUrl: '/signs/group?id=sign-category-2' });
    await press('Öva testkategori 2');
    expect(screen.getByTestId('round-title')).toHaveTextContent('Testkategori 2');
    expect(screen.getByTestId('round-progress')).toHaveTextContent('1 av 4');

    // Without an answer, the round closes at once.
    await tap('close-button');
    expect(screen).toHavePathname('/signs/group');

    await press('Öva testkategori 2');
    const { id } = await answer(true);
    await tap('close-button');
    expect(screen.getByTestId('round-end-sub')).toHaveTextContent('1 skylt på 1 minut.');
    expect(idsOf(screen.getAllByTestId(/^round-end-sign-/))).toEqual([`round-end-sign-${id}`]);
    // The group has no other signs than those of the round.
    expect(screen.getByRole('button', { name: 'Öva igen' })).toBeOnTheScreen();
    await press('Klar');
    expect(screen).toHavePathname('/signs/group');
    expect(
      within(screen.getByTestId('sign-group-card')).getByText('0 av 4 skyltar'),
    ).toBeOnTheScreen();
    expect(screen.getByTestId(`sign-${id}`)).toHaveAccessibleName(`${signOf(id).name.sv}, På väg`);
  });
});

describe('the road signs on Home and after a check', () => {
  it('TC-APP-236 says on Home how many signs the learner knows and has to practise again', async () => {
    await renderRouter(appDirectory, { initialUrl: '/' });
    answered('test-sign-01', 'sign-to-name');
    await tap('door-signs');
    await tap('back-button');
    expect(screen.getByRole('button', { name: 'Vägmärken, 1 på väg' })).toBeOnTheScreen();

    known('test-sign-02', 'test-sign-03');
    await tap('door-signs');
    await tap('back-button');
    expect(
      screen.getByRole('button', { name: 'Vägmärken, Du kan 2 av 12 skyltar' }),
    ).toBeOnTheScreen();

    answered('test-sign-04', 'sign-to-name', 'test-sign-05');
    await tap('door-signs');
    await tap('back-button');
    expect(
      screen.getByRole('button', { name: 'Vägmärken, 2 av 12, 1 att öva igen' }),
    ).toBeOnTheScreen();
  });

  it('TC-APP-236 goes on from the check of a moment about signs to a round of its signs', async () => {
    await renderRouter(appDirectory, { initialUrl: '/book/check?moment=test-moment-1-2' });
    const lesson = testRelease.lessons.find(({ moment }) => moment === 'test-moment-1-2');
    for (const { options: choices } of lesson?.check ?? []) {
      const right = choices.find(({ correct }) => correct);
      await tap(`check-option-${String(right?.id)}`);
      await press('Svara');
      await press(/^(Nästa fråga|Se resultatet)$/);
    }

    expect(screen.getByRole('button', { name: 'Klar' })).toBeOnTheScreen();
    await press('Öva skyltarna');
    expect(screen).toHavePathname('/signs/practice');
    expect(screen.getByTestId('round-title')).toHaveTextContent('Testkategori 2');
    expect(screen.getByTestId('round-progress')).toHaveTextContent('1 av 4');
    await answer(true);
    await tap('close-button');
    await press('Klar');
    expect(screen).toHavePathname('/book');
  });
});
