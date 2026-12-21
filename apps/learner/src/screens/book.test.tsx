// Boken, a lesson and its check through the app's real layout, router and
// local store, with the release of the test package: 3 test areas with 3
// moments each, and a lesson with a check of 3 questions for every moment.
// The system test cases TC-APP-036, TC-APP-125, TC-APP-127, TC-APP-130 and
// TC-APP-142 check the same on a device (WP-132).
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { formatSourceReference, parseRelease } from '@kortklar/content-schema';
import { answerEvents, latestChecks } from '@kortklar/local-store';
import { within } from '@testing-library/react-native';
import { fireEvent, renderRouter, screen } from 'expo-router/testing-library';

import RootLayout from '../../app/_layout';
import * as config from '../account/config';
import * as releases from '../content/releases';
import { openStore } from '../store/StoreProvider';
import { clearStoredChoices, deleteStore, setDeviceLanguage } from '../test/device';

import { BookScreen } from './BookScreen';
import { CheckScreen } from './CheckScreen';
import { LessonScreen } from './LessonScreen';
import { ProvisionScreen } from './ProvisionScreen';
import { PurchaseScreen } from './PurchaseScreen';
import { SignInScreen } from './SignInScreen';
import { StartScreen } from './StartScreen';

const routes = {
  _layout: RootLayout,
  index: StartScreen,
  'book/index': BookScreen,
  'book/lesson': LessonScreen,
  'book/check': CheckScreen,
  'book/provision': ProvisionScreen,
  'sign-in': SignInScreen,
  purchase: PurchaseScreen,
};

const [testRelease] = releases
  .bundledReleases()
  .map(parseRelease)
  .filter((release) => release.package.id === 'test');
if (testRelease === undefined) throw new Error('The development build has no test package.');

function momentOf(id: string) {
  const moment = testRelease?.moments.find((candidate) => candidate.id === id);
  if (moment === undefined) throw new Error(`The test package has no moment ${id}.`);
  return moment;
}

function lessonOf(moment: string) {
  const lesson = testRelease?.lessons.find((candidate) => candidate.moment === moment);
  if (lesson === undefined) throw new Error(`The test package has no lesson of ${moment}.`);
  return lesson;
}

/** The Swedish text of the right option, and of a wrong one, of each question of a moment's check. */
function optionsOf(moment: string) {
  return lessonOf(moment).check.map((question) => {
    const right = question.options.find((option) => option.correct);
    const wrong = question.options.find((option) => !option.correct);
    if (right === undefined || wrong === undefined) throw new Error('A question needs both.');
    return { question, right: right.text.sv, wrong: wrong.text.sv };
  });
}

const first = momentOf('test-moment-1-1');

async function press(name: string | RegExp) {
  await fireEvent.press(screen.getByRole('button', { name }));
}

/** Answers the questions of the check on the screen, right or wrong in turn, and goes on after each. */
async function answer(moment: string, rights: readonly boolean[]) {
  const options = optionsOf(moment);
  for (const [index, right] of rights.entries()) {
    const option = options[index];
    if (option === undefined) throw new Error('The check has fewer questions.');
    await fireEvent.press(screen.getByRole('radio', { name: right ? option.right : option.wrong }));
    await press('Svara');
    expect(screen.getByText(right ? 'Rätt' : 'Inte riktigt')).toBeOnTheScreen();
    expect(screen.getByText(option.question.explanation.sv)).toBeOnTheScreen();
    await press(index + 1 === options.length ? 'Se resultatet' : 'Nästa fråga');
  }
}

beforeEach(() => {
  jest.spyOn(releases, 'bundledReleases').mockReturnValue([testRelease]);
  // A build without the API opens every moment (D-116).
  jest.spyOn(config, 'apiUrl').mockReturnValue(undefined);
  clearStoredChoices();
  deleteStore();
  setDeviceLanguage('sv');
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('Boken (SWR-APP-047, SWR-APP-164, SWR-APP-184)', () => {
  it('TC-APP-036 shows the test areas as chapters in their order, each with its moments in the order of the book', async () => {
    await renderRouter(routes, { initialUrl: '/' });
    await press('Boken');

    expect(screen.getByRole('header', { name: 'Teorin bakom svaren' })).toBeOnTheScreen();
    expect(
      screen.getByText('9 moment i tre kapitel. Läs lektionen och visa sedan att du förstått.'),
    ).toBeOnTheScreen();
    const heads = screen.getAllByTestId(/^chapter-head-/);
    expect(heads.map((head) => head.props.testID as string)).toEqual(
      testRelease.package.testAreas.map((area) => `chapter-head-${area.id}`),
    );
    // Every chapter is closed when Boken opens.
    expect(screen.queryByTestId(`moment-${first.id}`)).toBeNull();

    await press('Kapitel 1, Testområde 1, 0 av 3 förstådda');
    const chapter = screen.getByTestId('chapter-area-1');
    expect(
      within(chapter)
        .getAllByTestId(/^moment-test-moment-\d-\d$/)
        .map((row) => row.props.testID as string),
    ).toEqual(['moment-test-moment-1-1', 'moment-test-moment-1-2', 'moment-test-moment-1-3']);
    // Each moment has the symbol of its state, and screen readers hear its name with the word of the state.
    expect(
      within(chapter).getByRole('button', { name: `${first.name.sv}, Inte gjort` }),
    ).toBeOnTheScreen();
    expect(
      within(chapter).getAllByTestId('state-not-done', { includeHiddenElements: true }),
    ).toHaveLength(3);
  });

  it('TC-APP-143 ends with the symbol of each state and its word, in their order', async () => {
    await renderRouter(routes, { initialUrl: '/book' });

    const end = screen.getByTestId('states-explained');
    expect(
      within(end)
        .getAllByTestId(/^state-word-/)
        .map((item) => item.props.accessibilityLabel as string),
    ).toEqual(['Förstått', 'Delvis förstått', 'Inte förstått', 'Inte gjort']);
    for (const state of ['understood', 'partly-understood', 'not-understood', 'not-done']) {
      expect(
        within(end).getByTestId(`state-${state}`, { includeHiddenElements: true }),
      ).toBeOnTheScreen();
    }
  });

  it.each<[string, 'ltr' | 'rtl', string[]]>([
    ['en', 'ltr', ['Understood', 'Partly understood', 'Not understood', 'Not done']],
    ['ar', 'rtl', ['مفهوم', 'مفهوم جزئيًا', 'غير مفهوم', 'لم يُنجز']],
  ])(
    'TC-APP-143 writes the words of the states in the language %s',
    async (language, direction, words) => {
      setDeviceLanguage(language, direction);
      await renderRouter(routes, { initialUrl: '/book' });
      expect(
        within(screen.getByTestId('states-explained'))
          .getAllByTestId(/^state-word-/)
          .map((item) => item.props.accessibilityLabel as string),
      ).toEqual(words);
    },
  );

  it('puts the lesson to read next on top, which starts with the first moment of the plan', async () => {
    await renderRouter(routes, { initialUrl: '/book' });

    const next = screen.getByTestId('book-next');
    expect(within(next).getByText('Börja här')).toBeOnTheScreen();
    expect(within(next).getByText(first.name.sv)).toBeOnTheScreen();
    await press('Börja läsa');
    expect(screen.getByRole('header', { name: lessonOf(first.id).title.sv })).toBeOnTheScreen();
  });

  it('puts the lesson opened last on top, until its moment is understood', async () => {
    const opened = momentOf('test-moment-2-3');
    await renderRouter(routes, { initialUrl: '/book' });
    await press('Kapitel 2, Testområde 2, 0 av 3 förstådda');
    await press(`${opened.name.sv}, Inte gjort`);
    await press('Tillbaka');

    const next = screen.getByTestId('book-next');
    expect(within(next).getByText('Läs härnäst')).toBeOnTheScreen();
    expect(within(next).getByText(opened.name.sv)).toBeOnTheScreen();

    await press('Läs lektionen');
    await press('Gör kontrollen');
    await answer(opened.id, [true, true, true]);
    await press('Klar');
    expect(within(screen.getByTestId('book-next')).getByText(first.name.sv)).toBeOnTheScreen();
  });
});

describe('a lesson (SWR-APP-159)', () => {
  it('TC-APP-125 shows the chapter, the title, the paragraphs with their sources, the pictures and the scenes', async () => {
    await renderRouter(routes, { initialUrl: '/book' });
    await press('Kapitel 1, Testområde 1, 0 av 3 förstådda');
    await press(`${first.name.sv}, Inte gjort`);

    const lesson = lessonOf(first.id);
    expect(screen.getByText('Kapitel 1 · Testområde 1')).toBeOnTheScreen();
    expect(screen.getByRole('header', { name: lesson.title.sv })).toBeOnTheScreen();
    for (const block of lesson.blocks) {
      if (block.type === 'paragraph') expect(screen.getByText(block.text.sv)).toBeOnTheScreen();
      if (block.type === 'picture')
        expect(screen.getByRole('image', { name: block.alt.sv })).toBeOnTheScreen();
      if (block.type === 'scene') expect(screen.getByText(block.alt.sv)).toBeOnTheScreen();
    }
    expect(screen.getByText('3 frågor · ca 2 min')).toBeOnTheScreen();

    // A source opens the wording of its provision.
    const [source] = lesson.blocks.flatMap((block) =>
      block.type === 'paragraph' ? block.sources : [],
    );
    if (source === undefined) throw new Error('The lesson cites no source.');
    const [link] = screen.getAllByRole('link', { name: formatSourceReference(source) });
    if (link === undefined) throw new Error('The source does not open.');
    await fireEvent.press(link);
    expect(screen.getByRole('header', { name: formatSourceReference(source) })).toBeOnTheScreen();
  });
});

describe('the check of a moment (SWR-APP-161, SWR-APP-163, SWR-APP-177, SWR-APP-178)', () => {
  it('TC-APP-127 shows the feedback after each answer, and at the end the new state with the ways on', async () => {
    await renderRouter(routes, { initialUrl: '/book' });
    await press('Börja läsa');
    await press('Gör kontrollen');

    expect(screen.getByText('Fråga 1 av 3')).toBeOnTheScreen();
    await answer(first.id, [true, false, true]);

    // Two of three right: partly understood, with what was missed and the ways on.
    expect(screen.getByRole('header', { name: 'Delvis förstått' })).toBeOnTheScreen();
    expect(
      screen.getByText(
        `2 av 3 rätt i ${first.name.sv}. Läs om det du missade, och gör sedan om kontrollen.`,
      ),
    ).toBeOnTheScreen();
    const [, missed] = optionsOf(first.id);
    if (missed === undefined) throw new Error('The check has fewer questions.');
    expect(
      within(screen.getByTestId('check-missed')).getByText(missed.question.text.sv),
    ).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Läs igen' })).toBeOnTheScreen();

    // The answers are check answers, apart from the answer events of the questions (SWR-APP-179).
    expect(latestChecks(openStore(), 'test').get(first.id)).toHaveLength(3);
    expect(answerEvents(openStore(), 'test')).toEqual([]);

    await press(/^Gör om kontrollen/);
    expect(screen.getByText('Fråga 1 av 3')).toBeOnTheScreen();
    await answer(first.id, [true, true, true]);
    expect(screen.getByRole('header', { name: 'Förstått' })).toBeOnTheScreen();
    expect(screen.getByText(`Alla 3 rätt i ${first.name.sv}.`)).toBeOnTheScreen();

    // Back in Boken, the moment is understood.
    await press('Klar');
    await press('Kapitel 1, Testområde 1, 1 av 3 förstådda');
    expect(screen.getByRole('button', { name: `${first.name.sv}, Förstått` })).toBeOnTheScreen();
    expect(within(screen.getByTestId('book-next')).getByText('Läs härnäst')).toBeOnTheScreen();
  });

  it('TC-APP-130 starts the check from the row without the lesson, and reads the lesson after a gap', async () => {
    await renderRouter(routes, { initialUrl: '/book' });
    await press('Kapitel 1, Testområde 1, 0 av 3 förstådda');
    await press(`Gör kontrollen om ${first.name.sv}`);

    expect(screen.getByText('Fråga 1 av 3')).toBeOnTheScreen();
    await answer(first.id, [false, false, true]);
    expect(screen.getByRole('header', { name: 'Inte förstått' })).toBeOnTheScreen();

    await press('Läs igen');
    expect(screen.getByRole('header', { name: lessonOf(first.id).title.sv })).toBeOnTheScreen();
  });

  it('leaves a check that the learner closes without a state', async () => {
    await renderRouter(routes, { initialUrl: '/book' });
    await press('Kapitel 1, Testområde 1, 0 av 3 förstådda');
    await press(`Gör kontrollen om ${first.name.sv}`);
    await answer(first.id, [true]);
    await press('Stäng kontrollen');

    expect(screen.getByRole('button', { name: `${first.name.sv}, Inte gjort` })).toBeOnTheScreen();
  });
});

describe('the free moments (SWR-APP-183)', () => {
  beforeEach(() => {
    jest.spyOn(config, 'apiUrl').mockReturnValue('https://api.kortklar.test');
    globalThis.fetch = jest.fn(() => Promise.reject(new TypeError('Network request failed')));
  });

  it('TC-APP-142 opens the first three moments of the plan without an account, and locks the others to the sign-in', async () => {
    await renderRouter(routes, { initialUrl: '/book' });

    expect(screen.getByText('Logga in för alla 9 moment')).toBeOnTheScreen();
    expect(screen.getByText('Tre moment är fria att prova')).toBeOnTheScreen();
    for (const area of testRelease.package.testAreas) {
      await press(new RegExp(`^Kapitel \\d, ${area.name.sv},`));
    }
    const free = testRelease.moments.filter((moment) => moment.plan <= 3);
    const locked = testRelease.moments.filter((moment) => moment.plan > 3);
    for (const moment of free) {
      expect(
        screen.getByRole('button', { name: `${moment.name.sv}, Inte gjort` }),
      ).toBeOnTheScreen();
    }
    for (const moment of locked) {
      expect(
        screen.getByRole('button', {
          name: `${moment.name.sv}. Låst, logga in för att låsa upp.`,
        }),
      ).toBeOnTheScreen();
    }
    expect(screen.getAllByTestId('moment-lock', { includeHiddenElements: true })).toHaveLength(
      locked.length,
    );

    const [fourth] = locked;
    if (fourth === undefined) throw new Error('The test package has no locked moment.');
    await press(`${fourth.name.sv}. Låst, logga in för att låsa upp.`);
    expect(screen.getByLabelText('E-postadress')).toBeOnTheScreen();
  });
});
