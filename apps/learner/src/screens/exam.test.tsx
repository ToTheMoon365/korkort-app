// Exam simulations through the app's real layout, router and local store,
// with the release of the test package: 12 questions from 3 test areas, of
// which 10 are scored, a pass mark of 8, and 10 minutes, or 15 or 18. The
// system test cases TC-APP-012 and TC-APP-014 to TC-APP-018 check the same on
// a device (WP-038). The page of Prov and the start of an exam have their
// tests in examPage.test.tsx.
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { parseRelease } from '@kortklar/content-schema';
import { answerEvents, ongoingExam, storedExam } from '@kortklar/local-store';
import { router } from 'expo-router';
import { act, fireEvent, renderRouter, screen, within } from 'expo-router/testing-library';
import { Dimensions, StyleSheet, type ViewStyle } from 'react-native';

import RootLayout from '../../app/_layout';
import * as releases from '../content/releases';
import { fitOf } from '../design/fit';
import { colours, meaningColours, widestDigit } from '../design/tokens';
import { openStore } from '../store/StoreProvider';
import { contrast } from '../test/contrast';
import {
  clearStoredChoices,
  deleteStore,
  setDevelopmentBuild,
  setDeviceLanguage,
} from '../test/device';

import { ExamResultScreen } from './ExamResultScreen';
import { ExamReviewScreen } from './ExamReviewScreen';
import { ExamSessionScreen } from './ExamSessionScreen';
import { ExamScreen } from './ExamScreen';
import { ImageScreen } from './ImageScreen';
import { PracticeScreen } from './PracticeScreen';
import { ProvisionScreen } from './ProvisionScreen';
import { SettingsScreen } from './SettingsScreen';
import { StartScreen } from './StartScreen';

const routes = {
  _layout: RootLayout,
  index: StartScreen,
  settings: SettingsScreen,
  image: ImageScreen,
  'exam/index': ExamScreen,
  'exam/session': ExamSessionScreen,
  'exam/result': ExamResultScreen,
  'exam/review': ExamReviewScreen,
  'practice/index': PracticeScreen,
  'practice/provision': ProvisionScreen,
};

/** What the result says under the word when the time ran out. */
const timeRanOut = 'Tiden tog slut. Provet lämnades in med dina svar.';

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

/**
 * Starts the app again at the time `at` with an exam that was in progress, and
 * takes the main way of the popup that comes: to the exam, or to its result.
 */
async function reopen(at: number) {
  await screen.unmount();
  jest.setSystemTime(at);
  await startApp();
  // The app submits an exam whose time is over at once. The popup then comes
  // after half a second, and takes no tap in its first half second.
  await wait(0);
  await wait(500);
  await wait(500);
  await fireEvent.press(screen.getByTestId('left-exam-go'));
}

/** Starts an exam on Prov, with the time of the package or another one. */
async function startExam(limit?: string) {
  await startApp();
  await press(/^Prov, /);
  await press('Starta ett helt prov');
  if (limit !== undefined) {
    await fireEvent.press(screen.getByTestId('exam-time'));
    await press(limit, 'radio');
  }
  await press('Starta provet');
}

/** Answers all 12 questions, the ones with the given numbers wrong or not at all, and stands on the last. */
async function answerAll({ wrong = [], none = [] }: { wrong?: number[]; none?: number[] } = {}) {
  const ids: string[] = [];
  for (let number = 1; number <= 12; number += 1) {
    ids.push(
      none.includes(number)
        ? shownQuestion()
        : await answer(wrong.includes(number) ? 'wrong' : 'right'),
    );
    if (number < 12) await press(none.includes(number) ? 'Hoppa över' : 'Nästa');
  }
  return ids;
}

/** Opens the overview from the question on the screen: with its round tool, or with the button of the last question. */
async function openOverview() {
  await fireEvent.press(screen.queryByTestId('open-overview') ?? screen.getByTestId('next'));
}

/** Submits the exam from the question on the screen. */
async function submit() {
  await openOverview();
  await press('Lämna in provet');
  await fireEvent.press(screen.getByTestId('confirm-submit'));
}

/** The clock of the exam, and the time left as a screen reader reads it. */
const clock = () => screen.getByTestId('clock');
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

describe('the time of an exam (SWR-APP-022)', () => {
  it('TC-APP-018 submits the exam at the chosen extended time limit, and starts the next one from the same choice', async () => {
    await startExam('15 minuter, förlängd provtid');

    expect(clock()).toHaveTextContent('15:00');
    expect(ongoingExam(openStore())?.timeLimitMinutes).toBe(15);

    await wait(15 * minute - 1_000);
    expect(clock()).toHaveTextContent('0:01');
    await wait(1_000);

    expect(screen.getByRole('header', { name: 'Underkänd' })).toBeOnTheScreen();
    expect(screen.getByText(timeRanOut)).toBeOnTheScreen();

    await press('Klar');
    await press('Starta ett helt prov');
    expect(screen.getByTestId('exam-time')).toHaveAccessibleName('Tid, 15 minuter');
  });
});

describe('during the exam', () => {
  it('TC-APP-012 TC-APP-209 shows no sign of whether an answer is correct before submission (SWR-APP-015), and has neither Spara nor Rapportera fel', async () => {
    await startExam();

    for (let index = 0; index < 12; index += 1) {
      const questionId = await answer(index % 2 === 0 ? 'right' : 'wrong');
      const chosen = storedExam(openStore(), ongoingExam(openStore())?.id ?? '')?.answers[
        questionId
      ];
      expect(
        screen.getByTestId(`option-${chosen ?? ''}-chosen`, { includeHiddenElements: true }),
      ).toBeOnTheScreen();
      for (const sign of ['Helt rätt!', 'Inte riktigt', 'Rätt svar', 'Ditt svar', 'Inget svar']) {
        expect(screen.queryByText(sign)).toBeNull();
      }
      expect(
        screen.queryByTestId(/^option-.-(right|wrong|closed)$/, { includeHiddenElements: true }),
      ).toBeNull();
      expect(screen.queryByTestId('save-question')).toBeNull();
      expect(screen.queryByRole('button', { name: 'Rapportera fel' })).toBeNull();
      if (index < 11) await press('Nästa');
    }
    // No answer event, from which feedback or progress could come, before submission.
    expect(answerEvents(openStore(), 'test')).toEqual([]);
  });

  it('TC-APP-013 shows the time left on every screen of the exam, and counts down every second (SWR-APP-016)', async () => {
    await startExam();
    await wait(55_000);

    // The question, the overview and the confirmation of the submission.
    expect(screen.getByRole('header', { name: 'Fråga 1 av 12' })).toBeOnTheScreen();
    expect(clock()).toHaveTextContent('9:05');
    expect(screen.getByRole('timer')).toHaveTextContent('9:05');
    expect(timeLeft()).toBe('9 minuter och 5 sekunder kvar');
    // Each digit sits in a box as wide as the widest digit at the text size of
    // the phone, so that the clock stands still while it counts down (ADR-012).
    const { fontScale, width, height } = Dimensions.get('window');
    const digit = Math.ceil(widestDigit * 28 * fitOf(width, height) * fontScale);
    for (const box of screen.getAllByTestId('clock-digit'))
      expect(box).toHaveStyle({ width: digit });
    await openOverview();
    expect(screen.getByRole('header', { name: 'Översikt' })).toBeOnTheScreen();
    expect(clock()).toHaveTextContent('9:05');
    await press('Lämna in provet');
    expect(screen.getByRole('header', { name: 'Vill du lämna in provet?' })).toBeOnTheScreen();
    expect(clock()).toHaveTextContent('9:05');
    expect(screen.getByTestId('submit-sheet-text')).toHaveTextContent(
      '12 frågor saknar svar och räknas som fel. Du har 9 minuter kvar.',
    );

    await wait(1_000);
    expect(clock()).toHaveTextContent('9:04');
    await press('Fortsätt provet');
    await press('Tillbaka');
    await wait(1_000);
    expect(screen.getByRole('header', { name: 'Fråga 1 av 12' })).toBeOnTheScreen();
    expect(clock()).toHaveTextContent('9:03');
    expect(timeLeft()).toBe('9 minuter och 3 sekunder kvar');
  });

  it('TC-APP-206 warms the clock up more and more as the time runs out, on a question and on the overview (SWR-APP-250)', async () => {
    /** The colour of the digits and the length of the lines beside them, on the ground of the clock. */
    const look = () => {
      const [digit] = screen.getAllByTestId('clock-digit');
      const styleOf = (part: { props: object } | undefined) =>
        StyleSheet.flatten((part?.props as { style?: ViewStyle & { color?: string } }).style);
      return {
        ink: styleOf(digit)?.color,
        ground: styleOf(screen.getByRole('timer'))?.backgroundColor,
        lines: (['left', 'right'] as const).map(
          (side) =>
            styleOf(screen.getByTestId(`clock-line-${side}`, { includeHiddenElements: true }))
              ?.width,
        ),
      };
    };
    const { gap, wrong } = meaningColours;
    // An exam of 10 minutes stands in black on white until 3 minutes are left.
    await startExam();
    expect(look()).toEqual({ ink: colours.text, ground: colours.surface, lines: ['100%', '100%'] });
    await wait(7 * minute);
    expect(clock()).toHaveTextContent('3:00');
    expect(look()).toEqual({ ink: colours.text, ground: colours.surface, lines: ['30%', '30%'] });

    // Then each second changes it a little, up to orange when a tenth is left.
    const seen = new Set([look().ink]);
    for (const left of ['2:30', '2:00', '1:30']) {
      await wait(minute / 2);
      expect(clock()).toHaveTextContent(left);
      seen.add(look().ink);
    }
    expect(seen.size).toBe(4);
    await wait(minute / 2);
    expect(clock()).toHaveTextContent('1:00');
    expect(look()).toMatchObject({ ground: gap.ground, lines: ['10%', '10%'] });
    expect(timeLeft()).toBe('1 minut och 0 sekunder kvar');

    // The overview shows the same clock, which is almost red at the end.
    const orange = look();
    await openOverview();
    expect(look()).toEqual(orange);
    await wait(minute - 1_000);
    expect(clock()).toHaveTextContent('0:01');
    expect(look().ground).not.toBe(gap.ground);
    expect(contrast(look().ink ?? '', wrong.ink)).toBeLessThan(1.1);
  });

  it('TC-APP-016 goes to any question from the overview, and counts a changed answer at submission (SWR-APP-019)', async () => {
    await startExam();
    const first: string[] = [];
    for (let index = 0; index < 5; index += 1) {
      first.push(await answer('right'));
      await press('Nästa');
    }
    await openOverview();
    expect(screen.getByTestId('answered-count')).toHaveTextContent('5 av 12 besvarade');
    expect(screen.getByTestId('overview-text')).toHaveTextContent(
      '7 frågor saknar svar. Tryck på en fråga för att gå till den.',
    );
    // A ring shows the question that the learner came from.
    expect(screen.getByTestId('sheet-6-current')).toBeOnTheScreen();

    await press('Fråga 9, inte besvarad');
    expect(screen.getByRole('header', { name: 'Fråga 9 av 12' })).toBeOnTheScreen();
    const ninth = await answer('right');
    await openOverview();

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
    expect(screen.getByRole('header', { name: 'Fråga 2 av 12' })).toBeOnTheScreen();
    const second = await answer('wrong');
    expect(second).toBe(first[1]);

    await submit();

    const events = answerEvents(openStore(), 'test');
    expect(events).toHaveLength(6);
    expect(events.find((event) => event.questionId === second)).toMatchObject({
      answer: optionsOf(second).wrong,
      correct: false,
    });
    expect(events.find((event) => event.questionId === ninth)?.correct).toBe(true);
  });

  it('TC-APP-203 marks questions, keeps the marks through a restart and shows them in the overview (SWR-APP-247)', async () => {
    const mark = () => screen.getByRole('togglebutton', { name: 'Markera frågan' });
    const isMarked = () => (mark().props.accessibilityState as { checked: boolean }).checked;
    const note = () => screen.queryByTestId('mark-note', { includeHiddenElements: true });
    await startExam();
    expect(isMarked()).toBe(false);
    await fireEvent.press(mark());
    expect(isMarked()).toBe(true);
    expect(note()).toHaveTextContent('Markerad, finns i översikten');
    await wait(2_000);
    expect(note()).toBeNull();

    await press('Hoppa över');
    await press('Hoppa över');
    await fireEvent.press(mark());
    await press('Föregående');
    await press('Föregående');
    expect(screen.getByRole('button', { name: 'Föregående' })).toBeDisabled();
    await fireEvent.press(mark());
    expect(isMarked()).toBe(false);
    expect(note()).toHaveTextContent('Inte markerad längre');

    await reopen(Date.now());

    await openOverview();
    expect(screen.getAllByRole('button', { name: /, markerad$/u })).toHaveLength(1);
    expect(screen.getByTestId('overview-text')).toHaveTextContent(
      '12 frågor saknar svar, och 1 är markerad. Tryck på en fråga för att gå till den.',
    );
    await press('Fråga 3, inte besvarad, markerad');
    expect(isMarked()).toBe(true);

    // A mark changes neither the answer nor the score.
    const id = ongoingExam(openStore())?.id ?? '';
    await answer('right');
    await submit();
    expect(answerEvents(openStore(), 'test')).toHaveLength(1);
    expect(storedExam(openStore(), id)?.marked).toEqual([]);
  });

  it('TC-APP-204 leads to the questions left, and then to the submission (SWR-APP-248)', async () => {
    await startExam();
    for (let number = 1; number <= 12; number += 1) {
      const skipped = number === 2 || number === 5;
      if (!skipped) await answer('right');
      if (number < 12) await press(skipped ? 'Hoppa över' : 'Nästa');
    }

    // The last question leads to the overview.
    await press('Till översikten');
    expect(screen.getByRole('button', { name: 'Lämna in provet' })).toBeOnTheScreen();
    await press('Svara på de 2 som är kvar');
    expect(screen.getByRole('header', { name: 'Fråga 2 av 12' })).toBeOnTheScreen();
    await answer('right');
    await openOverview();
    await press('Svara på den som är kvar');
    expect(screen.getByRole('header', { name: 'Fråga 5 av 12' })).toBeOnTheScreen();
    await answer('right');
    await openOverview();

    expect(screen.getByTestId('overview-text')).toHaveTextContent(
      'Alla frågor har ett svar. Tryck på en fråga för att gå till den.',
    );
    expect(screen.queryByTestId('answer-left')).toBeNull();
    await press('Lämna in provet');
    expect(screen.getByTestId('submit-sheet-text')).toHaveTextContent(
      'Du har svarat på alla frågor. Du har 10 minuter kvar.',
    );
  });

  it('TC-APP-205 ends the exam without a result, as practice, after a sheet that says so (SWR-APP-249)', async () => {
    await startExam();
    await answer('right');
    await press('Nästa');
    const wrong = await answer('wrong');
    await press('Nästa');
    const third = await answer('right');
    await wait(30_000);

    await press('Avsluta provet');
    const sheet = within(screen.getByTestId('leave-sheet'));
    expect(sheet.getByRole('header', { name: 'Vill du avsluta provet?' })).toBeOnTheScreen();
    expect(
      sheet.getByText(
        'Du får inget resultat. Dina svar räknas som övning. Felen hamnar i Dina fel.',
      ),
    ).toBeOnTheScreen();
    await press('Fortsätt provet');
    expect(screen.queryByTestId('leave-sheet')).toBeNull();
    expect(shownQuestion()).toBe(third);
    expect(
      screen.getByTestId(`option-${optionsOf(third).right}-chosen`, {
        includeHiddenElements: true,
      }),
    ).toBeOnTheScreen();
    expect(clock()).toHaveTextContent('9:30');

    await press('Avsluta provet');
    await press('Avsluta utan resultat');

    // Back on Prov, where the exam began, as if there had been none.
    expect(screen).toHavePathname('/exam');
    expect(ongoingExam(openStore())).toBeUndefined();
    expect(screen.queryByTestId('exam-list')).toBeNull();
    expect(screen.getByTestId('exam-card')).toHaveAccessibleName(/^Börja här: Ditt första prov\./u);
    const events = answerEvents(openStore(), 'test');
    expect(events).toHaveLength(3);
    expect(events.filter((event) => !event.correct).map((event) => event.questionId)).toEqual([
      wrong,
    ]);
    expect(
      openStore().getAllSync('SELECT DISTINCT activity FROM study_time ORDER BY activity', []),
    ).toEqual([{ activity: 'practice' }]);
    await act(() => {
      router.push('/practice');
    });
    expect(screen.getByRole('button', { name: /^Dina fel, 1 fråga/u })).toBeOnTheScreen();
  });

  it('TC-APP-213 has one way to the overview on every question, and holds the overview ready beside it (SWR-APP-019)', async () => {
    const ways = () => screen.getAllByRole('button', { name: /översikt/iu });
    const ready = { includeHiddenElements: true };
    await startExam();
    expect(screen.getByRole('button', { name: 'Föregående' })).toBeDisabled();
    expect(ways()).toHaveLength(1);

    // The overview stands ready before the tap, out of reach of screen readers.
    expect(screen.queryByTestId('answer-sheet-legend', ready)).toBeNull();
    await wait(1_000);
    expect(screen.getByTestId('answer-sheet-legend', ready)).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Fråga 1, inte besvarad' })).toBeNull();

    // One clock stands over both, and a screen reader reaches only the one that shows.
    await press('Översikt');
    expect(screen.getByRole('header', { name: 'Översikt' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Fråga 1, inte besvarad' })).toBeOnTheScreen();
    expect(screen.queryAllByRole('radio')).toHaveLength(0);
    expect(screen.getAllByTestId('clock', ready)).toHaveLength(1);
    await press('Tillbaka');

    for (let number = 1; number < 12; number += 1) {
      expect(ways()).toHaveLength(1);
      await press('Hoppa över');
    }
    // On the last question, the button at the bottom is the way.
    expect(screen.getByRole('header', { name: 'Fråga 12 av 12' })).toBeOnTheScreen();
    expect(screen.queryByTestId('open-overview')).toBeNull();
    expect(ways()).toHaveLength(1);
    await press('Till översikten');
    expect(screen.getByRole('header', { name: 'Översikt' })).toBeOnTheScreen();
    expect(screen.getByTestId('sheet-12-current')).toBeOnTheScreen();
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
    expect(screen.getByRole('header', { name: 'Fråga 1 av 12' })).toBeOnTheScreen();
    expect(ongoingExam(openStore())).toBeDefined();

    await openOverview();
    await press('Lämna in provet');
    await press('Fortsätt provet');
    expect(screen.queryByTestId('submit-sheet')).toBeNull();
    expect(screen.getByRole('button', { name: 'Lämna in provet' })).toBeOnTheScreen();
    await press('Lämna in provet');
    await fireEvent.press(screen.getByTestId('confirm-submit'));
    expect(screen.getByRole('header', { name: 'Underkänd' })).toBeOnTheScreen();

    // The result came in place of the exam.
    await act(() => {
      router.back();
    });
    expect(screen).toHavePathname('/exam');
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
    await reopen(start + 3 * minute);

    expect(screen.getByRole('header', { name: 'Fråga 6 av 12' })).toBeOnTheScreen();
    expect(clock()).toHaveTextContent('6:59');
    await openOverview();
    expect(screen.getByTestId('answered-count')).toHaveTextContent('5 av 12 besvarade');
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

    await reopen(start + 25 * minute);

    expect(screen.getByRole('header', { name: 'Underkänd' })).toBeOnTheScreen();
    expect(screen.getByText(timeRanOut)).toBeOnTheScreen();
    const events = answerEvents(openStore(), 'test');
    expect(events.map((event) => event.questionId)).toEqual(answered);
    expect(events.every((event) => event.answeredAt >= start + 10 * minute)).toBe(true);
    expect(ongoingExam(openStore())).toBeUndefined();
  });

  it('TC-APP-014 shows the result when the time runs out over the picture of a question, from which Klar leaves the exam', async () => {
    await startExam();
    await act(() => {
      router.push({ pathname: '/image', params: { package: 'test', question: shownQuestion() } });
    });
    expect(screen).toHavePathname('/image');

    await wait(10 * minute);
    expect(screen).toHavePathname('/exam/result');
    await press('Klar');
    expect(screen).toHavePathname('/exam');
    expect(screen.getByTestId('exam-page')).toBeOnTheScreen();
  });
});

describe('after the exam (SWR-APP-020, SWR-APP-021)', () => {
  it('TC-APP-017 shows pass or fail, the score with the pass mark, the share per test area, and every question in the review', async () => {
    await startExam();
    const ids = await answerAll({ wrong: [1, 2], none: [3] });
    const examId = ongoingExam(openStore())?.id ?? '';
    await submit();

    const [row] = openStore().getAllSync<{ scored: string }>(
      'SELECT scored FROM exams WHERE id = ?',
      [examId],
    );
    const scored = new Set(JSON.parse(row?.scored ?? '[]') as string[]);
    const correct = ids.slice(3).filter((id) => scored.has(id)).length;
    const passed = correct >= 8;
    expect(
      screen.getByRole('header', { name: passed ? 'Godkänd' : 'Underkänd' }),
    ).toBeOnTheScreen();
    expect(screen.getByTestId('exam-result-card')).toHaveAccessibleName(
      `Ditt resultat: ${String(correct)} av 10 rätt. Godkänt är 8 rätt. Du var klar på 1 av 10 minuter.`,
    );
    for (const area of ['area-1', 'area-2', 'area-3']) {
      const right = ids.slice(3).filter((id) => byId.get(id)?.testArea === area).length;
      expect(screen.getByTestId(`exam-area-${area}`)).toHaveAccessibleName(
        `Testområde ${area.slice(-1)}: ${String((100 * right) / 4)} % rätt. Godkänt är 80 %.`,
      );
    }

    // Every question from the corrected answer sheet: a wrong answer with the
    // learner's answer, the right one and the explanation.
    await press(/^Alla frågor, /);
    expect(screen.getByRole('header', { name: '2 fel, 1 utan svar' })).toBeOnTheScreen();
    await press('Fråga 1, fel');
    expect(screen.getByRole('header', { name: 'Fråga 1 av 12' })).toHaveTextContent('Fråga 1');
    // It opened from the overview, and Back leads there.
    expect(screen.queryByTestId('open-overview')).toBeNull();
    expect(shownQuestion()).toBe(ids[0]);
    expect(screen.getByRole('header', { name: 'Inte riktigt' })).toBeOnTheScreen();
    expect(screen.getByText('Ditt svar')).toBeOnTheScreen();
    expect(screen.getByText('Rätt svar')).toBeOnTheScreen();
    const explanationOf = (id: string, option: string) =>
      byId.get(id)?.options.find((candidate) => candidate.id === option)?.explanation?.sv ?? '';
    expect(screen.getByTestId('practice-explanation')).toHaveTextContent(
      explanationOf(ids[0] ?? '', optionsOf(ids[0] ?? '').wrong),
    );
    for (const option of screen.getAllByRole('radio')) expect(option).toBeDisabled();

    // A question left without an answer: the right answer and its explanation.
    await press('Nästa');
    await press('Nästa');
    expect(shownQuestion()).toBe(ids[2]);
    expect(screen.getByRole('header', { name: 'Inget svar' })).toBeOnTheScreen();
    expect(screen.getByText('Rätt svar')).toBeOnTheScreen();
    expect(screen.queryByText('Ditt svar')).toBeNull();
    expect(screen.getByTestId('practice-explanation')).toHaveTextContent(
      explanationOf(ids[2] ?? '', optionsOf(ids[2] ?? '').right),
    );

    // Right answers up to the last question, whose button goes back to the overview.
    for (let index = 3; index < 12; index += 1) {
      await press('Nästa');
      expect(shownQuestion()).toBe(ids[index]);
      expect(screen.getByRole('header', { name: 'Rätt' })).toBeOnTheScreen();
    }
    await press('Klar');
    expect(screen.getByRole('header', { name: '2 fel, 1 utan svar' })).toBeOnTheScreen();
    expect(screen.getByTestId('sheet-12-current')).toBeOnTheScreen();
    await press('Tillbaka');

    // Klar on the result goes back to where the exam began.
    expect(screen).toHavePathname('/exam/result');
    await press('Klar');
    expect(screen).toHavePathname('/exam');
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
    await submit();

    const card = within(screen.getByTestId('exam-areas'));
    expect(card.getByText('Godkänt 80 %')).toBeOnTheScreen();
    expect(card.getByLabelText('Strecket visar godkänt: 80 % rätt.')).toBeOnTheScreen();
    // The weakest area first, and then those that are alike in the order of the package.
    expect(
      card
        .getAllByTestId(/^exam-area-area-/u)
        .map((area) => area.props.accessibilityLabel as string),
    ).toEqual([
      'Testområde 1: 50 % rätt. Godkänt är 80 %.',
      'Testområde 2: 100 % rätt. Godkänt är 80 %.',
      'Testområde 3: 100 % rätt. Godkänt är 80 %.',
    ]);
    for (const [area, meaning, percent] of [
      ['area-1', 'gap', '50%'],
      ['area-2', 'good', '100%'],
    ] as const) {
      const part = (name: string) =>
        screen.getByTestId(`exam-area-bar-${area}${name}`, { includeHiddenElements: true });
      expect(part('-fill')).toHaveStyle({
        backgroundColor: meaningColours[meaning].mark,
        width: percent,
      });
      expect(part('-pass')).toHaveStyle({ start: '80%' });
      // Screen readers hear the share and the pass mark in words, and skip the bar.
      expect(part('')).toHaveProp('accessibilityElementsHidden', true);
    }
  });
});

describe('the exam in Arabic (SWR-APP-060)', () => {
  it('lays out the exam from right to left, with the arrow back to the question mirrored', async () => {
    setDeviceLanguage('ar', 'rtl');
    await startApp();
    await fireEvent.press(screen.getByTestId('door-exam'));
    expect(screen.getByTestId('exam-page')).toHaveStyle({ direction: 'rtl' });

    await fireEvent.press(screen.getByTestId('exam-page-start'));
    await fireEvent.press(screen.getByTestId('start-exam'));
    expect(screen.getByTestId('exam-session')).toHaveStyle({ direction: 'rtl' });
    expect(clock()).toHaveTextContent('10:00');
    // The clock reads from left to right in Arabic too.
    expect(screen.getByRole('timer')).toHaveStyle({ direction: 'ltr' });
    await openOverview();
    const [arrow] = screen
      .getByTestId('back-button')
      .queryAll(
        (part) =>
          StyleSheet.flatten(part.props.style as ViewStyle | undefined)?.transform !== undefined,
      );
    expect(arrow).toHaveStyle({ transform: [{ scaleX: -1 }] });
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
    expect(screen.getByTestId('exam-format')).toHaveTextContent(/^12 frågor på 10 minuter\./u);

    // The choice stays when the app starts again.
    await screen.unmount();
    await startApp();
    await press(/^Prov, /);
    expect(screen.getByTestId('exam-format')).toHaveTextContent(/^12 frågor på 10 minuter\./u);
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
    expect(screen.getByTestId('exam-format')).toHaveTextContent(/^70 frågor på 50 minuter\./u);
  });
});
