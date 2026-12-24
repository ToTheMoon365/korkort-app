// The popup of an exam that the learner left (C51, D-188) through the app's
// real layout, router and local store, with the release of the test package:
// an exam of 12 questions in 10 minutes. The tests of a restart in the middle
// of an exam that the learner began in the app are in exam.test.tsx.
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { parseRelease } from '@teoriproffs/content-schema';
import { answerEvents, ongoingExam } from '@teoriproffs/local-store';
import { router, type Href } from 'expo-router';
import { act, fireEvent, renderRouter, screen, within } from 'expo-router/testing-library';
import { AppState, type AppStateStatus } from 'react-native';

import RootLayout from '../../app/_layout';
import * as releases from '../content/releases';
import { learnerAnswers } from '../newLearner/answers';
import { openStore } from '../store/StoreProvider';
import { expectAccessible } from '../test/accessibility';
import { clearStoredChoices, deleteStore, setDeviceLanguage } from '../test/device';
import { beginExam } from '../test/exams';

import { ExamResultScreen } from './ExamResultScreen';
import { ExamScreen } from './ExamScreen';
import { ExamSessionScreen } from './ExamSessionScreen';
import { PlanScreen } from './PlanScreen';
import { PracticeScreen } from './PracticeScreen';
import { PracticeSessionScreen } from './PracticeSessionScreen';
import { StartScreen } from './StartScreen';

const routes = {
  _layout: RootLayout,
  index: StartScreen,
  plan: PlanScreen,
  'exam/index': ExamScreen,
  'exam/session': ExamSessionScreen,
  'exam/result': ExamResultScreen,
  'practice/index': PracticeScreen,
  'practice/session': PracticeSessionScreen,
};

const second = 1000;
const minute = 60 * second;
const start = Date.UTC(2026, 11, 11, 9);
/** How long the popup waits for its turn, and then takes no tap. */
const moment = 500;

const testPackageOnly = releases
  .bundledReleases()
  .map(parseRelease)
  .filter((release) => release.package.id === 'test');

/** What listens to the app going to the background and back. */
let listeners: Set<(state: AppStateStatus) => void>;

beforeEach(() => {
  jest.useFakeTimers({ now: start });
  jest.spyOn(releases, 'bundledReleases').mockReturnValue(testPackageOnly);
  clearStoredChoices();
  deleteStore();
  setDeviceLanguage('sv');
  learnerAnswers.begin('');
  listeners = new Set();
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, listener) => {
    listeners.add(listener);
    return {
      remove: () => {
        listeners.delete(listener);
      },
    };
  });
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

/** Lets the given time pass on the device's clock and its timers. What changed shows at the end of it. */
async function wait(ms: number) {
  await act(async () => {
    await jest.advanceTimersByTimeAsync(ms);
  });
}

/** Lets a popup that is due come, and then take a tap. */
async function settle() {
  await wait(moment);
  await wait(moment);
}

/** Opens the app, and lets a popup come and take a tap. */
async function openApp() {
  await renderRouter(routes, { initialUrl: '/' });
  await settle();
}

async function change(state: AppStateStatus) {
  await act(() => {
    for (const listener of [...listeners]) listener(state);
  });
}

/** Leaves the app for a while, and lets a popup come and take a tap after the return. */
async function away(ms: number) {
  await change('inactive');
  await change('background');
  jest.setSystemTime(Date.now() + ms);
  await change('active');
  await settle();
}

async function go(to: Href) {
  await act(() => {
    router.push(to);
  });
}

const popup = () => screen.queryByTestId('left-exam');
const heading = () => within(screen.getByTestId('left-exam')).getByRole('header');
const text = () => screen.getByTestId('left-exam-text');
const tapMain = () => fireEvent.press(screen.getByTestId('left-exam-go'));
const tapQuiet = () => fireEvent.press(screen.getByTestId('left-exam-later'));

const goesOn = 'Provet pågår fortfarande';
const isOver = 'Tiden för provet är slut';

describe('an exam in progress when the app opens (SWR-APP-018, SWR-APP-258)', () => {
  it('TC-APP-214 asks whether to go on with it, with the answers given and the time left, and goes on with it', async () => {
    beginExam({ at: start - 3 * minute, answered: 5 });
    await openApp();

    expect(screen).toHavePathname('/');
    expect(heading()).toHaveTextContent(goesOn);
    expect(text()).toHaveTextContent(
      'Du har svarat på 5 av 12 frågor. Tiden går även om du väntar.',
    );
    expect(screen.getByRole('timer')).toHaveTextContent('6:59');
    expect(screen.getByTestId('left-exam-go')).toHaveAccessibleName('Fortsätt provet');
    expect(screen.getByTestId('left-exam-later')).toHaveAccessibleName('Senare');
    expectAccessible();

    await tapMain();
    expect(popup()).toBeNull();
    expect(screen).toHavePathname('/exam/session');
    expect(screen.getByRole('header', { name: 'Fråga 6 av 12' })).toBeOnTheScreen();
  });

  it('TC-APP-214 leaves the exam in progress after Senare, to which Home, Din plan and Prov lead back', async () => {
    beginExam({ at: start - 3 * minute, answered: 5 });
    await openApp();
    await tapQuiet();

    expect(popup()).toBeNull();
    expect(screen).toHavePathname('/');
    expect(ongoingExam(openStore())).toBeDefined();
    expect(screen.getByTestId('next-step-why')).toHaveTextContent('Provet som du har börjat på.');
    expect(screen.getByTestId('start')).toHaveAccessibleName('Fortsätt provet');

    // Din plan has the exam as its one step, which is not done yet.
    await fireEvent.press(screen.getByTestId('door-plan'));
    expect(screen.getByTestId('plan-step-0')).toHaveTextContent(/^Ett helt prov.*Nu/u);
    expect(screen.queryByTestId('plan-step-1')).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Tillbaka' }));

    await fireEvent.press(screen.getByTestId('door-exam'));
    expect(screen).toHavePathname('/exam/session');
    expect(screen.getByRole('header', { name: 'Fråga 6 av 12' })).toBeOnTheScreen();
  });

  it('TC-APP-214 asks again when the learner comes back to the app, but not over the exam', async () => {
    beginExam({ at: start - 3 * minute, answered: 5 });
    await openApp();
    await tapQuiet();

    // A look at the notifications of the phone does not leave the app.
    await change('inactive');
    await change('active');
    await wait(moment);
    expect(popup()).toBeNull();

    await away(minute);
    expect(heading()).toHaveTextContent(goesOn);
    await tapMain();
    expect(screen).toHavePathname('/exam/session');

    await away(minute);
    expect(popup()).toBeNull();
    expect(screen.getByRole('header', { name: 'Fråga 6 av 12' })).toBeOnTheScreen();
  });

  it('TC-APP-214 asks nothing without an exam in progress', async () => {
    await openApp();
    expect(popup()).toBeNull();
    await away(minute);
    expect(popup()).toBeNull();
  });
});

describe('an exam whose time runs out behind the learner (SWR-APP-017, SWR-APP-259)', () => {
  /** Opens the app with an exam that has two minutes left, and leaves it with Senare. */
  async function leaveExam() {
    beginExam({ at: start - 8 * minute, answered: 5 });
    await openApp();
    await tapQuiet();
  }

  it('TC-APP-215 submits it while the learner practises, says so without the outcome, and shows the result', async () => {
    await leaveExam();
    await go({ pathname: '/practice/session', params: { scope: 'all' } });
    const question = String(screen.getByTestId(/^question-test-q-/u).props.testID);
    await wait(2 * minute - 3 * moment);
    expect(ongoingExam(openStore())).toBeDefined();

    await wait(moment);
    expect(ongoingExam(openStore())).toBeUndefined();
    expect(popup()).toBeNull();
    await wait(moment);
    expect(answerEvents(openStore(), 'test')).toHaveLength(5);
    expect(heading()).toHaveTextContent(isOver);
    expect(text()).toHaveTextContent(
      'Provet lämnades in med dina svar. Du hann svara på 5 av 12 frågor. Resultatet finns också i Prov.',
    );
    expect(within(screen.getByTestId('left-exam')).queryByText(/godkänd/iu)).toBeNull();
    expect(within(screen.getByTestId('left-exam')).queryByRole('timer')).toBeNull();
    expect(screen.getByTestId('left-exam-later')).toHaveAccessibleName('Stäng');
    expectAccessible();

    await wait(moment);
    await fireEvent.press(screen.getByRole('button', { name: 'Visa resultatet' }));
    expect(popup()).toBeNull();
    expect(screen).toHavePathname('/exam/result');
    expect(screen.getByText('Tiden tog slut. Provet lämnades in med dina svar.')).toBeOnTheScreen();

    // Klar goes back to the question of the practice.
    await fireEvent.press(screen.getByTestId('exam-done'));
    expect(screen).toHavePathname('/practice/session');
    expect(screen.getByTestId(question)).toBeOnTheScreen();
  });

  it('TC-APP-215 leaves the result in Prov after Stäng, and shows it on Home at once', async () => {
    await leaveExam();
    expect(screen.getByTestId('door-exam')).toHaveAccessibleName(/12 frågor/u);
    await wait(2 * minute);
    await settle();
    await tapQuiet();

    expect(popup()).toBeNull();
    expect(screen).toHavePathname('/');
    expect(screen.getByTestId('door-exam')).toHaveAccessibleName('Prov, Senaste provet: underkänd');
    expect(screen.getByTestId('start')).toHaveAccessibleName('Börja');
    await wait(minute);
    expect(popup()).toBeNull();

    await fireEvent.press(screen.getByTestId('door-exam'));
    expect(screen.getAllByTestId(/^exam-row-/u)).toHaveLength(1);
  });

  it('TC-APP-215 tells it when the time ran out while the app was in the background', async () => {
    await leaveExam();
    await away(5 * minute);
    expect(heading()).toHaveTextContent(isOver);
    expect(ongoingExam(openStore())).toBeUndefined();

    // It stays through another visit to the background, until the learner has chosen.
    await away(minute);
    expect(heading()).toHaveTextContent(isOver);
  });

  it('TC-APP-215 turns the question into the message when the time runs out while it is open', async () => {
    beginExam({ at: start - 9 * minute, answered: 5 });
    await openApp();
    expect(heading()).toHaveTextContent(goesOn);

    await wait(minute - 2 * moment);
    expect(heading()).toHaveTextContent(isOver);
    // A tap that was meant for Fortsätt provet does not open the result.
    await tapMain();
    expect(screen).toHavePathname('/');
    await wait(moment);
    await tapMain();
    expect(screen).toHavePathname('/exam/result');
  });

  it('TC-APP-216 waits until the learner has closed an open sheet, and takes no tap in its first moment', async () => {
    learnerAnswers.set({ test: '2027-01-15' });
    await leaveExam();
    await go('/plan');
    await fireEvent.press(screen.getByTestId('plan-test-day'));
    await wait(2 * minute);
    await wait(moment);
    expect(ongoingExam(openStore())).toBeUndefined();
    expect(screen.getByTestId('test-day-sheet')).toBeOnTheScreen();
    expect(popup()).toBeNull();

    await fireEvent.press(screen.getByTestId('test-day-done'));
    expect(popup()).toBeNull();
    await wait(moment);
    expect(heading()).toHaveTextContent(isOver);
    await tapQuiet();
    expect(popup()).not.toBeNull();
    await wait(moment);
    await tapQuiet();
    expect(popup()).toBeNull();
  });

  it('TC-APP-215 says nothing once the learner has opened the exam or its result', async () => {
    await leaveExam();
    await fireEvent.press(screen.getByTestId('start'));
    expect(screen).toHavePathname('/exam/session');
    await wait(3 * minute);
    expect(screen).toHavePathname('/exam/result');
    expect(popup()).toBeNull();
  });
});
