// Prov (S33) and the start of an exam (S11) through the app's real layout,
// router and local store, with the release of the test package: an exam of 12
// questions, 10 scored, with the pass mark 8 and 10 minutes, or 15 or 18.
// Today is Friday 11 December 2026.
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { parseRelease } from '@teoriproffs/content-schema';
import { ongoingExam, recordAnswer } from '@teoriproffs/local-store';
import { fireEvent, renderRouter, screen, within } from 'expo-router/testing-library';

import RootLayout from '../../app/_layout';
import * as releases from '../content/releases';
import { meaningColours } from '../design/tokens';
import { learnerAnswers } from '../newLearner/answers';
import { openStore } from '../store/StoreProvider';
import { expectAccessible } from '../test/accessibility';
import { clearStoredChoices, deleteStore, setDeviceLanguage } from '../test/device';
import { takeExam } from '../test/exams';

import { ExamResultScreen } from './ExamResultScreen';
import { ExamReviewScreen } from './ExamReviewScreen';
import { ExamScreen } from './ExamScreen';
import { ExamSessionScreen } from './ExamSessionScreen';
import { PlanScreen } from './PlanScreen';
import { PracticeScreen } from './PracticeScreen';
import { PracticeSessionScreen } from './PracticeSessionScreen';
import { ResultReportScreen } from './ResultReportScreen';
import { StartScreen } from './StartScreen';

const routes = {
  _layout: RootLayout,
  index: StartScreen,
  plan: PlanScreen,
  'result-report': ResultReportScreen,
  'exam/index': ExamScreen,
  'exam/session': ExamSessionScreen,
  'exam/result': ExamResultScreen,
  'exam/review': ExamReviewScreen,
  'practice/index': PracticeScreen,
  'practice/session': PracticeSessionScreen,
};

const day = 24 * 60 * 60_000;
const start = Date.UTC(2026, 11, 11, 9);

const [testRelease] = releases
  .bundledReleases()
  .map(parseRelease)
  .filter((release) => release.package.id === 'test');
if (testRelease === undefined) throw new Error('The development build has no test package.');

async function press(name: string | RegExp, role: 'button' | 'radio' = 'button') {
  await fireEvent.press(screen.getByRole(role, { name }));
}

/** Opens Prov from its door on Home, as the learner does. */
async function openProv() {
  await renderRouter(routes, { initialUrl: '/' });
  await fireEvent.press(screen.getByTestId('door-exam'));
}

function label(testID: string): string {
  return String(screen.getByTestId(testID).props.accessibilityLabel);
}

/** Dina prov, as TalkBack reads its rows. */
function rows(): string[] {
  return screen
    .getAllByTestId(/^exam-row-/u)
    .map((row) => String(row.props.accessibilityLabel).replace(/, \d+ minuter$/u, ''));
}

/**
 * Answers 26 of the 30 questions of each test area right in practice, so that
 * every area is over the pass mark, and the learner still not provklar, which
 * takes 150 answers.
 */
function answerMost() {
  let count = 0;
  for (const question of testRelease?.questions ?? []) {
    if (Number(question.id.slice(-2)) > 26) continue;
    count += 1;
    recordAnswer(
      openStore(),
      {
        package: 'test',
        questionId: question.id,
        answer: question.options.find((option) => option.correct)?.id ?? '',
        sessionId: 'earlier',
      },
      {
        now: start - day + count * 1000,
        random: new Uint8Array(10).map((_, place) => (count >> (8 * (place % 4))) & 255),
      },
    );
  }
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

describe('Prov (S33, D-184)', () => {
  it('TC-APP-198 begins with the first exam and how an exam goes', async () => {
    await openProv();

    expect(screen.getByRole('header', { name: 'Som det riktiga provet' })).toBeOnTheScreen();
    expect(screen.getByTestId('exam-format')).toHaveTextContent(
      '12 frågor på 10 minuter. Du klarar det med 8 rätt av 10.',
    );
    expect(label('exam-card')).toBe(
      'Börja här: Ditt första prov. Gör det när du vill. Din plan säger till när det är dags.',
    );
    expect(screen.getByTestId('exam-card-figure')).toHaveTextContent('0 av 10');
    expect(screen.queryByTestId('exam-list')).toBeNull();
    const how = within(screen.getByTestId('exam-how'));
    for (const step of [
      '1. Svara på 12 frågor. Markera dem du vill se på igen.',
      '2. Lämna in provet. Du ser direkt om du är godkänd.',
      '3. Öva på felen. Med en förklaring till varje fel.',
    ]) {
      expect(how.getByLabelText(step)).toBeOnTheScreen();
    }
    expectAccessible();
  });

  it('TC-APP-198 says in one word how the latest exam went, on its bar against the pass mark', async () => {
    takeExam({ right: 5, at: start - 2 * day, minutes: 7 });
    await openProv();

    expect(label('exam-card')).toBe(
      'Senaste provet: Underkänd. 5 av 10 rätt. Godkänt är 8 rätt. Du var klar på 7 av 10 minuter.',
    );
    const card = within(screen.getByTestId('exam-card'));
    const part = (testID: string) => card.getByTestId(testID, { includeHiddenElements: true });
    expect(card.getByText('Underkänd')).toHaveStyle({ color: meaningColours.gap.ink });
    expect(part('verdict-failed')).toBeOnTheScreen();
    expect(screen.getByTestId('exam-card-figure')).toHaveTextContent('5 av 10');
    expect(part('exam-card-bar-fill')).toHaveStyle({
      width: '50%',
      backgroundColor: meaningColours.gap.mark,
    });
    expect(part('exam-card-bar-pass')).toHaveStyle({ start: '80%' });
    expect(part('exam-card-bar-gap')).toHaveStyle({ width: '80%' });
    expect(screen.queryByTestId('exam-how')).toBeNull();
    await screen.unmount();

    takeExam({ right: 9, at: start - day, minutes: 6 });
    await openProv();

    expect(label('exam-card')).toBe(
      'Senaste provet: Godkänd. 9 av 10 rätt. Godkänt är 8 rätt. Du var klar på 6 av 10 minuter.',
    );
    const passed = within(screen.getByTestId('exam-card'));
    expect(passed.getByText('Godkänd')).toHaveStyle({ color: meaningColours.good.ink });
    expect(passed.getByTestId('exam-card-bar-fill', { includeHiddenElements: true })).toHaveStyle({
      width: '90%',
      backgroundColor: meaningColours.good.mark,
    });
    expect(passed.queryByTestId('exam-card-bar-gap', { includeHiddenElements: true })).toBeNull();
  });

  it('TC-APP-199 lists the exams with the newest first, and folds all but three from the fifth', async () => {
    const scores = [2, 4, 5, 6, 9, 7];
    const exams = scores.map((right, index) =>
      takeExam({ right, at: start - (scores.length - index) * day }),
    );
    await openProv();

    expect(rows()).toEqual([
      '10 december, Underkänd, 7 av 10 rätt',
      '9 december, Godkänd, 9 av 10 rätt',
      '8 december, Underkänd, 6 av 10 rätt',
    ]);
    const list = () => within(screen.getByTestId('exam-list'));
    expect(list().getByText('Godkänt 8')).toBeOnTheScreen();
    // Only the passed exam has a check beside its score.
    expect(list().getAllByTestId('verdict-passed', { includeHiddenElements: true })).toHaveLength(
      1,
    );
    expectAccessible();

    await press('Visa alla 6 prov');
    expect(rows()).toHaveLength(6);
    await press('Visa färre');
    expect(rows()).toHaveLength(3);
    await press('Visa alla 6 prov');
    expect(rows().at(-1)).toBe('5 december, Underkänd, 2 av 10 rätt');

    await fireEvent.press(screen.getByTestId(`exam-row-${exams[0]?.id ?? ''}`));
    expect(screen).toHavePathname('/exam/result');
    expect(screen).toHaveSearchParams({ id: exams[0]?.id ?? '' });
    await fireEvent.press(screen.getByTestId('exam-done'));

    // Back on Prov, the list is folded again.
    expect(screen).toHavePathname('/exam');
    expect(rows()).toHaveLength(3);
  });

  it('TC-APP-199 shows up to four exams whole', async () => {
    [1, 2, 3, 4].forEach((days) => {
      takeExam({ right: 6, at: start - days * day });
    });
    await openProv();

    expect(rows()).toHaveLength(4);
    expect(screen.queryByTestId('exam-list-fold')).toBeNull();
  });

  it('TC-APP-200 lets the learner choose, change and take away the day of the real test', async () => {
    await openProv();
    expect(label('exam-real-test')).toBe('Ditt riktiga prov, Välj dagen när du har bokat');
    const leaf = () => screen.queryByTestId('day-leaf', { includeHiddenElements: true });
    expect(leaf()).toBeNull();
    /** Goes back to Home, whose head says the same as Prov, and opens Prov again. */
    async function expectOnHome(days: string) {
      await press('Tillbaka');
      expect(screen).toHavePathname('/');
      expect(screen.getByText(days)).toBeOnTheScreen();
      await fireEvent.press(screen.getByTestId('door-exam'));
    }

    await fireEvent.press(screen.getByTestId('exam-real-test'));
    expect(screen.queryByTestId('test-day-remove')).toBeNull();
    await fireEvent.press(screen.getByTestId('calendar-2026-12-20'));
    await fireEvent.press(screen.getByTestId('test-day-done'));
    expect(label('exam-real-test')).toBe('Ditt riktiga prov, 20 december, 9 dagar kvar');
    expect(leaf()).toHaveTextContent('20');
    expect(learnerAnswers.get().test).toBe('2026-12-20');
    await expectOnHome('9 dagar till provet');

    await fireEvent.press(screen.getByTestId('exam-real-test'));
    await fireEvent.press(screen.getByTestId('calendar-2026-12-12'));
    await fireEvent.press(screen.getByTestId('test-day-done'));
    expect(label('exam-real-test')).toBe('Ditt riktiga prov, 12 december, 1 dag kvar');
    await expectOnHome('1 dag till provet');

    await fireEvent.press(screen.getByTestId('exam-real-test'));
    await press('Ta bort provdagen');
    expect(screen.queryByTestId('test-day-sheet')).toBeNull();
    expect(label('exam-real-test')).toBe('Ditt riktiga prov, Välj dagen när du har bokat');
    expect(learnerAnswers.get().test).toBe('');
    await expectOnHome('Inget prov bokat än');
  });

  it('TC-APP-200 opens the report of the result from the test day on', async () => {
    learnerAnswers.set({ test: '2026-12-11' });
    await openProv();
    expect(label('exam-real-test')).toBe('Ditt riktiga prov, Idag, berätta sedan hur det gick');
    await fireEvent.press(screen.getByTestId('exam-real-test'));
    expect(screen).toHavePathname('/result-report');
    await screen.unmount();

    learnerAnswers.set({ test: '2026-12-10' });
    await openProv();
    expect(label('exam-real-test')).toBe('Ditt riktiga prov, Berätta hur det gick');
    await fireEvent.press(screen.getByTestId('exam-real-test'));
    expect(screen).toHavePathname('/result-report');
  });

  it('says when the package has too few questions for an exam, whose button waits', async () => {
    jest.mocked(releases.bundledReleases).mockReturnValue([
      {
        ...testRelease,
        questions: testRelease.questions.filter((question) => question.testArea === 'area-1'),
      },
    ]);
    await openProv();

    expect(label('exam-card')).toBe(
      'Börja här: Ditt första prov. Paketet har ännu inte tillräckligt många frågor för ett prov.',
    );
    expect(screen.getByRole('button', { name: 'Starta ett helt prov' })).toBeDisabled();
  });
});

describe('the start of an exam (S11, SWR-APP-246)', () => {
  const sheet = () => within(screen.getByTestId('exam-sheet'));

  /** What the open sheet says about the exam. */
  function facts(): string[] {
    return sheet()
      .getAllByLabelText(/^(Frågor|För godkänt|Tid), /u)
      .map((fact) => String(fact.props.accessibilityLabel));
  }

  it('TC-APP-202 is the same sheet from Prov, Övning, Home and Din plan, and remembers the time', async () => {
    answerMost();
    learnerAnswers.set({ level: 'soon' });

    // From Prov, where the learner chooses the first extended time.
    await openProv();
    await press('Starta ett helt prov');
    expect(sheet().getByRole('header', { name: 'Ett helt prov' })).toBeOnTheScreen();
    expect(screen.getByTestId('exam-sheet-why')).toHaveTextContent(
      'Som det riktiga provet. Frågor från alla tre områden.',
    );
    expect(facts()).toEqual([
      'Frågor, 12, varav 10 räknas',
      'För godkänt, 8 rätt',
      'Tid, 10 minuter',
    ]);
    expect(screen.getByTestId('exam-sheet-rules')).toHaveTextContent(
      'Rätt och fel ser du när du har lämnat in. Tiden går även om du lämnar appen.',
    );
    expect(sheet().queryAllByRole('radio')).toEqual([]);
    expectAccessible();

    await fireEvent.press(screen.getByTestId('exam-time'));
    expect(
      sheet()
        .getAllByRole('radio')
        .map((option) => String(option.props.accessibilityLabel)),
    ).toEqual([
      '10 minuter, ordinarie provtid',
      '15 minuter, förlängd provtid',
      '18 minuter, förlängd provtid',
    ]);
    expect(sheet().getByRole('radio', { name: '10 minuter, ordinarie provtid' })).toBeChecked();
    expect(
      sheet().getByText('15 och 18 är till för förlängd provtid. Appen minns ditt val.'),
    ).toBeOnTheScreen();
    expectAccessible();
    await press('15 minuter, förlängd provtid', 'radio');
    expect(facts()[2]).toBe('Tid, 15 minuter');

    await fireEvent.press(sheet().getByRole('button', { name: 'Inte nu' }));
    expect(screen.queryByTestId('exam-sheet')).toBeNull();
    expect(screen).toHavePathname('/exam');
    // No exam starts before Starta provet.
    expect(ongoingExam(openStore())).toBeUndefined();
    await screen.unmount();

    for (const [url, button, why] of [
      [
        '/practice',
        'Starta ett helt prov',
        'Som det riktiga provet. Frågor från alla tre områden.',
      ],
      ['/', 'Börja', 'Som det riktiga provet. Felen du gör blir ditt nästa steg i planen.'],
      ['/plan', 'Börja', 'Som det riktiga provet. Felen du gör blir ditt nästa steg i planen.'],
    ] as const) {
      await renderRouter(routes, { initialUrl: url });
      await press(button);
      expect(sheet().getByRole('header', { name: 'Ett helt prov' })).toBeOnTheScreen();
      expect(screen.getByTestId('exam-sheet-why')).toHaveTextContent(why);
      expect(facts()).toEqual([
        'Frågor, 12, varav 10 räknas',
        'För godkänt, 8 rätt',
        'Tid, 15 minuter',
      ]);
      await fireEvent.press(sheet().getByRole('button', { name: 'Inte nu' }));
      expect(screen).toHavePathname(url);
      expect(ongoingExam(openStore())).toBeUndefined();
      await screen.unmount();
    }
  });

  it('starts the exam with the chosen time over the page where it began', async () => {
    await openProv();
    await press('Starta ett helt prov');
    await fireEvent.press(screen.getByTestId('exam-time'));
    await press('18 minuter, förlängd provtid', 'radio');
    await press('Starta provet');

    expect(screen).toHavePathname('/exam/session');
    expect(screen.queryByTestId('exam-sheet')).toBeNull();
    expect(ongoingExam(openStore())).toMatchObject({ timeLimitMinutes: 18, free: false });
  });
});
