// The jumps of a tester (S50, SWR-APP-339 to SWR-APP-341) through the app's
// real layout, router and local store: what the question before a jump says,
// what the pages say after it, and that no other account loses anything.
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { estimateLikelyScore } from '@teoriproffs/core';
import {
  answerEvents,
  installedRelease,
  publishedQuestions,
  recordAnswer,
  submittedExamIds,
  submittedExams,
} from '@teoriproffs/local-store';
import { router } from 'expo-router';
import { act, screen, within } from 'expo-router/testing-library';
import { DevSettings } from 'react-native';

import { signInWithCode } from '../account/client';
import { openStore } from '../store/StoreProvider';
import { rememberStore, shownStore, storeOf, storesOfNobody } from '../store/stores';
import { signedIn } from '../test/offer';
import { rowSays } from '../test/settings';
import { phoneOfTester, plain, pressOn, start, startAgain, tester, wait } from '../test/tester';
import { tourStore } from '../welcome/tourStore';

import { sharedTestServer, testCodes, testServerUrl } from './testServer';

jest.unmock('../welcome/tourStore');

beforeEach(() => {
  phoneOfTester();
  tourStore.markSeen();
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

/** What the question lists. */
function facts(): string[] {
  return within(screen.getByTestId('jump-facts'))
    .getAllByLabelText(/, /u)
    .map((row) => plain(row.props.accessibilityLabel));
}

/** Presses the moment, whose question then shows. */
const ask = (moment: string) => pressOn(`jump-${moment}`);

/** Jumps to the moment, and lets the question go out. */
async function jumpTo(moment: string) {
  await ask(moment);
  await pressOn('confirm-jump');
  await wait(1000);
  expect(screen.queryByTestId('jump-sheet')).toBeNull();
}

async function goTo(page: '/' | '/plan' | '/book' | '/practice' | '/exam' | '/progress') {
  await act(() => {
    router.navigate(page);
  });
  await wait(1000);
  expect(screen).toHavePathname(page);
}

const answersIn = (store: string) => answerEvents(openStore(store), 'test');

/** The likely score of the core, from the answers in the store that shows. */
function likelyScore(): number {
  const db = openStore();
  const release = installedRelease(db, 'test');
  if (release === undefined) throw new Error('The device has no test package.');
  const { expected } = estimateLikelyScore({
    questions: publishedQuestions(db, 'test'),
    events: answerEvents(db, 'test'),
    examSessionIds: submittedExamIds(db, 'test'),
    format: release.definition.examFormat,
    now: Date.now(),
  });
  return Math.round(expected);
}

/** The phone after another test account has answered two questions on it. Returns that account's store. */
async function phoneOfTwo(): Promise<string> {
  const store = await storeOf('saif@test.se');
  rememberStore(store);
  for (const [index, questionId] of ['test-q-1-01', 'test-q-1-02'].entries()) {
    recordAnswer(
      openStore(),
      { package: 'test', questionId, answer: 'a', sessionId: 'session' },
      { now: Date.now(), random: new Uint8Array(10).fill(index) },
    );
  }
  return store;
}

/** The learner that the test package always gives, with its 9 moments and 90 questions, and an exam of 10. */
const moments = [
  {
    moment: 'day-1',
    name: 'Dag 1',
    question: ['0 av 9', 'Inga än', 'Inga än', 'Efter 20 svar', 'Om 56 dagar'],
    tag: 'Test: dag 1',
    home: 'Hej Testare. 56 dagar till provet. Din första bild kommer efter 20 frågor.',
    phase: 'Kom igång',
    answers: 0,
    mistakes: 'Inga fel att öva på just nu',
    exams: [],
    realTest: '19 februari, 56 dagar kvar',
  },
  {
    moment: 'two-weeks',
    name: 'Två veckor in',
    question: [
      '5 av 9',
      '205, och 5 i Dina fel',
      '2, bäst 6 av 10',
      '7, gränsen är 8',
      'Om 42 dagar',
    ],
    tag: 'Test: dag 14',
    home: 'Hej Testare. 42 dagar till provet. Trolig poäng 7 av 10, troligen mellan 5 och 9. Godkänt är 8.',
    phase: 'Momenten',
    answers: 205,
    mistakes: '5 frågor',
    exams: [6, 5],
    realTest: '5 februari, 42 dagar kvar',
  },
  {
    moment: 'provklar',
    name: 'Provklar',
    question: [
      '9 av 9',
      '780, och inga i Dina fel',
      '9, bäst 10 av 10',
      '9, gränsen är 8',
      'Om 5 dagar',
    ],
    tag: 'Test: provklar',
    home: 'Hej Testare. 5 dagar till provet. Trolig poäng 9 av 10, troligen mellan 9 och 10. Godkänt är 8.',
    phase: 'Håll formen',
    answers: 780,
    mistakes: 'Inga fel att öva på just nu',
    exams: [10, 9, 9, 9, 8, 8, 7, 6, 5],
    realTest: '30 december, 5 dagar kvar',
  },
  {
    moment: 'test-day',
    name: 'Provdagen',
    question: [
      '9 av 9',
      '852, och inga i Dina fel',
      '10, bäst 10 av 10',
      '9, gränsen är 8',
      'Idag',
    ],
    tag: 'Test: provdagen',
    home: 'Hej Testare. Provet är idag. Trolig poäng 9 av 10, troligen mellan 9 och 10. Godkänt är 8.',
    phase: 'Provdagen',
    answers: 852,
    mistakes: 'Inga fel att öva på just nu',
    exams: [10, 10, 9, 9, 9, 8, 8, 7, 6, 5],
    realTest: 'Idag, berätta sedan hur det gick',
  },
  {
    moment: 'day-after',
    name: 'Dagen efter',
    question: [
      '9 av 9',
      '862, och inga i Dina fel',
      '10, bäst 10 av 10',
      '9, gränsen är 8',
      'Igår',
    ],
    tag: 'Test: dagen efter',
    home: 'Hej Testare. Provdagen har varit. Trolig poäng 9 av 10, troligen mellan 9 och 10. Godkänt är 8.',
    phase: 'Håll formen',
    answers: 862,
    mistakes: 'Inga fel att öva på just nu',
    exams: [10, 10, 9, 9, 9, 8, 8, 7, 6, 5],
    realTest: 'Berätta hur det gick',
  },
];

/** The names of what the question lists. */
const names = ['Moment förstådda', 'Svar', 'Hela prov', 'Trolig poäng', 'Riktiga provet'];

describe('TC-APP-278 jump to a moment (SWR-APP-339 to SWR-APP-341)', () => {
  it.each(moments)(
    'holds after the jump to $name what the question says',
    async ({ moment, name, question, tag, home, phase, answers, mistakes, exams, realTest }) => {
      const other = await phoneOfTwo();
      const answersOfOther = answersIn(other);
      expect(answersOfOther).toHaveLength(2);
      await start('/tester');
      const before = shownStore();
      expect(before).not.toBe(other);

      await ask(moment);
      expect(screen.getByText(`Hoppa till ${name}?`)).toBeOnTheScreen();
      expect(screen.getByText(`Ersätter det ${tester} har gjort här.`)).toBeOnTheScreen();
      expect(facts()).toEqual(question.map((value, index) => `${names[index] ?? ''}, ${value}`));
      await pressOn('cancel-jump');
      await wait(600);
      expect(shownStore()).toBe(before);
      expect(screen.getByRole('header', { name: 'Appen idag' })).toBeOnTheScreen();
      expect(screen.queryByTestId('jump-now')).toBeNull();

      await jumpTo(moment);
      expect(screen.getByRole('header', { name })).toBeOnTheScreen();
      expect(within(screen.getByTestId(`jump-${moment}`)).getByText('Nu')).toBeOnTheScreen();
      // The sync that comes with the new study finds nothing to send.
      await wait(3000);
      expect(rowSays('fact-answers')).toBe(`Svar på telefonen, ${String(answers)}`);
      expect(rowSays('fact-sync')).toBe('Synk, Allt är skickat');

      await goTo('/');
      expect(rowSays('test-tag')).toBe(tag);
      expect(rowSays('standing-open')).toBe(home);
      const [understood = '', , , score = ''] = question;
      if (answers > 0) expect(score).toBe(`${String(likelyScore())}, gränsen är 8`);
      await goTo('/plan');
      expect(within(screen.getByTestId('plan-phase')).getByText(phase)).toBeOnTheScreen();
      await goTo('/book');
      expect(within(screen.getByTestId('book-next')).getByText(understood)).toBeOnTheScreen();
      await goTo('/practice');
      expect(rowSays('practice-mistakes')).toBe(`Dina fel, ${mistakes}`);
      await goTo('/exam');
      expect(submittedExams(openStore(), 'test').map((exam) => exam.correctScored)).toEqual(exams);
      const latest = String(exams[0] ?? 0);
      expect(within(screen.getByTestId('exam-card')).getByText(`${latest} av 10`)).toBeTruthy();
      expect(rowSays('exam-real-test')).toBe(`Ditt riktiga prov, ${realTest}`);
      await goTo('/progress');
      if (answers > 0) {
        expect(rowSays('progress-standing')).toMatch(
          new RegExp(`Trolig poäng ${String(likelyScore())} av 10`, 'u'),
        );
      }

      expect(answersIn(other)).toEqual(answersOfOther);
    },
    20_000,
  );

  it('starts as on a new phone for the tester alone', async () => {
    const reload = jest.spyOn(DevSettings, 'reload').mockImplementation(() => undefined);
    const { fetch } = sharedTestServer();
    const signsIn = async () => {
      const signingIn = signInWithCode(fetch, testServerUrl, tester, testCodes.right);
      await wait(1000);
      return signingIn;
    };
    expect(await signsIn()).toMatchObject({ newAccount: true });
    expect(await signsIn()).toMatchObject({ newAccount: false });
    const other = await phoneOfTwo();
    await start('/tester');
    await jumpTo('two-weeks');

    await ask('first-start');
    expect(facts()).toEqual(['Rundturen, Från början', 'Konto, Du är utloggad', 'Svar, Inga']);
    await pressOn('confirm-jump');
    await wait(400);
    expect(reload).toHaveBeenCalledTimes(1);
    await startAgain('/');
    expect(screen.getByTestId('welcome-tour')).toBeOnTheScreen();
    expect(answersIn(shownStore())).toEqual([]);

    // The account is new again, and still has what it had bought.
    expect(await signsIn()).toMatchObject({ newAccount: true });
    signedIn(tester);
    await startAgain('/tester');
    expect(screen.getByRole('header', { name: 'Appen idag' })).toBeOnTheScreen();
    expect(screen.queryByTestId('jump-now')).toBeNull();
    expect(screen.getByTestId('version-bought')).toBeChecked();
    expect(rowSays('fact-answers')).toBe('Svar på telefonen, 0');

    signedIn('saif@test.se');
    await startAgain('/practice');
    expect(shownStore()).toBe(other);
    expect(answersIn(other)).toHaveLength(2);
  }, 20_000);

  it('keeps the moment at the next start, which deletes what the jumps have replaced', async () => {
    const other = await phoneOfTwo();
    await start('/tester');
    const replaced = [shownStore()];
    await jumpTo('two-weeks');
    replaced.push(shownStore());
    await jumpTo('provklar');
    const now = shownStore();
    expect(await storesOfNobody()).toEqual(replaced);
    expect(answersIn(replaced[1] ?? '')).toHaveLength(205);

    await startAgain('/tester');
    expect(shownStore()).toBe(now);
    expect(screen.getByRole('header', { name: 'Provklar' })).toBeOnTheScreen();
    expect(rowSays('fact-answers')).toBe('Svar på telefonen, 780');
    expect(await storesOfNobody()).toEqual([]);
    expect(answersIn(replaced[1] ?? '')).toEqual([]);
    expect(answersIn(other)).toHaveLength(2);

    // A new jump takes a free name, and finds nothing of what had it before.
    await jumpTo('day-1');
    expect(shownStore()).toBe(replaced[0]);
    expect(rowSays('fact-answers')).toBe('Svar på telefonen, 0');
    await startAgain('/plan');
    expect(within(screen.getByTestId('plan-phase')).getByText('Kom igång')).toBeOnTheScreen();
  }, 20_000);
});

describe('TC-APP-278 what a jump keeps and takes back (SWR-APP-339)', () => {
  it('holds in the other content of the build too', async () => {
    await start('/tester');
    await jumpTo('two-weeks');
    await pressOn('tester-content');
    await pressOn('package-se-b-preview');
    await pressOn('content-sheet-done');
    await wait(600);
    await ask('two-weeks');
    const [understood, answers, exams, score] = facts();
    expect(understood).toMatch(/^Moment förstådda, [1-9]\d* av \d{2}$/u);
    expect(exams).toMatch(/^Hela prov, 2, bäst \d+ av 65$/u);
    await pressOn('cancel-jump');
    await wait(600);
    expect(answers).toContain(`${rowSays('fact-answers').replace('Svar på telefonen', 'Svar')}, `);
    await goTo('/');
    const likely = /^Trolig poäng, (\d+), gränsen är 52$/u.exec(score ?? '')?.[1];
    expect(rowSays('standing-open')).toContain(`Trolig poäng ${likely ?? '-'} av 65`);
    expect(rowSays('test-tag')).toBe('Test: dag 14');
  }, 20_000);

  it('keeps the free version', async () => {
    await start('/tester');
    await pressOn('version-free');
    await ask('day-1');
    expect(facts()[3]).toBe('Trolig poäng, Med Hela vägen');
    await pressOn('confirm-jump');
    await wait(1000);
    expect(screen.getByTestId('version-free')).toBeChecked();
    await goTo('/');
    expect(rowSays('test-tag')).toBe('Test: gratis');
    expect(screen.getByTestId('standing-free')).toBeOnTheScreen();
  });

  it('takes back the day, the time that is left, the update server and the connection', async () => {
    await start('/tester');
    await pressOn('tester-day');
    await pressOn('day-week');
    await pressOn('day-sheet-done');
    await wait(600);
    await pressOn('tester-time-left');
    await pressOn('time-ended');
    await pressOn('time-left-sheet-done');
    await wait(600);
    await pressOn('tester-updates');
    await pressOn('updates-offline');
    await pressOn('updates-sheet-done');
    await wait(600);
    await pressOn('tester-offline');
    expect(rowSays('tester-time-left')).toBe('Tid kvar, Tog slut 31 december 2026');

    await jumpTo('test-day');
    expect(rowSays('tester-day')).toBe('Dag, Idag, 25 december');
    expect(rowSays('tester-time-left')).toBe('Tid kvar, Till och med 25 mars 2027');
    expect(rowSays('tester-updates')).toBe('Uppdatering, Senaste versionen');
    expect(screen.getByTestId('tester-offline')).not.toBeChecked();
    await goTo('/');
    expect(rowSays('standing-open')).toContain('Provet är idag.');
  }, 20_000);

  it('moves a purchase from a day that has not come to today', async () => {
    await start('/tester');
    await pressOn('version-free');
    await pressOn('tester-day');
    await pressOn('day-week');
    await pressOn('day-sheet-done');
    await wait(600);
    await pressOn('version-bought');
    expect(rowSays('tester-time-left')).toBe('Tid kvar, Till och med 1 april 2027');

    await jumpTo('two-weeks');
    expect(screen.getByTestId('version-bought')).toBeChecked();
    expect(rowSays('tester-time-left')).toBe('Tid kvar, Till och med 25 mars 2027');
    await startAgain('/receipts');
    expect(screen.getByText('25 december 2026, 14:32', { normalizer: plain })).toBeOnTheScreen();
    expect(screen.queryByTestId('purchase-0')).toBeNull();
  }, 20_000);
});

describe('TC-APP-283 the reset after a jump (SWR-APP-347)', () => {
  it('deletes the stores of every account, and those that a jump has replaced', async () => {
    const reload = jest.spyOn(DevSettings, 'reload').mockImplementation(() => undefined);
    const other = await phoneOfTwo();
    await start('/tester');
    await jumpTo('two-weeks');
    await jumpTo('provklar');
    const stores = [other, shownStore(), ...(await storesOfNobody())];
    await pressOn('reset-app');
    await pressOn('confirm-reset');
    await wait(400);
    expect(reload).toHaveBeenCalledTimes(1);

    await startAgain('/');
    expect(screen.getByTestId('welcome-tour')).toBeOnTheScreen();
    expect(new Set(stores).size).toBe(4);
    expect(stores.flatMap(answersIn)).toEqual([]);
  }, 20_000);
});
