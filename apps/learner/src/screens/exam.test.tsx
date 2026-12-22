// Exam simulations through the app's real layout, router and local store,
// with the release of the test package: 12 questions from 3 test areas, of
// which 10 are scored, a pass mark of 8, and 10 minutes, or 15 or 18. The
// system test cases TC-APP-012 and TC-APP-014 to TC-APP-018 check the same on
// a device (WP-038).
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { parseRelease } from '@kortklar/content-schema';
import { answerEvents, ongoingExam, storedExam } from '@kortklar/local-store';
import { router } from 'expo-router';
import { act, fireEvent, renderRouter, screen, within } from 'expo-router/testing-library';
import { Dimensions } from 'react-native';

import RootLayout from '../../app/_layout';
import * as releases from '../content/releases';
import { fontSizes, meaningColours, widestDigit } from '../design/tokens';
import { openStore } from '../store/StoreProvider';
import {
  clearStoredChoices,
  deleteStore,
  setDevelopmentBuild,
  setDeviceLanguage,
} from '../test/device';

import { ExamResultScreen } from './ExamResultScreen';
import { ExamReviewScreen } from './ExamReviewScreen';
import { ExamSessionScreen } from './ExamSessionScreen';
import { ExamStartScreen } from './ExamStartScreen';
import { ProvisionScreen } from './ProvisionScreen';
import { SettingsScreen } from './SettingsScreen';
import { StartScreen } from './StartScreen';

const routes = {
  _layout: RootLayout,
  index: StartScreen,
  settings: SettingsScreen,
  'exam/index': ExamStartScreen,
  'exam/session': ExamSessionScreen,
  'exam/result': ExamResultScreen,
  'exam/review': ExamReviewScreen,
  'practice/provision': ProvisionScreen,
};

const minute = 60_000;
const start = Date.UTC(2026, 11, 11, 9);

const [testRelease] = releases
  .bundledReleases()
  .map(parseRelease)
  .filter((release) => release.package.id === 'test');
if (testRelease === undefined) throw new Error('The development build has no test package.');
const byId = new Map(testRelease.questions.map((question) => [question.id, question]));

/** The correct option and a wrong option of a question of the test package. */
function optionsOf(questionId: string): { right: string; wrong: string } {
  const options = byId.get(questionId)?.options ?? [];
  const right = options.find((option) => option.correct)?.id;
  const wrong = options.find((option) => !option.correct)?.id;
  if (right === undefined || wrong === undefined) throw new Error(`No question ${questionId}.`);
  return { right, wrong };
}

async function press(name: string | RegExp, role: 'button' | 'radio' = 'button') {
  await fireEvent.press(screen.getByRole(role, { name }));
}

/** Lets the given time pass on the device's clock and its timers. */
async function wait(ms: number) {
  await act(async () => {
    await jest.advanceTimersByTimeAsync(ms);
  });
}

/** The question on the screen. */
function shownQuestion(): string {
  const card = screen.getByTestId(/^question-test-q-/);
  return String(card.props.testID).replace(/^question-/, '');
}

/** Answers the question on the screen with its correct or a wrong option. */
async function answer(choice: 'right' | 'wrong'): Promise<string> {
  const questionId = shownQuestion();
  await fireEvent.press(screen.getByTestId(`option-${optionsOf(questionId)[choice]}`));
  return questionId;
}

async function startApp() {
  await renderRouter(routes, { initialUrl: '/' });
}

async function startExam(limit?: RegExp) {
  await startApp();
  await press(/^Prov, /);
  if (limit !== undefined) await press(limit, 'radio');
  await press('Starta provet');
}

/** The time left that the exam screen shows. */
function timeLeft(): string {
  return screen.getByRole('timer').props.accessibilityLabel as string;
}

beforeEach(() => {
  jest.useFakeTimers({ now: start });
  jest.spyOn(releases, 'bundledReleases').mockReturnValue([testRelease]);
  clearStoredChoices();
  deleteStore();
  setDeviceLanguage('sv');
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
  setDevelopmentBuild(true);
});

describe('starting an exam (SWR-APP-012, SWR-APP-022)', () => {
  it('shows the exam format of the package before the start', async () => {
    await startApp();
    await press(/^Prov, /);

    expect(screen.getByRole('header', { name: 'Prov' })).toBeOnTheScreen();
    expect(screen.getByText('Frågor: 12')).toBeOnTheScreen();
    expect(screen.getByText('Frågor som räknas: 10')).toBeOnTheScreen();
    expect(screen.getByText('Rätt svar som krävs för godkänt: 8')).toBeOnTheScreen();
  });

  it('TC-APP-018 offers the normal and both extended time limits, and submits the exam at the chosen one', async () => {
    await startApp();
    await press(/^Prov, /);

    expect(
      screen.getAllByRole('radio').map((option) => String(option.props.accessibilityLabel)),
    ).toEqual([
      '10 minuter, ordinarie provtid',
      '15 minuter, förlängd provtid',
      '18 minuter, förlängd provtid',
    ]);
    expect(screen.getByRole('radio', { name: '10 minuter, ordinarie provtid' })).toBeChecked();

    await press('15 minuter, förlängd provtid', 'radio');
    await press('Starta provet');

    expect(screen.getByRole('timer')).toHaveTextContent('15:00');
    expect(ongoingExam(openStore())?.timeLimitMinutes).toBe(15);

    await wait(15 * minute - 1_000);
    expect(screen.getByRole('timer')).toHaveTextContent('0:01');
    await wait(1_000);

    expect(screen.getByRole('header', { name: 'Underkänt' })).toBeOnTheScreen();
    expect(
      screen.getByText('Tiden tog slut, och provet lämnades in med de svar du hade gett.'),
    ).toBeOnTheScreen();
  });

  it('tells the learner when the package has too few questions for an exam', async () => {
    // The test package with the questions of one test area alone.
    jest.mocked(releases.bundledReleases).mockReturnValue([
      {
        ...testRelease,
        questions: testRelease.questions.filter((question) => question.testArea === 'area-1'),
      },
    ]);
    await startApp();
    await press(/^Prov, /);

    expect(
      screen.getByText('Paketet har ännu inte tillräckligt många frågor för ett prov.'),
    ).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Starta provet' })).toBeNull();
  });
});

describe('during the exam', () => {
  it('TC-APP-012 shows no sign of whether an answer is correct before submission (SWR-APP-015)', async () => {
    await startExam();

    for (let index = 0; index < 12; index += 1) {
      const questionId = await answer(index % 2 === 0 ? 'right' : 'wrong');
      const chosen = storedExam(openStore(), ongoingExam(openStore())?.id ?? '')?.answers[
        questionId
      ];
      expect(
        screen.getByTestId(`option-${chosen ?? ''}-selected`, { includeHiddenElements: true }),
      ).toBeOnTheScreen();
      for (const sign of ['Rätt!', 'Fel', 'Rätt svar', 'Ditt svar', 'Inte besvarad']) {
        expect(screen.queryByText(sign)).toBeNull();
      }
      expect(
        screen.queryByTestId(/^option-.-(correct|incorrect)$/, { includeHiddenElements: true }),
      ).toBeNull();
      if (index < 11) await press('Nästa');
    }
    // No answer event, from which feedback or progress could come, before submission.
    expect(answerEvents(openStore(), 'test')).toEqual([]);
  });

  it('TC-APP-013 shows the time left on every screen of the exam, and counts down every second (SWR-APP-016)', async () => {
    await startExam();
    await wait(55_000);

    // The question, the overview and the confirmation of the submission.
    expect(screen.getByText('Fråga 1 av 12')).toBeOnTheScreen();
    expect(screen.getByRole('timer')).toHaveTextContent('9:05');
    expect(timeLeft()).toBe('9 minuter och 5 sekunder kvar');
    // Each digit sits in a box as wide as the widest digit at the text size of
    // the phone, so that the clock stands still while it counts down (ADR-012).
    const { fontScale } = Dimensions.get('window');
    for (const digit of screen.getAllByTestId('clock-digit')) {
      expect(digit).toHaveStyle({ width: Math.ceil(widestDigit * fontSizes.body * fontScale) });
    }
    await fireEvent.press(screen.getByTestId('open-overview'));
    expect(screen.getByRole('header', { name: 'Översikt' })).toBeOnTheScreen();
    expect(screen.getByRole('timer')).toHaveTextContent('9:05');
    await press('Lämna in provet');
    expect(screen.getByRole('header', { name: 'Vill du lämna in provet?' })).toBeOnTheScreen();
    expect(screen.getByRole('timer')).toHaveTextContent('9:05');

    await wait(1_000);
    expect(screen.getByRole('timer')).toHaveTextContent('9:04');
    await press('Fortsätt provet');
    await fireEvent.press(screen.getByTestId('close-overview'));
    await wait(1_000);
    expect(screen.getByText('Fråga 1 av 12')).toBeOnTheScreen();
    expect(screen.getByRole('timer')).toHaveTextContent('9:03');
    expect(timeLeft()).toBe('9 minuter och 3 sekunder kvar');
  });

  it('TC-APP-016 goes to any question from the overview, and counts a changed answer at submission (SWR-APP-019)', async () => {
    await startExam();
    const first: string[] = [];
    for (let index = 0; index < 5; index += 1) {
      first.push(await answer('right'));
      await press('Nästa');
    }
    await fireEvent.press(screen.getByTestId('open-overview'));
    expect(screen.getByText('Besvarade: 5 av 12')).toBeOnTheScreen();

    await press('Fråga 9, inte besvarad');
    expect(screen.getByText('Fråga 9 av 12')).toBeOnTheScreen();
    const ninth = await answer('right');
    await fireEvent.press(screen.getByTestId('open-overview'));

    for (const number of [1, 2, 3, 4, 5, 9]) {
      expect(
        screen.getByRole('button', { name: `Fråga ${String(number)}, besvarad` }),
      ).toBeTruthy();
    }
    for (const number of [6, 7, 8, 10, 11, 12]) {
      expect(
        screen.getByRole('button', { name: `Fråga ${String(number)}, inte besvarad` }),
      ).toBeTruthy();
    }

    await press('Fråga 2, besvarad');
    expect(screen.getByText('Fråga 2 av 12')).toBeOnTheScreen();
    const second = await answer('wrong');
    expect(second).toBe(first[1]);

    await fireEvent.press(screen.getByTestId('open-overview'));
    await press('Lämna in provet');
    expect(screen.getByText('Obesvarade frågor: 6')).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId('confirm-submit'));

    const events = answerEvents(openStore(), 'test');
    expect(events).toHaveLength(6);
    expect(events.find((event) => event.questionId === second)).toMatchObject({
      answer: optionsOf(second).wrong,
      correct: false,
    });
    expect(events.find((event) => event.questionId === ninth)?.correct).toBe(true);
  });

  it("keeps the learner in the exam: the system's back action goes between a question and the overview", async () => {
    await startExam();

    await act(() => {
      router.back();
    });
    expect(screen.getByRole('header', { name: 'Översikt' })).toBeOnTheScreen();
    await act(() => {
      router.back();
    });
    expect(screen.getByText('Fråga 1 av 12')).toBeOnTheScreen();
    expect(ongoingExam(openStore())).toBeDefined();

    await fireEvent.press(screen.getByTestId('open-overview'));
    await press('Lämna in provet');
    await press('Fortsätt provet');
    expect(screen.getByRole('button', { name: 'Lämna in provet' })).toBeOnTheScreen();
    await press('Lämna in provet');
    await fireEvent.press(screen.getByTestId('confirm-submit'));
    expect(screen.getByRole('header', { name: 'Underkänt' })).toBeOnTheScreen();

    await act(() => {
      router.back();
    });
    expect(screen.getByTestId('door-exam')).toBeOnTheScreen();
  });
});

describe('an exam across restarts of the app (SWR-APP-017, SWR-APP-018)', () => {
  it('TC-APP-015 continues an exam after a restart with its answers and the time left', async () => {
    await startExam();
    const answered: string[] = [];
    for (let index = 0; index < 5; index += 1) {
      answered.push(await answer('right'));
      await press('Nästa');
    }
    await wait(2 * minute);

    // The app is force-stopped, and started again a minute later.
    await screen.unmount();
    jest.setSystemTime(start + 3 * minute);
    await startApp();

    expect(screen.getByText('Fråga 6 av 12')).toBeOnTheScreen();
    expect(screen.getByRole('timer')).toHaveTextContent('7:00');
    await fireEvent.press(screen.getByTestId('open-overview'));
    expect(screen.getByText('Besvarade: 5 av 12')).toBeOnTheScreen();
    expect(Object.keys(ongoingExam(openStore())?.answers ?? {}).sort()).toEqual(
      [...answered].sort(),
    );
  });

  it('TC-APP-014 submits an exam whose time ran out while the app was closed, with its answers, and shows the result', async () => {
    await startExam();
    const answered = [await answer('right')];
    await press('Nästa');
    answered.push(await answer('right'));
    await press('Nästa');
    answered.push(await answer('wrong'));

    await screen.unmount();
    jest.setSystemTime(start + 25 * minute);
    await startApp();

    expect(screen.getByRole('header', { name: 'Underkänt' })).toBeOnTheScreen();
    expect(
      screen.getByText('Tiden tog slut, och provet lämnades in med de svar du hade gett.'),
    ).toBeOnTheScreen();
    const events = answerEvents(openStore(), 'test');
    expect(events.map((event) => event.questionId)).toEqual(answered);
    expect(events.every((event) => event.answeredAt >= start + 10 * minute)).toBe(true);
    expect(ongoingExam(openStore())).toBeUndefined();
  });
});

describe('after the exam (SWR-APP-020, SWR-APP-021)', () => {
  it('TC-APP-017 shows pass or fail, the score with the pass mark, the share per test area, and every question in the review', async () => {
    await startExam();
    const shown: { id: string; choice: 'right' | 'wrong' | 'none' }[] = [];
    for (let index = 0; index < 12; index += 1) {
      const choice = index < 2 ? 'wrong' : index === 2 ? 'none' : 'right';
      shown.push({ id: choice === 'none' ? shownQuestion() : await answer(choice), choice });
      if (index < 11) await press('Nästa');
    }
    const examId = ongoingExam(openStore())?.id ?? '';
    const [row] = openStore().getAllSync<{ scored: string }>(
      'SELECT scored FROM exams WHERE id = ?',
      [examId],
    );
    const scored = new Set(JSON.parse(row?.scored ?? '[]') as string[]);
    const correctScored = shown.filter(
      (item) => item.choice === 'right' && scored.has(item.id),
    ).length;

    await fireEvent.press(screen.getByTestId('open-overview'));
    await press('Lämna in provet');
    expect(screen.getByText('Obesvarade frågor: 1')).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId('confirm-submit'));

    expect(
      screen.getByRole('header', { name: correctScored >= 8 ? 'Godkänt' : 'Underkänt' }),
    ).toBeOnTheScreen();
    expect(screen.getByTestId('exam-score')).toHaveTextContent(
      `Rätt svar bland frågorna som räknas: ${String(correctScored)} av 10`,
    );
    expect(screen.getByText('Rätt svar som krävs för godkänt: 8')).toBeOnTheScreen();
    for (const area of ['area-1', 'area-2', 'area-3']) {
      const correct = shown.filter(
        (item) => item.choice === 'right' && byId.get(item.id)?.testArea === area,
      ).length;
      const percent = Math.round((100 * correct) / 4);
      expect(screen.getByTestId(`area-${area}`)).toHaveTextContent(
        `Testområde ${area.slice(-1)}${String(correct)} av 4 rätt (${String(percent)} %)`,
      );
    }

    await press('Gå igenom provet');
    // A wrong answer: the learner's answer, the correct answer and the explanation.
    expect(screen.getByText('Fråga 1 av 12')).toBeOnTheScreen();
    expect(screen.getByTestId(`question-${shown[0]?.id ?? ''}`)).toBeOnTheScreen();
    expect(screen.getByRole('header', { name: 'Fel' })).toBeOnTheScreen();
    expect(screen.getByText('Ditt svar')).toBeOnTheScreen();
    expect(screen.getByText('Rätt svar')).toBeOnTheScreen();
    expect(screen.getByText('Förklaring')).toBeOnTheScreen();
    for (const option of screen.getAllByRole('radio')) expect(option).toBeDisabled();

    // A question left without an answer: the correct answer and its explanation.
    await press('Nästa');
    await press('Nästa');
    expect(screen.getByText('Fråga 3 av 12')).toBeOnTheScreen();
    expect(screen.getByRole('header', { name: 'Inte besvarad' })).toBeOnTheScreen();
    expect(screen.getByText('Rätt svar')).toBeOnTheScreen();
    expect(screen.queryByText('Ditt svar')).toBeNull();

    // A right answer, and the last question.
    for (let index = 3; index < 12; index += 1) await press('Nästa');
    expect(screen.getByText('Fråga 12 av 12')).toBeOnTheScreen();
    expect(screen.getByRole('header', { name: 'Rätt!' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Nästa' })).toBeDisabled();

    await press('Tillbaka');
    await press('Klar');
    expect(screen.getByTestId('door-exam')).toBeOnTheScreen();
  });
});

describe('the result against the pass mark (SWR-APP-212, D-173)', () => {
  it('TC-APP-168 colours the share of each test area against the pass mark, which it marks on the bar and says in words', async () => {
    await startExam();
    // Two of the four questions of Testområde 1 wrong, and every other question right.
    let wrongInFirst = 0;
    for (let index = 0; index < 12; index += 1) {
      const wrong = byId.get(shownQuestion())?.testArea === 'area-1' && wrongInFirst < 2;
      if (wrong) wrongInFirst += 1;
      await answer(wrong ? 'wrong' : 'right');
      if (index < 11) await press('Nästa');
    }
    await fireEvent.press(screen.getByTestId('open-overview'));
    await press('Lämna in provet');
    await fireEvent.press(screen.getByTestId('confirm-submit'));

    expect(screen.getByTestId('pass-line-exam')).toHaveTextContent(
      'Strecket visar gränsen för godkänt: 80 % rätt.',
    );
    for (const [area, words, meaning, percent] of [
      ['area-1', '2 av 4 rätt (50 %)', 'gap', '50%'],
      ['area-2', '4 av 4 rätt (100 %)', 'good', '100%'],
    ] as const) {
      const row = within(screen.getByTestId(`area-${area}`));
      const part = (testID: string) => row.getByTestId(testID, { includeHiddenElements: true });
      expect(row.getByText(words)).toBeOnTheScreen();
      expect(part('area-bar-fill')).toHaveStyle({
        backgroundColor: meaningColours[meaning].mark,
        width: percent,
      });
      expect(part('area-bar-pass')).toHaveStyle({ start: '80%' });
      // Screen readers hear the share and the pass mark in words, and skip the bar.
      expect(part('area-bar')).toHaveProp('accessibilityElementsHidden', true);
    }
  });
});

describe('the exam in Arabic (SWR-APP-060)', () => {
  it('lays out the exam from right to left, with the arrow back to the question mirrored', async () => {
    setDeviceLanguage('ar', 'rtl');
    await startApp();
    await fireEvent.press(screen.getByTestId('door-exam'));
    expect(screen.getByTestId('screen')).toHaveStyle({ direction: 'rtl' });

    await fireEvent.press(screen.getByTestId('start-exam'));
    expect(screen.getByTestId('screen')).toHaveStyle({ direction: 'rtl' });
    expect(screen.getByRole('timer')).toHaveTextContent('10:00');
    // The clock reads from left to right in Arabic too.
    expect(screen.getByTestId('clock')).toHaveStyle({ direction: 'ltr' });
    await fireEvent.press(screen.getByTestId('open-overview'));
    expect(screen.getByTestId('close-overview-icon', { includeHiddenElements: true })).toHaveStyle({
      transform: [{ scaleX: -1 }],
    });
  });
});

describe("the development build's choice of package", () => {
  it('studies the preview of the drafts first, and the test package once the PO chooses it in the settings', async () => {
    jest.mocked(releases.bundledReleases).mockRestore();
    await startApp();
    await fireEvent.press(screen.getByTestId('settings'));

    expect(screen.getByRole('header', { name: 'Paket' })).toBeOnTheScreen();
    expect(screen.getByRole('radio', { name: 'Förhandsvisning av B-utkasten' })).toBeChecked();
    await press('Testpaketet', 'radio');
    expect(screen.getByRole('radio', { name: 'Testpaketet' })).toBeChecked();

    await press('Tillbaka');
    await press(/^Prov, /);
    expect(screen.getByText('Frågor: 12')).toBeOnTheScreen();

    // The choice stays when the app starts again.
    await screen.unmount();
    await startApp();
    await press(/^Prov, /);
    expect(screen.getByText('Frågor: 12')).toBeOnTheScreen();
  });

  it('offers no choice in a production build, which ignores a choice made before', async () => {
    jest.mocked(releases.bundledReleases).mockRestore();
    await startApp();
    await fireEvent.press(screen.getByTestId('settings'));
    await press('Testpaketet', 'radio');

    // The same device starts a production build, which keeps the store.
    await screen.unmount();
    setDevelopmentBuild(false);
    await startApp();
    await fireEvent.press(screen.getByTestId('settings'));
    expect(screen.queryByRole('header', { name: 'Paket' })).toBeNull();
    await press('Tillbaka');
    await press(/^Prov, /);
    // The exam of car B, from the preview of its drafts, and not the test package's.
    expect(screen.getByText('Frågor: 70')).toBeOnTheScreen();
  });
});
