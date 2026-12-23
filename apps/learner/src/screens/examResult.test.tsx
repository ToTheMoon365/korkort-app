// The result of an exam (S14) and its review (S15) through the app's real
// layout, router and local store, with the release of the test package: exams
// of 12 questions, of which 10 count, with the pass mark 8. Today is Friday
// 11 December 2026.
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { parseRelease } from '@kortklar/content-schema';
import {
  isSaved,
  lessonOf,
  recordAnswer,
  recordCheckAnswer,
  waitingReports,
} from '@kortklar/local-store';
import { router } from 'expo-router';
import { act, fireEvent, renderRouter, screen, within } from 'expo-router/testing-library';
import { AccessibilityInfo } from 'react-native';
import * as Reanimated from 'react-native-reanimated';

import RootLayout from '../../app/_layout';
import * as releases from '../content/releases';
import { meaningColours } from '../design/tokens';
import { openStore } from '../store/StoreProvider';
import { expectAccessible } from '../test/accessibility';
import { clearStoredChoices, deleteStore, setDeviceLanguage } from '../test/device';
import { takeExam, takeExamOf } from '../test/exams';

import { ExamResultScreen } from './ExamResultScreen';
import { ExamReviewScreen } from './ExamReviewScreen';
import { ExamScreen } from './ExamScreen';
import { LessonScreen } from './LessonScreen';
import { PlanScreen } from './PlanScreen';
import { PracticeSessionScreen } from './PracticeSessionScreen';
import { StartScreen } from './StartScreen';

jest.mock('expo-haptics', () => ({
  __esModule: true,
  notificationAsync: jest.fn(() => Promise.resolve()),
  selectionAsync: jest.fn(() => Promise.resolve()),
  impactAsync: jest.fn(() => Promise.resolve()),
  NotificationFeedbackType: { Success: 'success', Warning: 'warning', Error: 'error' },
  ImpactFeedbackStyle: { Soft: 'soft' },
  AndroidHaptics: { Long_Press: 'long-press' },
}));

const haptics = jest.requireMock<{ notificationAsync: jest.Mock }>('expo-haptics');

const routes = {
  _layout: RootLayout,
  index: StartScreen,
  plan: PlanScreen,
  'book/lesson': LessonScreen,
  'exam/index': ExamScreen,
  'exam/result': ExamResultScreen,
  'exam/review': ExamReviewScreen,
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
const byId = new Map(testRelease.questions.map((question) => [question.id, question]));

/** An exam of 12 questions: two of a moment each from six moments, and four areas' worth in three. */
const paper = [
  'test-q-1-01',
  'test-q-2-11',
  'test-q-3-01',
  'test-q-1-21',
  'test-q-2-01',
  'test-q-3-11',
  'test-q-2-12',
  'test-q-1-02',
  'test-q-3-02',
  'test-q-2-21',
  'test-q-1-22',
  'test-q-3-21',
];

/** The question with that number in the exam. */
function numbered(number: number): string {
  const id = paper[number - 1];
  if (id === undefined) throw new Error(`The exam has no question ${String(number)}.`);
  return id;
}

async function press(name: string | RegExp) {
  await fireEvent.press(screen.getByRole('button', { name }));
}

async function openResult(id: string, fresh = false) {
  await renderRouter(routes, {
    initialUrl: `/exam/result?id=${id}${fresh ? '&fresh=1' : ''}`,
  });
}

function label(testID: string): string {
  return String(screen.getByTestId(testID).props.accessibilityLabel);
}

/** The question on the screen. */
function shownQuestion(): string {
  return String(screen.getByTestId(/^question-test-q-/).props.testID).replace(/^question-/, '');
}

/** Answers a question of the test package in an earlier practice. */
let answers = 0;
function practise(questionId: string, at: number) {
  answers += 1;
  recordAnswer(
    openStore(),
    {
      package: 'test',
      questionId,
      answer: byId.get(questionId)?.options.find((option) => option.correct)?.id ?? '',
      sessionId: 'practice',
    },
    { now: at, random: new Uint8Array(10).fill(answers) },
  );
}

/** Does the check of a moment with every answer right, so that the learner has understood it. */
function understand(moment: string) {
  lessonOf(openStore(), 'test', moment)?.check.forEach((question, index) => {
    recordCheckAnswer(
      openStore(),
      {
        package: 'test',
        moment,
        question: question.id,
        answer: question.options.find((option) => option.correct)?.id ?? '',
        checkId: `check-${moment}`,
      },
      { now: start - 5 * day + index * 1000, random: new Uint8Array(10).fill(index + 1) },
    );
  });
}

beforeEach(() => {
  jest.useFakeTimers({ now: start });
  jest.spyOn(releases, 'bundledReleases').mockReturnValue([testRelease]);
  clearStoredChoices();
  deleteStore();
  setDeviceLanguage('sv');
  haptics.notificationAsync.mockClear();
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

describe('the result of an exam (S14, D-184)', () => {
  it('TC-APP-207 says Underkänd or Godkänd with its symbol, and the gain since the exam before', async () => {
    const first = takeExam({ right: 5, at: start - 3 * day });
    await openResult(first.id);
    const hidden = { includeHiddenElements: true };
    expect(screen.getByRole('header', { name: 'Underkänd' })).toHaveStyle({
      color: meaningColours.gap.ink,
    });
    expect(screen.getByTestId('verdict-failed', hidden)).toBeOnTheScreen();
    expect(screen.queryByTestId('exam-result-under')).toBeNull();
    expect(label('exam-result-card')).toBe(
      'Ditt resultat: 5 av 10 rätt. Godkänt är 8 rätt. Du var klar på 7 av 10 minuter.',
    );
    expect(screen.getByTestId('exam-result-bar-gap', hidden)).toHaveStyle({ width: '80%' });
    expectAccessible();
    await screen.unmount();

    const second = takeExam({ right: 8, at: start - 2 * day });
    await openResult(second.id);
    expect(screen.getByRole('header', { name: 'Godkänd' })).toHaveStyle({
      color: meaningColours.good.ink,
    });
    expect(screen.getByTestId('verdict-passed', hidden)).toBeOnTheScreen();
    expect(screen.getByTestId('exam-result-under')).toHaveTextContent(
      'Bra jobbat! 3 rätt bättre än förra provet.',
    );
    await screen.unmount();

    // A lower score than the exam before gets no comparison.
    const third = takeExam({ right: 7, at: start - day });
    await openResult(third.id);
    expect(screen.getByRole('header', { name: 'Underkänd' })).toBeOnTheScreen();
    expect(screen.queryByTestId('exam-result-under')).toBeNull();
  });

  it('lets the bar run to the score of an exam submitted just now, and gives a passed one its haptic', async () => {
    const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility');
    const passed = takeExam({ right: 9, at: start - 2 * minute });
    await openResult(passed.id, true);
    expect(haptics.notificationAsync.mock.calls).toEqual([['success']]);
    expect(announce).toHaveBeenLastCalledWith('Godkänd. 9 av 10 rätt.');
    await screen.unmount();

    // An exam that did not pass gives no haptic, and one from Dina prov stands still.
    const failed = takeExam({ right: 4, at: start - minute });
    await openResult(failed.id, true);
    expect(announce).toHaveBeenLastCalledWith('Underkänd. 4 av 10 rätt.');
    await screen.unmount();
    announce.mockClear();
    await openResult(passed.id);
    expect(haptics.notificationAsync).toHaveBeenCalledTimes(1);
    expect(announce).not.toHaveBeenCalled();
  });

  it('stands still at once with reduced motion, and still says how it went', async () => {
    jest.spyOn(Reanimated, 'useReducedMotion').mockReturnValue(true);
    const passed = takeExam({ right: 9, at: start - minute });
    await openResult(passed.id, true);
    expect(haptics.notificationAsync.mock.calls).toEqual([['success']]);
    expect(screen.getByTestId('exam-result-bar-fill', { includeHiddenElements: true })).toHaveStyle(
      { width: '90%' },
    );
  });

  it('TC-APP-201 practises the missed questions that are left, until every one is answered', async () => {
    const missed = [2, 5, 7, 9].map(numbered);
    const id = takeExamOf({
      questions: paper,
      wrong: missed.slice(0, 3),
      none: missed.slice(3),
      at: start - 10 * minute,
    });
    await openResult(id);

    await press('Öva på de 4 felen');
    expect(screen).toHavePathname('/practice/session');
    expect(screen.getByTestId('session-title')).toHaveTextContent('Felen från provet');
    const answered = shownQuestion();
    expect(missed).toContain(answered);
    const right = byId.get(answered)?.options.find((option) => option.correct)?.id ?? '';
    await fireEvent.press(screen.getByTestId(`option-${right}`));
    await press('Svara');
    await fireEvent.press(screen.getByTestId('close-button'));
    await fireEvent.press(screen.getByTestId('practice-done'));

    // Back on the result, which counts what is left.
    expect(screen).toHavePathname('/exam/result');
    expect(screen.getByRole('button', { name: 'Öva på de 3 felen' })).toBeOnTheScreen();
    await screen.unmount();
    await renderRouter(routes, { initialUrl: '/exam' });
    expect(screen.getByTestId('exam-practise')).toHaveTextContent('Öva på de 3 felen');
    await screen.unmount();
    // Din plan counts the question without an answer among them too (SWR-APP-169).
    await renderRouter(routes, { initialUrl: '/plan' });
    expect(within(screen.getByTestId('plan-step-0')).getByText('3 fel')).toBeOnTheScreen();
    await screen.unmount();

    for (const question of missed) practise(question, start - minute);
    await renderRouter(routes, { initialUrl: '/exam' });
    expect(screen.queryByTestId('exam-practise')).toBeNull();
    await fireEvent.press(screen.getByTestId(`exam-row-${id}`));
    expect(screen.queryByRole('button', { name: /^Öva på/ })).toBeNull();
    await press('Klar');
    expect(screen).toHavePathname('/exam');
  });

  it('TC-APP-208 shows the moments behind the mistakes, with their states and the way to their lessons', async () => {
    understand('test-moment-1-1');
    const id = takeExamOf({
      questions: paper,
      // Two of the moment 2-2, and one each of 1-1, 3-1, 1-3 and 3-2.
      wrong: [1, 2, 3, 4, 6, 7].map(numbered),
      at: start - 10 * minute,
    });
    await openResult(id);

    const card = within(screen.getByTestId('behind-mistakes'));
    const moments = () =>
      card
        .getAllByTestId(/^behind-test-moment-/)
        .map((row) => String(row.props.accessibilityLabel));
    expect(moments()).toEqual([
      'Testmoment 2 i testområde 2, Inte gjort, 2 fel',
      'Testmoment 1 i testområde 1, Förstått, 1 fel',
      'Testmoment 1 i testområde 3, Inte gjort, 1 fel',
    ]);
    const states = card.getAllByTestId(/^state-/, { includeHiddenElements: true });
    expect(states.map((state) => String(state.props.testID))).toEqual([
      'state-not-done',
      'state-understood',
      'state-not-done',
    ]);
    expectAccessible();

    await press('Visa alla 5 moment');
    expect(moments().slice(3)).toEqual([
      'Testmoment 2 i testområde 3, Inte gjort, 1 fel',
      'Testmoment 3 i testområde 1, Inte gjort, 1 fel',
    ]);
    await press('Visa färre');
    expect(moments()).toHaveLength(3);

    await press(/^Testmoment 1 i testområde 3/);
    expect(screen).toHavePathname('/book/lesson');
    expect(screen).toHaveSearchParams({ moment: 'test-moment-3-1' });
  });

  it('has neither mistakes nor moments when every answer was right', async () => {
    const id = takeExamOf({ questions: paper, at: start - minute });
    await openResult(id);
    expect(screen.getByTestId('exam-result-under')).toHaveTextContent('Bra jobbat!');
    expect(screen.queryByTestId('behind-mistakes')).toBeNull();
    expect(screen.queryByTestId('review-wrong')).toBeNull();
    expect(screen.getByTestId('review-all')).toHaveAccessibleName(
      'Alla frågor, Hela provet, rättat',
    );
    expect(screen.getByRole('button', { name: 'Klar' })).toBeOnTheScreen();
  });

  it('says that the device has no such exam', async () => {
    await openResult('unknown');
    expect(screen.getByText('Provet finns inte på enheten.')).toBeOnTheScreen();
  });
});

describe('the review of an exam (S15, D-184)', () => {
  /** The place of the learner in the review: the question's number, and the line under it, which screen readers skip when the number says it. */
  function place() {
    const number = screen.getByTestId('question-number');
    const line =
      number.parent &&
      within(number.parent).getByTestId('question-line', { includeHiddenElements: true });
    return [number, line].map((text) => text?.props.children as string);
  }

  it('TC-APP-209 goes through the missed questions, with Spara and Rapportera fel, and shows every question in the overview', async () => {
    const id = takeExamOf({
      questions: paper,
      wrong: [2, 7].map(numbered),
      none: [numbered(9)],
      at: start - 10 * minute,
    });
    await openResult(id);
    expect(screen.getByTestId('review-wrong')).toHaveAccessibleName('Fel svar, 3 frågor');
    await fireEvent.press(screen.getByTestId('review-wrong'));

    // The learner's answer, the right one and the explanation of the first mistake.
    expect(place()).toEqual(['Fråga 2', 'Fel 1 av 3']);
    expect(shownQuestion()).toBe(numbered(2));
    expect(screen.getByRole('header', { name: 'Inte riktigt' })).toBeOnTheScreen();
    expect(screen.getByText('Ditt svar')).toBeOnTheScreen();
    expect(screen.getByText('Rätt svar')).toBeOnTheScreen();
    expect(screen.getByTestId('practice-explanation')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Fråga coachen' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Föregående' })).toBeDisabled();
    expectAccessible();

    // Spara keeps the question for practice.
    await fireEvent.press(screen.getByTestId('save-question'));
    expect(isSaved(openStore(), 'test', numbered(2))).toBe(true);
    expect(screen.getByTestId('saved-note', { includeHiddenElements: true })).toHaveTextContent(
      'Sparad i Sparade frågor',
    );

    // Rapportera fel opens as a sheet, and thanks on the question it is about.
    await press('Rapportera fel');
    await fireEvent.press(screen.getByTestId('category-wrong-answer'));
    await press('Skicka');
    const sent = waitingReports(openStore()).filter(({ kind }) => kind === 'error-report');
    expect(sent.map(({ report }) => report)).toEqual([
      expect.objectContaining({ questionId: numbered(2), category: 'wrong-answer' }),
    ]);
    expect(screen.getByTestId('report-sent')).toBeOnTheScreen();

    await press('Nästa');
    expect(place()).toEqual(['Fråga 7', 'Fel 2 av 3']);
    expect(screen.getByRole('button', { name: 'Rapportera fel' })).toBeOnTheScreen();
    await press('Nästa');
    expect(place()).toEqual(['Fråga 9', 'Fel 3 av 3']);
    expect(screen.getByRole('header', { name: 'Inget svar' })).toBeOnTheScreen();
    expect(screen.queryByText('Ditt svar')).toBeNull();
    await press('Föregående');
    expect(shownQuestion()).toBe(numbered(7));
    await press('Nästa');
    await press('Klar');
    expect(screen).toHavePathname('/exam/result');

    // Every question, from the corrected answer sheet.
    await fireEvent.press(screen.getByTestId('review-all'));
    expect(screen.getByRole('header', { name: '2 fel, 1 utan svar' })).toBeOnTheScreen();
    expect(screen.getByTestId('review-exam-day')).toHaveTextContent('Provet 11 december');
    expect(screen.getByTestId('corrected-text')).toHaveTextContent(
      'Alla 12 frågor, även de 2 som inte räknas. Tryck på en fråga för att se förklaringen.',
    );
    expect(
      screen
        .getAllByTestId(/^sheet-\d+$/u)
        .map((bubble) => String(bubble.props.accessibilityLabel)),
    ).toEqual(
      paper.map((_, index) => {
        const number = index + 1;
        const state = [2, 7].includes(number) ? 'fel' : number === 9 ? 'utan svar' : 'rätt';
        return `Fråga ${String(number)}, ${state}`;
      }),
    );
    expectAccessible();
    await press('Fråga 5, rätt');
    expect(place()).toEqual(['Fråga 5', 'av 12']);
    expect(shownQuestion()).toBe(numbered(5));
    expect(screen.getByRole('header', { name: 'Rätt' })).toBeOnTheScreen();
    expectAccessible();
  });

  it("goes one level up with Back and with the phone's Back, and to the overview with its button", async () => {
    const id = takeExamOf({
      questions: paper,
      wrong: [2, 7].map(numbered),
      at: start - 10 * minute,
    });
    await openResult(id);
    await fireEvent.press(screen.getByTestId('review-wrong'));
    await press('Nästa');

    // The overview marks the question that the learner came from, and opens any other over itself.
    await press('Översikt');
    expect(screen.getByRole('header', { name: 'Översikt' })).toBeOnTheScreen();
    expect(screen.getByTestId('sheet-7-current')).toBeOnTheScreen();
    await press('Fråga 11, rätt');
    expect(place()).toEqual(['Fråga 11', 'av 12']);
    expect(screen.queryByTestId('open-overview')).toBeNull();
    await press('Nästa');
    await press('Tillbaka');
    expect(screen.getByTestId('sheet-12-current')).toBeOnTheScreen();

    // The button goes on with the mistakes where the learner was.
    await press('Gå igenom de 2 felen');
    expect(place()).toEqual(['Fråga 7', 'Fel 2 av 2']);

    // The phone's Back goes one level up too, and at last back to the result.
    await press('Översikt');
    await act(() => {
      router.back();
    });
    expect(place()).toEqual(['Fråga 7', 'Fel 2 av 2']);
    await act(() => {
      router.back();
    });
    expect(screen).toHavePathname('/exam/result');
  });

  it('says Alla rätt, and has nothing to go through, when no answer was wrong', async () => {
    const id = takeExamOf({ questions: paper, at: start - minute });
    await openResult(id);
    await fireEvent.press(screen.getByTestId('review-all'));
    expect(screen.getByRole('header', { name: 'Alla rätt' })).toBeOnTheScreen();
    expect(screen.queryByTestId('review-missed')).toBeNull();
    // The legend names only the kinds that the sheet has.
    expect(
      screen.getByTestId('answer-sheet-legend', { includeHiddenElements: true }),
    ).toHaveTextContent('Rätt');
    await press('Klar');
    expect(screen).toHavePathname('/exam/result');
  });

  it('says that the device has no such exam', async () => {
    await renderRouter(routes, { initialUrl: '/exam/review?id=unknown' });
    expect(screen.getByText('Provet finns inte på enheten.')).toBeOnTheScreen();
  });
});
