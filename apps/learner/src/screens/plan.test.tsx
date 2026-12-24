// Din plan (S32) through the app's real layout, router and local store, with
// the release of the test package: 90 questions and 9 moments in 3 test
// areas, a lesson for every moment, and an exam of 12 questions, 10 scored,
// with the pass mark 8. Today is Friday 11 December 2026.
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { parseRelease } from '@teoriproffs/content-schema';
import { assembleExam, seededRandom, type PlanStep, type StudyActivity } from '@teoriproffs/core';
import {
  addStudyTime,
  answerExamQuestion,
  installedRelease,
  lessonOf,
  publishedQuestions,
  recordAnswer,
  recordCheckAnswer,
  startExam,
  submitExam,
  toggleSaved,
} from '@teoriproffs/local-store';
import { router } from 'expo-router';
import { act, fireEvent, renderRouter, screen, within } from 'expo-router/testing-library';
import { Dimensions } from 'react-native';

import RootLayout from '../../app/_layout';
import * as releases from '../content/releases';
import { dateOf } from '../dates';
import { fitOf } from '../design/fit';
import { meaningColours } from '../design/tokens';
import { learnerAnswers } from '../newLearner/answers';
import * as planFacts from '../plan/planFacts';
import type { DoneToday } from '../plan/planFacts';
import { openStore } from '../store/StoreProvider';
import { expectAccessible } from '../test/accessibility';
import { clearStoredChoices, deleteStore, setDeviceLanguage } from '../test/device';

import { BookScreen } from './BookScreen';
import { CheckScreen } from './CheckScreen';
import { ExamReviewScreen } from './ExamReviewScreen';
import { ExamScreen } from './ExamScreen';
import { ExamSessionScreen } from './ExamSessionScreen';
import { LessonScreen } from './LessonScreen';
import { PlanScreen } from './PlanScreen';
import { PracticeSessionScreen } from './PracticeSessionScreen';
import { ProgressScreen } from './ProgressScreen';
import { StartScreen } from './StartScreen';

const routes = {
  _layout: RootLayout,
  index: StartScreen,
  plan: PlanScreen,
  progress: ProgressScreen,
  'book/index': BookScreen,
  'book/lesson': LessonScreen,
  'book/check': CheckScreen,
  'exam/index': ExamScreen,
  'exam/session': ExamSessionScreen,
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

/** Answers the first `count` questions of the package in practice, a minute apart, the first `wrong` of them wrongly. */
function answer(count: number, wrong = 0) {
  testRelease?.questions.slice(0, count).forEach((question, index) => {
    const option = question.options.find((candidate) => candidate.correct === index >= wrong);
    if (option === undefined) throw new Error(`Question ${question.id} has no correct option.`);
    recordAnswer(
      openStore(),
      { package: 'test', questionId: question.id, answer: option.id, sessionId: 'practice' },
      { now: start - 2 * day - (count - index) * minute, random: new Uint8Array(10).fill(index) },
    );
  });
}

/** Adds `minutes` of study time to an activity `daysAgo` days before today, from 9 in the morning. */
function study(activity: StudyActivity, minutes: number, daysAgo: number) {
  const from = start - daysAgo * day;
  addStudyTime(openStore(), {
    package: 'test',
    activityId: `${activity}-${String(daysAgo)}`,
    activity,
    day: dateOf(new Date(from)),
    from,
    to: from + minutes * minute,
  });
}

/** The study time of TC-APP-156 today, and 20 minutes of Teorikunskap two days ago (TC-APP-157). */
function studyTheWeek() {
  study('lesson', 6, 0);
  study('check', 2, 0);
  study('practice', 5, 0);
  study('warm-up', 4, 0);
  study('mistakes', 3, 0);
  study('signs', 4, 0);
  study('exam', 41, 0);
  study('review', 5, 0);
  study('situation', 1, 0);
  study('lesson', 20, 2);
}

async function openPlan() {
  await renderRouter(routes, { initialUrl: '/plan' });
}

/**
 * Takes an exam simulation yesterday at 9, with three questions of one test
 * area and two of another answered wrong and the rest right, and gives its
 * ID, its questions, the five answered wrong and their two test areas.
 */
function takeExam() {
  if (testRelease === undefined) throw new Error('The development build has no test package.');
  const db = openStore();
  const format = testRelease.package.examFormat;
  const at = start - day;
  const exam = startExam(
    db,
    {
      package: 'test',
      assembled: assembleExam(publishedQuestions(db, 'test'), format, seededRandom(1)),
      timeLimitMinutes: format.timeLimitMinutes,
    },
    { now: at, random: new Uint8Array(10).fill(1) },
  );
  const questions = exam.questionIds.map((id) => {
    const question = testRelease.questions.find((candidate) => candidate.id === id);
    if (question === undefined) throw new Error(`The exam has an unknown question ${id}.`);
    return question;
  });
  const areas = [...new Set(questions.map((question) => question.testArea))];
  const [many = '', few = ''] = areas;
  const wrong = [
    ...questions.filter((question) => question.testArea === many).slice(0, 3),
    ...questions.filter((question) => question.testArea === few).slice(0, 2),
  ].map((question) => question.id);
  questions.forEach((question, index) => {
    const option = question.options.find(
      (candidate) => candidate.correct !== wrong.includes(question.id),
    );
    if (option === undefined) throw new Error(`Question ${question.id} has too few options.`);
    answerExamQuestion(
      db,
      exam.id,
      { questionId: question.id, answer: option.id },
      at + (index + 1) * 1000,
    );
  });
  submitExam(db, exam.id, {
    now: at + 10 * minute,
    randomBytes: (count) => new Uint8Array(count).fill(2),
  });
  return { id: exam.id, questions: exam.questionIds, wrong, areas: [many, few] };
}

/** The name of a test area of the test package in Swedish. */
function areaName(id: string): string {
  return testRelease?.package.testAreas.find((area) => area.id === id)?.name.sv ?? id;
}

/** Takes the check of a moment today with the given answers, right or wrong, in its order. */
function takeCheck(moment: string, rights: readonly boolean[]) {
  const db = openStore();
  const check = lessonOf(db, 'test', moment)?.check ?? [];
  check.forEach((question, index) => {
    const option = question.options.find(
      (candidate) => candidate.correct === (rights[index] ?? true),
    );
    if (option === undefined) throw new Error(`Question ${question.id} has too few options.`);
    recordCheckAnswer(
      db,
      {
        package: 'test',
        moment,
        question: question.id,
        answer: option.id,
        checkId: `check-${moment}`,
      },
      { now: start - 30 * minute + index * 1000, random: new Uint8Array(10).fill(index + 1) },
    );
  });
}

/** The moments of the test package in the order of the plan today. */
function planOrder(): string[] {
  const db = openStore();
  const release = installedRelease(db, 'test');
  if (release === undefined) throw new Error('The test package is not installed.');
  return (
    planFacts.planOfToday(db, release, learnerAnswers.get(), new Date(), 'everything')?.plan.order
      .ranking ?? []
  );
}

/** The name of a moment of the test package in Swedish, with the name of its test area. */
function momentNamed(id: string): { name: string; area: string } {
  const moment = testRelease?.moments.find((candidate) => candidate.id === id);
  if (moment === undefined) throw new Error(`The test package has no moment ${id}.`);
  return { name: moment.name.sv, area: areaName(moment.testArea) };
}

/** Today's session as the given steps, in place of those that the plan gives. */
function sessionOfSteps(steps: PlanStep[]) {
  const actual = planFacts.planOfToday;
  jest.spyOn(planFacts, 'planOfToday').mockImplementation((...request) => {
    const facts = actual(...request);
    return facts && { ...facts, plan: { ...facts.plan, session: steps } };
  });
}

/** The steps done today, given in place of those that the store gives, with the ID of each moment of the package. */
function doneToday(steps: (moments: string[]) => DoneToday[]) {
  const actual = planFacts.planOfToday;
  jest.spyOn(planFacts, 'planOfToday').mockImplementation((...request) => {
    const facts = actual(...request);
    return facts && { ...facts, doneToday: steps(facts.moments.map((moment) => moment.id)) };
  });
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
  it('TC-APP-153 TC-APP-155 says that the learner has no test date, and suggests no booking before provklar', async () => {
    await openPlan();

    expect(screen.getByTestId('part-tag')).toHaveTextContent('Din plan');
    expect(screen.getByTestId('plan-title')).toHaveTextContent('Inget provdatum än');
    expect(screen.getByTestId('plan-line')).toHaveTextContent(
      'Planen säger till när du är provklar.',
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

  it('TC-APP-211 shows the planned day on the leaf of a calendar beside the title, which opens the calendar', async () => {
    const leaf = () => screen.queryByTestId('day-leaf', { includeHiddenElements: true });
    await openPlan();
    expect(leaf()).toBeNull();
    await screen.unmount();

    learnerAnswers.set({ test: '2027-01-17' });
    await openPlan();
    expect(leaf()).toHaveTextContent('17');
    expectAccessible();

    await fireEvent.press(screen.getByTestId('plan-test-day'));
    await fireEvent.press(screen.getByTestId('calendar-2027-01-24'));
    await fireEvent.press(screen.getByTestId('test-day-done'));
    expect(screen.getByTestId('plan-title')).toHaveTextContent('Provet 24 januari');
    expect(leaf()).toHaveTextContent('24');
    await screen.unmount();

    // On the test day, the wish of good luck has no leaf beside it.
    learnerAnswers.set({ test: '2026-12-11' });
    await openPlan();
    expect(screen.getByTestId('plan-title')).toHaveTextContent('Lycka till idag');
    expect(leaf()).toBeNull();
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

  it('TC-APP-153 TC-APP-155 says since when the learner is provklar, and suggests booking the test', async () => {
    // Provklar needs 150 answered questions (SWR-APP-033), and the test
    // package has 90, so the plan of this learner is made provklar.
    const actual = planFacts.planOfToday;
    jest.spyOn(planFacts, 'planOfToday').mockImplementation((...request) => {
      const facts = actual(...request);
      return (
        facts && { ...facts, plan: { ...facts.plan, provklar: true }, provklarSince: facts.today }
      );
    });
    answer(40);
    await openPlan();

    expect(screen.getByTestId('plan-title')).toHaveTextContent('Provklar');
    expect(screen.getByTestId('plan-line')).toHaveTextContent(
      'Sedan 11 december. Inget provdatum än.',
    );
    expect(screen.getByText('Dags att boka provet?')).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('button', { name: 'Lägg in provdatum' }));
    await fireEvent.press(screen.getByTestId('calendar-2026-12-20'));
    await fireEvent.press(screen.getByTestId('test-day-done'));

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
      'Testmoment 1 i testområde 1, Lektion, kontroll och 6\u00a0skyltar, Nu, 13 min',
    );

    await fireEvent.press(screen.getByRole('button', { name: 'Börja' }));

    expect(screen.getByTestId('lesson')).toBeOnTheScreen();
  });

  it('TC-APP-236 says ten questions for a moment, and the signs of a moment about road signs', async () => {
    // The first two moments are about the signs of the first two groups, and the others about none.
    await openPlan();
    expect(screen.getByTestId('plan-step-0')).toHaveAccessibleName(
      'Testmoment 1 i testområde 1, Lektion, kontroll och 6\u00a0skyltar, Nu, 13 min',
    );
    await screen.unmount();
    for (const moment of planOrder().slice(0, 2)) takeCheck(moment, [true, true]);
    await openPlan();
    await fireEvent.press(screen.getByTestId('plan-step-0'));

    expect(screen.getByTestId('plan-step-0')).toHaveAccessibleName(
      'Testmoment 1 i testområde 3, Lektion, kontroll och 10\u00a0frågor, Nu, 13 min',
    );
    expect(screen.getByTestId('step-sheet-reason')).toHaveTextContent(
      /Du läser lektionen, gör kontrollen och svarar sedan på 10 frågor om momentet\.$/u,
    );
  });

  it('TC-APP-151 starts a learner who has studied some with questions from every test area', async () => {
    learnerAnswers.set({ level: 'some' });
    await openPlan();

    expect(screen.getByTestId('plan-step-0')).toHaveProp(
      'accessibilityLabel',
      'Frågor från alla områden, 20 frågor, Nu, 10 min',
    );

    await fireEvent.press(screen.getByRole('button', { name: 'Börja' }));

    expect(screen.getByTestId('practice-session')).toBeOnTheScreen();
  });
});

describe('the steps done today (SWR-APP-205, D-169)', () => {
  /** Three checks, which gave Förstått twice and Delvis once, and an exam simulation. */
  const four = ([first = '', second = '', third = '']: string[]): DoneToday[] => [
    { kind: 'check', moment: first, state: 'understood' },
    { kind: 'check', moment: second, state: 'understood' },
    { kind: 'check', moment: third, state: 'partly understood' },
    { kind: 'activity', activity: 'exam', id: 'exam', questions: 12 },
  ];

  it('TC-APP-161 shows one step done as a row of its own', async () => {
    doneToday(([first = '']) => [{ kind: 'check', moment: first, state: 'understood' }]);
    await openPlan();

    expect(screen.queryByTestId('plan-done')).not.toBeOnTheScreen();
    expect(screen.getByTestId('plan-step-0')).toHaveProp(
      'accessibilityLabel',
      'Testmoment 1 i testområde 1, Förstått',
    );
  });

  it('TC-APP-161 folds four steps done into Gjort idag, which a tap opens and closes', async () => {
    doneToday(four);
    await openPlan();

    expect(screen.getByTestId('plan-done')).toHaveProp(
      'accessibilityLabel',
      'Gjort idag, 4 steg, 2 förstådda, 1 delvis',
    );
    expect(screen.getByTestId('plan-done')).toHaveTextContent(/^Gjort idag · 4 steg/u);
    expect(screen.getByTestId('plan-done')).toBeCollapsed();
    expect(screen.queryByTestId('plan-step-0')).not.toBeOnTheScreen();
    expectAccessible();

    await fireEvent.press(screen.getByTestId('plan-done'));

    expect(screen.getByTestId('plan-done')).toBeExpanded();
    expect(screen.getByTestId('plan-step-0')).toHaveProp(
      'accessibilityLabel',
      'Testmoment 1 i testområde 1, Förstått',
    );
    expect(screen.getByTestId('plan-step-2')).toHaveProp(
      'accessibilityLabel',
      expect.stringMatching(/, Delvis förstått$/u),
    );
    expect(screen.getByTestId('plan-step-3')).toHaveProp(
      'accessibilityLabel',
      'Ett helt prov, Klart',
    );
    expectAccessible();

    await fireEvent.press(screen.getByTestId('plan-done'));

    expect(screen.getByTestId('plan-done')).toBeCollapsed();
    expect(screen.queryByTestId('plan-step-0')).not.toBeOnTheScreen();
  });

  it('TC-APP-161 folds the steps done again when Din plan comes back into view', async () => {
    doneToday(four);
    await openPlan();
    await fireEvent.press(screen.getByTestId('plan-done'));
    await fireEvent.press(screen.getByRole('button', { name: 'Börja' }));
    await act(() => {
      router.back();
    });

    expect(screen.getByTestId('plan-done')).toBeCollapsed();
    expect(screen.queryByTestId('plan-step-0')).not.toBeOnTheScreen();
  });

  it('TC-APP-161 gives the row no flags when no check was done', async () => {
    doneToday(() => [
      { kind: 'activity', activity: 'exam', id: 'exam', questions: 12 },
      { kind: 'activity', activity: 'practice', id: 'practice', questions: 10 },
    ]);
    await openPlan();

    expect(screen.getByTestId('plan-done')).toHaveProp('accessibilityLabel', 'Gjort idag, 2 steg');
  });
});

describe('the steps of the session opened (SWR-APP-206 to SWR-APP-209, D-170)', () => {
  /** The sheet that is open. */
  const sheet = () => screen.getByTestId('step-sheet');

  it('TC-APP-162 opens a later step in a sheet, which Inte nu closes, and whose Börja starts that step', async () => {
    learnerAnswers.set({ level: 'some' });
    await openPlan();

    const row = screen.getByTestId('plan-step-1');
    expect(row).toHaveProp('accessibilityHint', 'Visar steget');
    await fireEvent.press(row);

    expect(
      within(sheet()).getByRole('header', { name: 'Testmoment 1 i testområde 1' }),
    ).toBeOnTheScreen();
    expect(within(sheet()).getByTestId('step-sheet-kind')).toHaveTextContent(/Inte gjort.*7 min/u);
    expect(within(sheet()).getByTestId('step-sheet-reason')).toHaveTextContent(
      'Planen tar momenten i tur och ordning tills den vet var du står. Du gör kontrollen och övar sedan på 6 skyltar.',
    );
    expect(within(sheet()).getByTestId('sheet-note')).toHaveTextContent(
      'Frågor från alla områden står före i planen, men du väljer själv.',
    );
    expectAccessible();

    await fireEvent.press(within(sheet()).getByRole('button', { name: 'Inte nu' }));
    expect(screen.queryByTestId('step-sheet')).not.toBeOnTheScreen();

    await fireEvent.press(screen.getByTestId('plan-step-1'));
    await fireEvent.press(within(sheet()).getByRole('button', { name: 'Börja' }));

    expect(screen.queryByTestId('step-sheet')).not.toBeOnTheScreen();
    expect(screen.getByTestId('check')).toBeOnTheScreen();
  });

  it('TC-APP-164 opens the start of an exam from its step, with its questions, its pass mark and its time', async () => {
    sessionOfSteps([{ kind: 'exam' }]);
    await openPlan();

    await fireEvent.press(screen.getByTestId('plan-step-0'));

    // The same sheet as on Prov (SWR-APP-246), with why the plan has an exam now.
    const start = within(screen.getByTestId('exam-sheet'));
    expect(start.getByRole('header', { name: 'Ett helt prov' })).toBeOnTheScreen();
    expect(start.getByTestId('exam-sheet-why')).toHaveTextContent(
      'Som det riktiga provet. Felen du gör blir ditt nästa steg i planen.',
    );
    expect(
      start.getAllByLabelText(/, /u).map((fact) => fact.props.accessibilityLabel as string),
    ).toEqual(['Frågor, 12, varav 10 räknas', 'För godkänt, 8 rätt', 'Tid, 10 minuter']);
    expect(start.queryByTestId('sheet-note')).not.toBeOnTheScreen();

    await fireEvent.press(start.getByRole('button', { name: 'Starta provet' }));

    expect(screen.queryByTestId('exam-sheet')).not.toBeOnTheScreen();
    expect(screen.getByRole('timer')).toBeOnTheScreen();
  });

  it('TC-APP-164 counts the mistakes of the exam by test area, the most first, and opens the five in its review', async () => {
    const exam = takeExam();
    const [many = '', few = ''] = exam.areas;
    await openPlan();

    await fireEvent.press(screen.getByTestId('plan-step-0'));

    expect(
      within(sheet()).getByRole('header', { name: 'Felen från provet igår' }),
    ).toBeOnTheScreen();
    expect(within(sheet()).getByTestId('step-sheet-kind')).toHaveTextContent(/^5 fel/u);
    expect(within(sheet()).getByTestId('step-sheet-reason')).toHaveTextContent(
      'Frågorna du fick fel på i provet igår. Du svarar på dem igen och ser förklaringen efter varje svar.',
    );
    expect(
      within(sheet())
        .getAllByLabelText(/ fel$/u)
        .map((fact) => fact.props.accessibilityLabel as string),
    ).toEqual([`${areaName(many)}, 3 fel`, `${areaName(few)}, 2 fel`]);
    expectAccessible();

    await fireEvent.press(within(sheet()).getByRole('button', { name: 'Se de 5 frågorna' }));

    expect(screen.queryByTestId('step-sheet')).not.toBeOnTheScreen();
    const first = exam.questions.findIndex((id) => exam.wrong.includes(id));
    expect(
      screen.getByRole('header', { name: `Fråga ${String(first + 1)} av 12` }),
    ).toBeOnTheScreen();
    expect(screen.getByTestId('question-line')).toHaveTextContent('Fel 1 av 5');
    expect(screen.getByTestId(`question-${String(exam.questions[first])}`)).toBeOnTheScreen();
  });

  it('TC-APP-165 opens what the state of a moment done today means, with its latest check', async () => {
    takeCheck('test-moment-1-1', [true, false, true]);
    doneToday(() => [{ kind: 'check', moment: 'test-moment-1-1', state: 'partly understood' }]);
    await openPlan();

    const row = screen.getByTestId('plan-step-0');
    expect(row).toHaveProp('accessibilityHint', 'Visar vad kontrollen gav');
    await fireEvent.press(row);

    const dialog = screen.getByTestId('state-dialog');
    expect(within(dialog).getByRole('header', { name: 'Delvis förstått' })).toBeOnTheScreen();
    expect(within(dialog).getByTestId('state-dialog-meaning')).toHaveTextContent(
      '2 av 3 rätt på senaste kontrollen. Du kan det mesta. Läs om det du missade, och gör sedan om kontrollen.',
    );

    await fireEvent.press(within(dialog).getByRole('button', { name: 'Läs lektionen' }));

    expect(screen.getByTestId('lesson')).toBeOnTheScreen();
  });

  it('TC-APP-165 opens the review of an exam done today, and leaves a practice done as a plain row', async () => {
    const exam = takeExam();
    doneToday(() => [
      { kind: 'activity', activity: 'exam', id: exam.id, questions: 12 },
      { kind: 'activity', activity: 'practice', id: 'practice', questions: 10 },
    ]);
    await openPlan();
    await fireEvent.press(screen.getByTestId('plan-done'));

    expect(screen.getByTestId('plan-step-1')).not.toHaveProp('accessibilityRole', 'button');
    const row = screen.getByTestId('plan-step-0');
    expect(row).toHaveProp('accessibilityHint', 'Öppnar genomgången av provet');
    await fireEvent.press(row);

    // The corrected answer sheet, from which the learner opens any question.
    expect(screen.getByRole('header', { name: '5 fel' })).toBeOnTheScreen();
    expect(screen.getByTestId('review-exam-day')).toHaveTextContent('Provet 10 december');
  });
});

describe('the road and the pages of the plan (SWR-APP-165, SWR-APP-210, D-166)', () => {
  it('TC-APP-131 counts the moments behind the car, names the moment of now and the next four, and opens a moment in its sheet', async () => {
    const order = planOrder();
    const [first = '', second = '', third = '', now = '', ...ahead] = order;
    takeCheck(first, [true, true, true]);
    takeCheck(second, [true, true, true]);
    takeCheck(third, [true, false, true]);
    await openPlan();

    expect(screen.getByTestId('plan-road-count')).toHaveTextContent('2 av 9 moment förstådda');
    expect(screen.getByTestId('plan-road-behind')).toHaveProp(
      'accessibilityLabel',
      '2 moment förstådda, 1 delvis',
    );
    const shown = momentNamed(now);
    expect(screen.getByTestId('plan-road-now')).toHaveProp(
      'accessibilityLabel',
      `Nu, ${shown.name}, ${shown.area}, 13 min`,
    );
    expect(
      [0, 1, 2, 3].map(
        (index) =>
          screen.getByTestId(`plan-road-next-${String(index)}`).props.accessibilityLabel as string,
      ),
    ).toEqual(
      ahead.slice(0, 4).map((id) => {
        const next = momentNamed(id);
        return `${next.name}, ${next.area}`;
      }),
    );
    expect(screen.getByTestId('plan-road-more')).toHaveTextContent('och 1 moment till');
    expect(screen.getByTestId('plan-road-finish')).toHaveProp(
      'accessibilityLabel',
      'Provet, Inget datum än',
    );
    expectAccessible();

    await fireEvent.press(screen.getByTestId('plan-road-next-0'));

    const later = momentNamed(ahead[0] ?? '');
    expect(
      within(screen.getByTestId('step-sheet')).getByRole('header', { name: later.name }),
    ).toBeOnTheScreen();
    expect(screen.getByTestId('sheet-note')).toHaveTextContent(
      `${shown.name} står före i planen, men du väljer själv.`,
    );
  });

  it('TC-APP-131 ends the road at the test day, with the exam training ahead of it', async () => {
    learnerAnswers.set({ test: '2027-01-17' });
    await openPlan();

    expect(screen.getByTestId('plan-road-finish')).toHaveProp(
      'accessibilityLabel',
      'Provet 17 januari, Provträning från 3 januari',
    );
  });

  it('TC-APP-166 gives each page of the plan what it holds, and a page without questions does not open', async () => {
    answer(10, 2);
    await openPlan();

    const label = (testID: string) => screen.getByTestId(testID).props.accessibilityLabel as string;
    expect(label('plan-page-moments')).toBe('Alla moment, 9 i 3 områden');
    expect(label('plan-page-progress')).toBe('Framsteg, Efter 10 frågor till');
    expect(label('plan-page-mistakes')).toBe('Dina fel, 2 frågor');
    expect(label('plan-page-saved')).toBe('Sparade frågor, Inga än');
    expect(screen.getByTestId('plan-page-saved')).toBeDisabled();
    expectAccessible();

    await fireEvent.press(screen.getByTestId('plan-page-mistakes'));

    expect(screen.getByTestId('practice-session')).toBeOnTheScreen();
  });

  it('TC-APP-166 gives the likely score from the 20th answer, and opens Teorikunskap, the progress and the saved questions', async () => {
    answer(20);
    toggleSaved(openStore(), 'test', testRelease.questions[0]?.id ?? '', start);
    await openPlan();

    expect(screen.getByTestId('plan-page-progress').props.accessibilityLabel).toMatch(
      /^Framsteg, Trolig poäng \d+ av 10$/u,
    );
    expect(screen.getByTestId('plan-page-saved')).toHaveProp(
      'accessibilityLabel',
      'Sparade frågor, 1 fråga',
    );

    await fireEvent.press(screen.getByTestId('plan-page-moments'));
    expect(screen.getByTestId('book')).toBeOnTheScreen();
    await act(() => {
      router.back();
    });

    await fireEvent.press(screen.getByTestId('plan-page-saved'));
    expect(screen.getByTestId('practice-session')).toBeOnTheScreen();
    await act(() => {
      router.back();
    });

    await fireEvent.press(screen.getByTestId('plan-page-progress'));
    expect(screen.getByRole('header', { name: 'Här står du' })).toBeOnTheScreen();
  });
});

describe('Din vecka (SWR-APP-198 to SWR-APP-200)', () => {
  const theWeek = '1 timme och 31 minuter, 5–11 december, snitt 13 minuter om dagen';

  it('TC-APP-157 shows the time of the 7 days, a bar for each day by part, today last, the goal, and where the time went in words', async () => {
    studyTheWeek();
    await openPlan();

    expect(screen.getByTestId('plan-week-total')).toHaveProp('accessibilityLabel', theWeek);
    expect(screen.getByTestId('plan-week-time')).toHaveTextContent('1 h 31 min');
    expect(screen.getByText('5–11 december · snitt 13 min om dagen')).toBeOnTheScreen();
    expect(screen.getByTestId('plan-week-day-6')).toHaveProp(
      'accessibilityLabel',
      'Idag: 1 timme och 11 minuter. Prov 46 minuter, Övning 12 minuter, Teorikunskap 8 minuter, Vägmärken 4 minuter, Simulator 1 minut',
    );
    expect(screen.getByTestId('plan-week-day-4')).toHaveProp(
      'accessibilityLabel',
      'onsdag 9 december: 20 minuter. Teorikunskap 20 minuter',
    );
    expect(screen.getByTestId('plan-week-day-0')).toHaveProp(
      'accessibilityLabel',
      'lördag 5 december: 0 minuter',
    );
    expect(screen.getByTestId('plan-week-today')).toHaveTextContent('71 min');
    // The chart's lines and words are hidden from the screen reader, which reads the bars.
    const hidden = { includeHiddenElements: true };
    expect(screen.getByTestId('plan-week-goal', hidden)).toBeOnTheScreen();
    expect(screen.getByText('Mål', hidden)).toBeOnTheScreen();
    expect(screen.getByText('90', hidden)).toBeOnTheScreen();
    expect(
      screen
        .getAllByTestId(/^plan-week-(theory|practice|signs|exam|simulator)$/u)
        .map((row) => row.props.accessibilityLabel as string),
    ).toEqual([
      'Prov, 46 minuter',
      'Teorikunskap, 28 minuter',
      'Övning, 12 minuter',
      'Vägmärken, 4 minuter',
      'Simulator, 1 minut',
    ]);
    expect(screen.getByTestId('plan-week-theory')).toHaveTextContent(/28 min/u);
    expectAccessible();
  });

  it("keeps today's minutes over its bar, and moves them toward the start only as far as they must to stay clear of the words at the chart's end", async () => {
    studyTheWeek();
    await openPlan();
    const { width, height } = Dimensions.get('window');
    const fit = fitOf(width, height);
    const layout = (testID: string, size: number) =>
      fireEvent(screen.getByTestId(testID), 'layout', {
        nativeEvent: { layout: { x: 0, y: 0, width: size, height: 24 } },
      });
    // Seven columns of 34 dp: the bubble may reach 17 dp and the gap of 10 dp from the bar's middle.
    await layout('plan-week-bars', 238);

    await layout('plan-week-bubble', 50);
    expect(screen.getByTestId('plan-week-bubble')).toHaveStyle({
      transform: [{ translateX: 0 }],
    });

    await layout('plan-week-bubble', 100);
    expect(screen.getByTestId('plan-week-bubble')).toHaveStyle({
      transform: [{ translateX: -(50 - 17 - 10 * fit) }],
    });
  });

  it('TC-APP-157 steps back to the 7 days of the first day of study, and forward again to the last 7 days', async () => {
    studyTheWeek();
    study('practice', 15, 10);
    await openPlan();

    expect(screen.getByTestId('plan-week-forward')).toBeDisabled();
    await fireEvent.press(screen.getByTestId('plan-week-back'));

    expect(screen.getByTestId('plan-week-total')).toHaveProp(
      'accessibilityLabel',
      '15 minuter, 28 november – 4 december, snitt 2 minuter om dagen',
    );
    expect(screen.getByTestId('plan-week-day-3')).toHaveProp(
      'accessibilityLabel',
      'tisdag 1 december: 15 minuter. Övning 15 minuter',
    );
    expect(screen.queryByTestId('plan-week-today')).not.toBeOnTheScreen();
    expect(screen.getByTestId('plan-week-back')).toBeDisabled();
    expectAccessible();

    await fireEvent.press(screen.getByTestId('plan-week-forward'));

    expect(screen.getByTestId('plan-week-total')).toHaveProp('accessibilityLabel', theWeek);
    expect(screen.getByTestId('plan-week-forward')).toBeDisabled();
  });

  it('TC-APP-157 says what Din vecka shows before the first study, and cannot step', async () => {
    await openPlan();

    expect(screen.getByTestId('plan-week-total')).toHaveProp(
      'accessibilityLabel',
      '0 minuter, 5–11 december',
    );
    expect(
      screen.getByText('Här ser du hur länge du pluggar varje dag, och i vilka delar av appen.'),
    ).toBeOnTheScreen();
    expect(screen.getByTestId('plan-week-back')).toBeDisabled();
    expect(screen.getByTestId('plan-week-forward')).toBeDisabled();
  });

  it('TC-APP-157 draws no goal on the test day', async () => {
    learnerAnswers.set({ test: '2026-12-11' });
    studyTheWeek();
    await openPlan();

    const hidden = { includeHiddenElements: true };
    expect(screen.getByText('90', hidden)).toBeOnTheScreen();
    expect(screen.queryByTestId('plan-week-goal', hidden)).not.toBeOnTheScreen();
    expect(screen.queryByText('Mål', hidden)).not.toBeOnTheScreen();
  });
});

describe('TC-APP-159 the colours of meaning on Din plan (SWR-APP-203, D-166)', () => {
  it("flags Amina's 21 wrong answers in red, the checks of the 6 moments behind them in orange, and the 14 questions of Dina fel in red", async () => {
    answer(14, 14);
    sessionOfSteps([
      { kind: 'mistakes', questions: testRelease.questions.slice(0, 21).map(({ id }) => id) },
      { kind: 'checks', moments: testRelease.moments.slice(0, 6).map(({ id }) => id) },
    ]);
    await openPlan();

    expect(within(screen.getByTestId('plan-step-0')).getByText('21 fel')).toHaveStyle({
      color: meaningColours.wrong.ink,
    });
    expect(within(screen.getByTestId('plan-step-1')).getByText('6 med luckor')).toHaveStyle({
      color: meaningColours.gap.ink,
    });
    expect(within(screen.getByTestId('plan-page-mistakes')).getByText('14 frågor')).toHaveStyle({
      color: meaningColours.wrong.ink,
    });
  });

  it("flags Elin's step done in green", async () => {
    doneToday(() => [{ kind: 'activity', activity: 'practice', id: 'practice', questions: 20 }]);
    await openPlan();

    expect(within(screen.getByTestId('plan-step-0')).getByText('Klart')).toHaveStyle({
      color: meaningColours.good.ink,
    });
  });

  it('flags a check done in the colour of the state that it gave', async () => {
    doneToday(([first = '']) => [{ kind: 'check', moment: first, state: 'not understood' }]);
    await openPlan();

    expect(within(screen.getByTestId('plan-step-0')).getByText('Inte förstått')).toHaveStyle({
      color: meaningColours.wrong.ink,
    });
  });

  it('flags Paus in grey', async () => {
    study('practice', 20, 5);
    await openPlan();

    expect(within(screen.getByTestId('plan-pause')).getByText('Paus')).toHaveStyle({
      color: meaningColours.quiet.ink,
    });
  });
});
