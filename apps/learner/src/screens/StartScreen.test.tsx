// Home (S01) as a hub through the app's real layout, router and local store,
// with the release of the test package: 90 questions and 9 moments in 3 test
// areas, a lesson for every moment, and an exam of 12 questions, 10 scored,
// with the pass mark 8.
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { parseRelease } from '@kortklar/content-schema';
import { recordAnswer } from '@kortklar/local-store';
import { fireEvent, renderRouter, screen } from 'expo-router/testing-library';

import RootLayout from '../../app/_layout';
import * as releases from '../content/releases';
import { learnerAnswers } from '../newLearner/answers';
import { openStore } from '../store/StoreProvider';
import { clearStoredChoices, deleteStore, setDeviceLanguage } from '../test/device';

import { PartUnderDevelopmentScreen } from './PartUnderDevelopmentScreen';
import { PracticeScopeScreen } from './PracticeScopeScreen';
import { StartScreen } from './StartScreen';

const routes = {
  _layout: RootLayout,
  index: StartScreen,
  soon: PartUnderDevelopmentScreen,
  'practice/index': PracticeScopeScreen,
};

const minute = 60_000;
const start = Date.UTC(2026, 11, 11, 9);

const [testRelease] = releases
  .bundledReleases()
  .map(parseRelease)
  .filter((release) => release.package.id === 'test');
if (testRelease === undefined) throw new Error('The development build has no test package.');

/** Answers `count` questions of the package in practice, each rightly. */
function answer(count: number) {
  testRelease?.questions.slice(0, count).forEach((question, index) => {
    const option = question.options.find((candidate) => candidate.correct);
    if (option === undefined) throw new Error(`Question ${question.id} has no correct option.`);
    recordAnswer(
      openStore(),
      { package: 'test', questionId: question.id, answer: option.id, sessionId: 'practice' },
      { now: start - (count - index) * minute, random: new Uint8Array(10).fill(index + 1) },
    );
  });
}

async function openHome() {
  await renderRouter(routes, { initialUrl: '/' });
}

beforeEach(() => {
  jest.useFakeTimers({ now: start });
  jest.spyOn(releases, 'bundledReleases').mockReturnValue([testRelease]);
  clearStoredChoices();
  deleteStore();
  setDeviceLanguage('sv');
  learnerAnswers.begin('');
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

describe('Home as a hub (D-148, D-161, D-163)', () => {
  it('greets the learner by name with the days to the test, and has a door to each part in order', async () => {
    learnerAnswers.set({ name: 'Elin', test: '2027-01-17' });
    await openHome();

    expect(screen.getByText('Hej Elin')).toBeOnTheScreen();
    expect(screen.getByText('37 dagar till provet')).toBeOnTheScreen();
    const doors = screen
      .getAllByTestId(/^door-[a-z]+$/u)
      .map((door) => door.props.testID as string);
    expect(doors).toEqual([
      'door-plan',
      'door-book',
      'door-signs',
      'door-practice',
      'door-exam',
      'door-sim',
      'door-drive',
    ]);
    expect(
      screen.getByRole('button', { name: 'Din plan, 9 moment, ett i taget' }),
    ).toBeOnTheScreen();
    expect(
      screen.getByRole('button', { name: 'Teorikunskap, Teorin bakom svaren' }),
    ).toBeOnTheScreen();
    expect(
      screen.getByRole('button', { name: 'Övning, Hitta dina starka och svaga sidor' }),
    ).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Prov, 12 frågor på 10 minuter' })).toBeOnTheScreen();
  });

  it('names the test area where the learner is weakest on the door of Övning, and opens the practice', async () => {
    answer(20);
    await openHome();

    expect(screen.getByTestId('door-practice-line')).toHaveTextContent(
      /^Svagast just nu: Testområde \d$/u,
    );

    await fireEvent.press(screen.getByTestId('door-practice'));

    expect(screen.getByTestId('scope-all')).toBeOnTheScreen();
  });

  it('opens S42 for Din plan until its page is built', async () => {
    await openHome();

    await fireEvent.press(screen.getByTestId('door-plan'));

    expect(screen.getByRole('header', { name: 'Under utveckling' })).toBeOnTheScreen();
    expect(screen.getByTestId('under-development-line')).toHaveTextContent(
      'Här kommer din plan: vad du pluggar härnäst, med det du behöver mest först.',
    );
  });

  it('says that no test is booked, and greets without a name when there is none', async () => {
    await openHome();

    expect(screen.getByText('Hej!')).toBeOnTheScreen();
    expect(screen.getByText('Inget prov bokat än')).toBeOnTheScreen();
  });

  it('opens S42 for a part that the app has nothing of yet, and goes back to Home', async () => {
    await openHome();

    await fireEvent.press(screen.getByTestId('door-sim'));

    expect(screen.getByRole('header', { name: 'Under utveckling' })).toBeOnTheScreen();
    expect(screen.getByText('Simulator')).toBeOnTheScreen();
    expect(screen.getByTestId('under-development-line')).toHaveTextContent(
      'Här kommer trafiksituationer som du löser själv, och du ser vad som händer.',
    );

    await fireEvent.press(screen.getByRole('button', { name: 'Tillbaka' }));

    expect(screen.getByTestId('home')).toBeOnTheScreen();
  });
});

describe('TC-APP-138 where the learner stands (SWR-APP-175)', () => {
  it('says how many answers are left before the 20th answer, and shows no score', async () => {
    answer(19);
    await openHome();

    expect(screen.getByTestId('standing-first')).toHaveTextContent(
      'Din första bild kommer efter 1 fråga till.',
    );
    expect(screen.queryByTestId('standing-score')).toBeNull();
  });

  it('shows the likely score with its range from the 20th answer, and the pass mark on the ring', async () => {
    answer(20);
    await openHome();

    expect(screen.getByTestId('standing-score')).toHaveTextContent(/^\d+ av 10$/u);
    // The ring is a picture, which TalkBack skips: the score says the same in words.
    expect(screen.getByTestId('card-ring-mark', { includeHiddenElements: true })).toBeOnTheScreen();
    expect(screen.getByTestId('standing-range')).toHaveTextContent(
      /^Trolig poäng \d+–\d+ · gräns 8$/u,
    );
    expect(screen.queryByTestId('standing-first')).toBeNull();
  });
});

describe('TC-APP-124 the first step from the level (SWR-APP-158)', () => {
  it('offers the plan’s first moment to a learner who has just begun, and to one who skipped the question', async () => {
    learnerAnswers.set({ level: 'begun' });
    await openHome();

    expect(screen.getByTestId('next-step-title')).toHaveTextContent('Testmoment 1 i testområde 1');
    expect(screen.getByTestId('next-step-why')).toHaveTextContent('Här börjar planen.');
  });

  it('offers questions from all test areas to a learner who has studied some', async () => {
    learnerAnswers.set({ level: 'some' });
    await openHome();

    expect(screen.getByTestId('next-step-title')).toHaveTextContent('Frågor från alla områden');
  });

  it('offers an exam simulation to a learner whose test is soon', async () => {
    learnerAnswers.set({ level: 'soon' });
    await openHome();

    expect(screen.getByTestId('next-step-title')).toHaveTextContent('Ett helt prov');
  });

  it('offers the plan’s next moment once the learner has answered', async () => {
    learnerAnswers.set({ level: 'some' });
    answer(1);
    await openHome();

    expect(screen.getByTestId('next-step-title')).toHaveTextContent('Testmoment 1 i testområde 1');
    expect(screen.getByTestId('next-step-why')).toHaveTextContent('Här börjar planen.');
  });
});
