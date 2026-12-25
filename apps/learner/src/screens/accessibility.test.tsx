// The automated accessibility checks of TC-APP-053 and TC-APP-055 over every
// screen of the app, through its real layout, router and local store with the
// release of the test package. Each route is checked as it first opens, and
// the main flows are checked in each of their states. The checks are in
// src/test/accessibility.ts, and src/test/press.ts adds the shape of a press.
// The system test cases with TalkBack and a text size of 200 % run on the
// emulator (WP-038).
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { parseRelease } from '@teoriproffs/content-schema';
import { fetch as streamingFetch } from 'expo/fetch';
import {
  act,
  fireEvent,
  getMockContext,
  renderRouter,
  screen,
  waitFor,
  within,
} from 'expo-router/testing-library';

import * as config from '../account/config';
import * as releases from '../content/releases';
import { dateOf } from '../dates';
import { learnerAnswers } from '../newLearner/answers';
import { expectAccessible } from '../test/accessibility';
import { eventLines, streamedResponse } from '../test/coach';
import { readLessonToEnd } from '../test/lesson';
import {
  clearStoredChoices,
  deleteStore,
  grantAccess,
  lockAsTheApp,
  secureItems,
  setDeviceLanguage,
} from '../test/device';
import { expectRoundPresses } from '../test/press';

jest.mock('expo/fetch', () => ({ fetch: jest.fn() }));

/** The app's folder of routes. Jest runs in the app's folder. */
const appDirectory = './app';

const testPackageOnly = releases
  .bundledReleases()
  .map(parseRelease)
  .filter((release) => release.package.id === 'test');
const [testRelease] = testPackageOnly;
if (testRelease === undefined) throw new Error('The development build has no test package.');

/**
 * The URL of each route, from its file, so that a new screen is checked too:
 * `practice/index.tsx` is `/practice`. A route that needs parameters opens
 * with its message for missing ones.
 */
const routes = getMockContext(appDirectory)
  .keys()
  .filter((file) => !file.includes('_layout'))
  .map((file) => file.replace(/^\.\//, '').replace(/\.tsx$/, ''))
  .map((file) => '/' + file.replace(/(^|\/)index$/, ''));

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

/** Checks the screen that is shown: its accessibility, and that no press on it turns square (PressGround). */
async function checkShown() {
  expectAccessible();
  await expectRoundPresses();
}

async function press(name: string | RegExp, role: 'button' | 'radio' | 'link' = 'button') {
  await fireEvent.press(screen.getByRole(role, { name }));
}

/** Lets the given time pass in short steps, because React runs its effects only when an act() ends. */
async function wait(ms: number) {
  for (let left = ms; left > 0; left -= 100) {
    await act(async () => {
      await jest.advanceTimersByTimeAsync(Math.min(100, left));
    });
  }
}

/** The correct and a wrong option of the question on the screen. */
function optionsOfShown(): { right: string; wrong: string } {
  const card = screen.getByTestId(/^question-test-q-/);
  const id = String(card.props.testID).replace(/^question-/, '');
  const options = testRelease?.questions.find((question) => question.id === id)?.options ?? [];
  const right = options.find((option) => option.correct)?.id;
  const wrong = options.find((option) => !option.correct)?.id;
  if (right === undefined || wrong === undefined) throw new Error(`No question ${id}.`);
  return { right, wrong };
}

/** Signs the tester in on the test server. */
function asTester() {
  secureItems().set('session.token', 'test-session:haidar@test.se');
  secureItems().set('session.email', 'haidar@test.se');
}

/** A fake API that answers every request with success, as the sign-in tests do. */
function fakeApi() {
  jest.spyOn(config, 'apiUrl').mockReturnValue('https://api.teoriproffs.test');
  globalThis.fetch = jest.fn((url: string) => {
    const body = url.endsWith('/api/auth/sign-in/email-otp') ? { token: 'token', user: {} } : {};
    if (url.endsWith('/api/sync')) return Promise.reject(new TypeError('Network request failed'));
    return Promise.resolve({ status: 200, json: () => Promise.resolve(body) });
  }) as unknown as typeof fetch;
}

describe('TC-APP-053 and TC-APP-055: every screen', () => {
  it.each(routes)('%s as it opens', async (url) => {
    await renderRouter(appDirectory, { initialUrl: url });
    await checkShown();
  });
});

describe('TC-APP-053 and TC-APP-055: the states of the flows', () => {
  it('Boken: an open chapter, the meaning of a state, a lesson, a check with its feedback, and the end', async () => {
    const moment = testRelease.moments.find((candidate) => candidate.id === 'test-moment-1-1');
    const lesson = testRelease.lessons.find((candidate) => candidate.moment === moment?.id);
    if (moment === undefined || lesson === undefined) throw new Error('No moment 1-1.');
    await renderRouter(appDirectory, { initialUrl: '/book' });
    await press('Kapitel 1, Testområde 1, 0 av 3 förstådda');
    await checkShown();

    await fireEvent.press(screen.getByTestId(`moment-state-${moment.id}`));
    await checkShown();
    await press('Stäng');

    await press(`${moment.name.sv}, Inte gjort`);
    await checkShown();
    await readLessonToEnd();
    await checkShown();

    await press('Gör kontrollen');
    await checkShown();
    for (const [index, question] of lesson.check.entries()) {
      const wrong = question.options.find((option) => !option.correct);
      if (wrong === undefined) throw new Error('A question needs a wrong option.');
      await press(wrong.text.sv, 'radio');
      await checkShown();
      await press('Svara');
      await checkShown();
      await press(index + 1 === lesson.check.length ? 'Se resultatet' : 'Nästa fråga');
    }
    await checkShown();
  });

  it('practice: a choice, the feedback on a wrong answer, the source and the image', async () => {
    await renderRouter(appDirectory, { initialUrl: '/practice' });
    await press('Testområde 2, 30 frågor');
    await checkShown();

    const { wrong } = optionsOfShown();
    await fireEvent.press(screen.getByTestId(`option-${wrong}`));
    await checkShown();
    await press('Svara');
    await checkShown();

    await press('Testförordningen (2026:1) 2 kap. 1 §', 'link');
    await checkShown();
    await press('Tillbaka till frågan');

    await fireEvent.press(screen.getByRole('imagebutton', { name: 'Testmärke Z1' }));
    await checkShown();
    await press('Zooma in');
    await checkShown();
    await press('Stäng bilden');

    await press('Nästa fråga');
    const { right } = optionsOfShown();
    await fireEvent.press(screen.getByTestId(`option-${right}`));
    await press('Svara');
    await checkShown();
  });

  it('practice: the end of the mistakes, and the progress', async () => {
    await renderRouter(appDirectory, { initialUrl: '/practice' });
    await press('Testområde 2, 30 frågor');
    await fireEvent.press(screen.getByTestId(`option-${optionsOfShown().wrong}`));
    await press('Svara');
    await press('Avsluta');
    await checkShown();

    await press('Dina fel, 1 fråga, 1 ny');
    await fireEvent.press(screen.getByTestId(`option-${optionsOfShown().right}`));
    await press('Svara');
    await press('Se resultatet');
    await checkShown();

    await renderRouter(appDirectory, { initialUrl: '/progress' });
    await checkShown();
  });

  it('the exam: its page, the start, a question, the overview, the submission, the result and the review', async () => {
    await renderRouter(appDirectory, { initialUrl: '/exam' });
    await checkShown();
    await press('Starta ett helt prov');
    await checkShown();
    await fireEvent.press(screen.getByTestId('exam-time'));
    await checkShown();
    await press('Starta provet');
    await checkShown();

    await fireEvent.press(screen.getByTestId(`option-${optionsOfShown().right}`));
    await checkShown();
    await fireEvent.press(screen.getByTestId('open-overview'));
    await checkShown();
    await press('Lämna in provet');
    await checkShown();
    await fireEvent.press(screen.getByTestId('confirm-submit'));
    await checkShown();

    await press(/^Fel svar, /);
    await checkShown();
    await fireEvent.press(screen.getByTestId('open-overview'));
    await checkShown();
  });

  it('road signs: the groups, the search, a group, a sign and what stands beside it', async () => {
    await renderRouter(appDirectory, { initialUrl: '/signs' });
    await checkShown();
    await fireEvent.press(screen.getByTestId('signs-search'));
    await fireEvent.changeText(screen.getByTestId('signs-search-field'), 'Z1');
    await checkShown();
    await fireEvent.press(screen.getByTestId('back-button'));

    await fireEvent.press(screen.getByTestId('sign-group-sign-category-2'));
    await checkShown();
    await fireEvent.press(screen.getByTestId('sign-test-sign-07'));
    await checkShown();
    await fireEvent.press(screen.getByTestId('sign-look-alike-test-sign-11'));
    await checkShown();
  });

  it('road signs: a picture and its choices, the feedback, a name and its pictures, and the end', async () => {
    await renderRouter(appDirectory, { initialUrl: '/signs/practice?group=sign-category-2' });
    // The second round asks for the picture of each name.
    for (const round of [1, 2]) {
      for (let question = 0; question < 4; question += 1) {
        const id = String(screen.getByTestId(/^round-test-sign-/).props.testID).slice(
          'round-'.length,
        );
        if (question === 0) await checkShown();
        await fireEvent.press(screen.getByTestId(`option-${id}`));
        if (question === 0) expectAccessible();
        await press('Svara');
        if (question === 0) expectAccessible();
        await fireEvent.press(screen.getByTestId('next'));
      }
      await checkShown();
      if (round === 1) await press('Öva igen');
    }
  });

  it('reports: an error in a question and the result of an official test', async () => {
    await renderRouter(appDirectory, { initialUrl: '/practice' });
    await press('Testområde 2, 30 frågor');
    await fireEvent.press(screen.getByTestId(`option-${optionsOfShown().wrong}`));
    await press('Svara');
    await press('Rapportera fel');
    await checkShown();
    await press('Rätt svar är fel', 'radio');
    await press('Skicka');
    await checkShown();

    await renderRouter(appDirectory, { initialUrl: '/result-report' });
    await press('Godkänd', 'radio');
    await checkShown();
  });

  it('the account: sign-in with a code, the settings while signed in and the change of address', async () => {
    fakeApi();
    await renderRouter(appDirectory, { initialUrl: '/settings' });
    await checkShown();
    await press('Logga in');
    await checkShown();
    await fireEvent.changeText(screen.getByLabelText('E-postadress'), 'tester@example.org');
    await fireEvent.press(
      screen.getByRole('checkbox', { name: /^Jag godkänner användarvillkoren/ }),
    );
    await press('Skicka kod');
    await checkShown();
    // The sixth digit signs in, and the app goes on a second later (WP-058).
    await fireEvent.changeText(screen.getByLabelText('Koden från mejlet, sex siffror'), '123456');
    await screen.findByText('Du är inloggad.');
    await checkShown();
    await screen.findByTestId('settings-card', {}, { timeout: 3000 });
    await checkShown();
    await screen.unmount();

    secureItems().set('session.token', 'token');
    secureItems().set('session.email', 'tester@example.org');
    await renderRouter(appDirectory, { initialUrl: '/settings' });
    await checkShown();
    await press('E-postadress, tester@example.org');
    await checkShown();
    await fireEvent.changeText(screen.getByLabelText('Ny e-postadress'), 'new@example.org');
    await press('Skicka kod');
    await checkShown();
    await fireEvent.changeText(screen.getByLabelText('Koden från mejlet, sex siffror'), '123456');
    await screen.findByText('Din adress är bytt.');
    await checkShown();
    await screen.findByTestId('settings-card', {}, { timeout: 3000 });
    await checkShown();
  });

  it('the settings: every sheet', async () => {
    asTester();
    await renderRouter(appDirectory, { initialUrl: '/settings' });
    await screen.findByTestId('settings-card');
    for (const [opener, sheet, button] of [
      ['settings-card', 'card-sheet', 'card-sheet-done'],
      ['settings-licence', 'licence-sheet', 'licence-sheet-done'],
      ['settings-level', 'level-sheet', 'level-sheet-done'],
      ['settings-test-day', 'test-day-sheet', 'test-day-done'],
      ['settings-language', 'language-sheet', 'language-sheet-done'],
      ['settings-secondary', 'secondary-sheet', 'secondary-sheet-done'],
      ['settings-speed', 'speed-sheet', 'speed-sheet-done'],
      ['settings-sign-out', 'sign-out-sheet', 'sign-out-cancel'],
      ['settings-version', 'version-sheet', 'version-action'],
    ] as const) {
      await fireEvent.press(screen.getByTestId(opener));
      expect(screen.getByTestId(sheet)).toBeOnTheScreen();
      await checkShown();
      await fireEvent.press(screen.getByTestId(button));
      await waitFor(() => {
        expect(screen.queryByTestId(sheet)).toBeNull();
      });
    }
  });

  it('the page of a tester: every sheet, and the receipts of what is made up', async () => {
    asTester();
    await renderRouter(appDirectory, { initialUrl: '/tester' });
    await screen.findByTestId('tester-page');
    await checkShown();
    for (const [opener, button] of [
      ['tester-time-left', 'time-left-sheet-done'],
      ['tester-purchase', 'made-up-cancel'],
      ['jump-two-weeks', 'cancel-jump'],
      ['tester-day', 'day-sheet-done'],
      ['tester-content', 'content-sheet-done'],
      ['tester-updates', 'updates-sheet-done'],
      ['reset-app', 'cancel-reset'],
    ] as const) {
      await fireEvent.press(screen.getByTestId(opener));
      await checkShown();
      await fireEvent.press(screen.getByTestId(button));
      await waitFor(() => {
        expect(screen.queryByTestId(button)).toBeNull();
      });
    }

    // Two purchases, of which the latest has been paid back.
    for (const end of ['made-up-paid', 'made-up-refunded']) {
      await fireEvent.press(screen.getByTestId('tester-purchase'));
      await fireEvent.press(screen.getByTestId(end));
      await fireEvent.press(screen.getByTestId('made-up-buy'));
      await waitFor(() => {
        expect(screen).toHavePathname('/receipts');
      });
      await checkShown();
      await fireEvent.press(within(screen.getByTestId('receipts')).getByTestId('back-button'));
    }
  }, 20_000);

  it('Hela vägen: the offer with a period that is too short, the guarantee, and the page of a learner with access', async () => {
    fakeApi();
    secureItems().set('session.token', 'token');
    secureItems().set('session.email', 'tester@example.org');
    await renderRouter(appDirectory, { initialUrl: '/purchase' });
    await screen.findByText('Det här öppnas');
    await checkShown();
    await act(() => {
      learnerAnswers.set({ test: dateOf(new Date(Date.now() + 60 * 24 * 60 * 60 * 1000)) });
    });
    await fireEvent.press(screen.getByRole('radio', { name: /^1 månad/ }));
    expect(screen.getByTestId('period-too-short')).toBeOnTheScreen();
    await checkShown();
    await press('Så fungerar garantin');
    await checkShown();
    await screen.unmount();

    grantAccess();
    await renderRouter(appDirectory, { initialUrl: '/purchase' });
    await screen.findByText('Det här är ditt');
    await checkShown();
  });

  it('a purchase of Hela vägen: the sheet, how it ends, the wait, the opened road and more time', async () => {
    jest.useFakeTimers();
    lockAsTheApp();
    secureItems().set('session.token', 'test-session:elin@test.se');
    secureItems().set('session.email', 'elin@test.se');
    await renderRouter(appDirectory, { initialUrl: '/purchase' });
    await wait(2000);
    await checkShown();
    await press(/^Köp 3 månader/);
    await checkShown();
    await press(/^Betala /);
    expect(screen.getByText('Kryssa i rutan för att gå vidare.')).toBeOnTheScreen();
    await checkShown();
    await press('Garanti, 60 dagar till');
    await checkShown();
    await press('Klar');
    await fireEvent.press(screen.getByRole('checkbox', { name: /^Jag vill börja direkt/ }));
    await press(/^Betala /);
    expect(screen.getByRole('header', { name: 'Testköp' })).toBeOnTheScreen();
    await checkShown();
    await press('Kortet nekas');
    await wait(1000);
    expect(screen.getByTestId('buy-stopped')).toBeOnTheScreen();
    await checkShown();

    await press(/^Betala /);
    await press('En förälder ska godkänna');
    await wait(2000);
    expect(screen.getByTestId('wait-card')).toBeOnTheScreen();
    await checkShown();
    await wait(30_000);
    expect(screen.getByText(/^Vägen är öppen/)).toBeOnTheScreen();
    await checkShown();
    await screen.unmount();

    await renderRouter(appDirectory, { initialUrl: '/purchase' });
    await wait(2000);
    await checkShown();
    await press('Lägg till mer tid');
    await wait(1000);
    expect(screen.getByRole('button', { name: /^Lägg till \d+ månad/ })).toBeOnTheScreen();
    await checkShown();
    jest.useRealTimers();
  });

  it('the last seven days of Hela vägen: the popup on Home and the row in the settings', async () => {
    jest.useFakeTimers();
    fakeApi();
    secureItems().set('session.token', 'token');
    secureItems().set('session.email', 'tester@example.org');
    grantAccess('test', dateOf(new Date(Date.now() + 5 * 24 * 60 * 60 * 1000)));
    await renderRouter(appDirectory, { initialUrl: '/' });
    await wait(1500);
    expect(screen.getByTestId('last-days')).toBeOnTheScreen();
    await checkShown();
    await screen.unmount();

    await renderRouter(appDirectory, { initialUrl: '/settings' });
    await wait(500);
    expect(screen.getByTestId('settings-whole-way')).toBeOnTheScreen();
    await checkShown();
    jest.useRealTimers();
  });

  it('the popups of the locks and of the free version', async () => {
    jest.useFakeTimers();
    lockAsTheApp();
    await renderRouter(appDirectory, { initialUrl: '/' });
    await wait(1000);
    expect(screen.getByTestId('free-version')).toBeOnTheScreen();
    await checkShown();
    await wait(500);
    await press('Fortsätt');

    await press(/^Övning, /);
    await fireEvent.press(screen.getByTestId('practice-unlock'));
    expect(screen.getByTestId('lock-sheet')).toBeOnTheScreen();
    await checkShown();
    await screen.unmount();

    // The page of a lock, as a link opens it.
    await renderRouter(appDirectory, { initialUrl: '/progress' });
    expect(screen.getByTestId('locked-page')).toBeOnTheScreen();
    await checkShown();
    jest.useRealTimers();
  });

  it('the coach: the AI notice, the question, the answer and the daily limit', async () => {
    fakeApi();
    secureItems().set('session.token', 'token');
    secureItems().set('session.email', 'tester@example.org');
    grantAccess();
    jest
      .mocked(streamingFetch)
      .mockResolvedValueOnce(
        streamedResponse(200, [
          {
            data: eventLines([
              { type: 'text', text: 'Regeln gäller här, eftersom vägen saknar skyltar.' },
              { type: 'end', questionsLeft: 19 },
            ]),
          },
        ]) as unknown as Awaited<ReturnType<typeof streamingFetch>>,
      )
      .mockResolvedValueOnce(
        streamedResponse(200, [
          { data: eventLines([{ type: 'error', error: 'daily-limit', questionsLeft: 0 }]) },
        ]) as unknown as Awaited<ReturnType<typeof streamingFetch>>,
      );
    await renderRouter(appDirectory, { initialUrl: '/practice' });
    await press('Testområde 2, 30 frågor');
    const { wrong } = optionsOfShown();
    await fireEvent.press(screen.getByTestId(`option-${wrong}`));
    await press('Svara');
    await press('Fråga coachen');
    await checkShown();

    await press('Jag förstår');
    await checkShown();
    await fireEvent.changeText(screen.getByLabelText('Vad undrar du om frågan?'), 'Varför?');
    await press('Skicka');
    await screen.findByText('Regeln gäller här, eftersom vägen saknar skyltar.');
    await checkShown();

    await fireEvent.changeText(screen.getByLabelText('Vad undrar du om frågan?'), 'Och nu?');
    await press('Skicka');
    await screen.findByText(/dagens alla frågor/);
    await checkShown();
  });
});
