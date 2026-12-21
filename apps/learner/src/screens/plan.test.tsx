// Din plan (S32) through the app's real layout, router and local store, with
// the release of the test package: 90 questions and 9 moments in 3 test
// areas, a lesson for every moment, and an exam of 12 questions, 10 scored,
// with the pass mark 8. Today is Friday 11 December 2026.
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { parseRelease } from '@kortklar/content-schema';
import { addStudyTime, recordAnswer } from '@kortklar/local-store';
import { fireEvent, renderRouter, screen } from 'expo-router/testing-library';

import RootLayout from '../../app/_layout';
import * as releases from '../content/releases';
import { learnerAnswers } from '../newLearner/answers';
import * as planFacts from '../plan/planFacts';
import { openStore } from '../store/StoreProvider';
import { clearStoredChoices, deleteStore, setDeviceLanguage } from '../test/device';

import { LessonScreen } from './LessonScreen';
import { PlanScreen } from './PlanScreen';
import { PracticeSessionScreen } from './PracticeSessionScreen';
import { StartScreen } from './StartScreen';

const routes = {
  _layout: RootLayout,
  index: StartScreen,
  plan: PlanScreen,
  'book/lesson': LessonScreen,
  'practice/session': PracticeSessionScreen,
};

const minute = 60_000;
const day = 24 * 60 * minute;
const start = Date.UTC(2026, 11, 11, 9);

const [testRelease] = releases
  .bundledReleases()
  .map(parseRelease)
  .filter((release) => release.package.id === 'test');
if (testRelease === undefined) throw new Error('The development build has no test package.');

/** Answers the first `count` questions of the package rightly in practice, a minute apart. */
function answer(count: number) {
  testRelease?.questions.slice(0, count).forEach((question, index) => {
    const option = question.options.find((candidate) => candidate.correct);
    if (option === undefined) throw new Error(`Question ${question.id} has no correct option.`);
    recordAnswer(
      openStore(),
      { package: 'test', questionId: question.id, answer: option.id, sessionId: 'practice' },
      { now: start - 2 * day - (count - index) * minute, random: new Uint8Array(10).fill(index) },
    );
  });
}

async function openPlan() {
  await renderRouter(routes, { initialUrl: '/plan' });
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

describe('the head of Din plan (SWR-APP-194, SWR-APP-196, D-167, D-168)', () => {
  it('TC-APP-153 TC-APP-155 says that the learner has no test date, and suggests no booking before kortklar', async () => {
    await openPlan();

    expect(screen.getByTestId('part-tag')).toHaveTextContent('Din plan');
    expect(screen.getByTestId('plan-title')).toHaveTextContent('Inget provdatum än');
    expect(screen.getByTestId('plan-line')).toHaveTextContent(
      'Planen säger till när du är kortklar.',
    );
    expect(screen.queryByTestId('plan-pause')).not.toBeOnTheScreen();
    expect(screen.queryByTestId('plan-book')).not.toBeOnTheScreen();
  });

  it('TC-APP-153 gives the test date as the title, with the days to it', async () => {
    learnerAnswers.set({ test: '2027-01-17' });
    await openPlan();

    expect(screen.getByTestId('plan-title')).toHaveTextContent('Provet 17 januari');
    expect(screen.getByTestId('plan-line')).toHaveTextContent('Om 37 dagar.');
  });

  it('TC-APP-153 wishes good luck on the test day, with the warm-up and what to bring', async () => {
    learnerAnswers.set({ test: '2026-12-11' });
    answer(20);
    await openPlan();

    expect(screen.getByTestId('plan-title')).toHaveTextContent('Lycka till idag');
    expect(screen.getByTestId('plan-step-0')).toHaveTextContent(/Uppvärmning/u);
    expect(screen.getByTestId('plan-step-0')).toHaveTextContent(/10 frågor du kan/u);
    expect(screen.getByText('Ta med giltig legitimation till provet.')).toBeOnTheScreen();
    expect(screen.queryByTestId('plan-session-minutes')).not.toBeOnTheScreen();
  });

  it('TC-APP-153 shows Paus with the last day of study and the minutes of today', async () => {
    addStudyTime(openStore(), {
      package: 'test',
      activityId: 'sunday',
      activity: 'practice',
      day: '2026-12-06',
      from: start - 5 * day,
      to: start - 5 * day + 20 * minute,
    });
    await openPlan();

    expect(screen.getByTestId('plan-pause')).toHaveTextContent(/Paus/u);
    expect(screen.getByTestId('plan-pause')).toHaveTextContent(/Du pluggade senast i söndags\./u);
    expect(screen.getByTestId('plan-pause')).toHaveTextContent(/Dagens pass är 15 minuter\./u);
  });

  it('TC-APP-153 TC-APP-155 says since when the learner is kortklar, and suggests booking the test', async () => {
    // Kortklar needs 150 answered questions (SWR-APP-033), and the test
    // package has 90, so the plan of this learner is made kortklar.
    const actual = planFacts.planOfToday;
    jest.spyOn(planFacts, 'planOfToday').mockImplementation((...request) => {
      const facts = actual(...request);
      return (
        facts && { ...facts, plan: { ...facts.plan, kortklar: true }, kortklarSince: facts.today }
      );
    });
    answer(40);
    await openPlan();

    expect(screen.getByTestId('plan-title')).toHaveTextContent('Kortklar');
    expect(screen.getByTestId('plan-line')).toHaveTextContent(
      'Sedan 11 december. Inget provdatum än.',
    );
    expect(screen.getByText('Dags att boka provet?')).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('button', { name: 'Lägg in provdatum' }));
    await fireEvent.press(screen.getByTestId('calendar-2026-12-20'));
    await fireEvent.press(screen.getByTestId('plan-test-done'));

    expect(learnerAnswers.get().test).toBe('2026-12-20');
    expect(screen.getByTestId('plan-line')).toHaveTextContent(
      'Sedan 11 december. Provet om 9 dagar.',
    );
    expect(screen.queryByTestId('plan-book')).not.toBeOnTheScreen();
  });
});

describe("the phase and today's session (SWR-APP-190, SWR-APP-192)", () => {
  it("TC-APP-151 shows Noah the phase Kom igång and the plan's first moment, whose lesson Börja opens", async () => {
    await openPlan();

    expect(screen.getByTestId('plan-phase')).toHaveTextContent(/Kom igång/u);
    expect(screen.getByTestId('plan-phase')).toHaveTextContent(/Fas 1 av 5/u);
    expect(screen.getByTestId('plan-session-minutes')).toHaveTextContent('0 av 15 min');
    expect(screen.getByTestId('plan-step-0')).toHaveProp(
      'accessibilityLabel',
      'Testmoment 1 i testområde 1, Lektion, kontroll och 10 frågor, Nu, 13 min',
    );

    await fireEvent.press(screen.getByRole('button', { name: 'Börja' }));

    expect(screen.getByTestId('lesson')).toBeOnTheScreen();
  });

  it('TC-APP-151 starts a learner who has studied some with questions from every test area', async () => {
    learnerAnswers.set({ level: 'some' });
    await openPlan();

    expect(screen.getByTestId('plan-step-0')).toHaveProp(
      'accessibilityLabel',
      'Frågor från alla områden, 20 frågor, Nu, 10 min',
    );

    await fireEvent.press(screen.getByRole('button', { name: 'Börja' }));

    expect(screen.getByTestId('session-bar')).toBeOnTheScreen();
  });
});
