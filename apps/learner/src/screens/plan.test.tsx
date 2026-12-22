// Din plan (S32) through the app's real layout, router and local store, with
// the release of the test package: 90 questions and 9 moments in 3 test
// areas, a lesson for every moment, and an exam of 12 questions, 10 scored,
// with the pass mark 8. Today is Friday 11 December 2026.
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { parseRelease } from '@kortklar/content-schema';
import { assembleExam, seededRandom, type PlanStep, type StudyActivity } from '@kortklar/core';
import {
  addStudyTime,
  answerExamQuestion,
  lessonOf,
  publishedQuestions,
  recordAnswer,
  recordCheckAnswer,
  startExam,
  submitExam,
} from '@kortklar/local-store';
import { router } from 'expo-router';
import { act, fireEvent, renderRouter, screen, within } from 'expo-router/testing-library';

import RootLayout from '../../app/_layout';
import * as releases from '../content/releases';
import { dateOf } from '../dates';
import { learnerAnswers } from '../newLearner/answers';
import * as planFacts from '../plan/planFacts';
import type { DoneToday } from '../plan/planFacts';
import { openStore } from '../store/StoreProvider';
import { expectAccessible } from '../test/accessibility';
import { clearStoredChoices, deleteStore, setDeviceLanguage } from '../test/device';

import { CheckScreen } from './CheckScreen';
import { ExamReviewScreen } from './ExamReviewScreen';
import { ExamStartScreen } from './ExamStartScreen';
import { LessonScreen } from './LessonScreen';
import { PlanScreen } from './PlanScreen';
import { PracticeSessionScreen } from './PracticeSessionScreen';
import { StartScreen } from './StartScreen';

const routes = {
  _layout: RootLayout,
  index: StartScreen,
  plan: PlanScreen,
  'book/lesson': LessonScreen,
  'book/check': CheckScreen,
  'exam/index': ExamStartScreen,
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
      { package: 'test', moment, question: question.id, answer: option.id, checkId: 'check' },
      { now: start - 30 * minute + index * 1000, random: new Uint8Array(10).fill(index + 1) },
    );
  });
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
      'Nästa moment i planen. Du gör kontrollen och sedan 10 frågor om momentet.',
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

  it('TC-APP-164 gives an exam simulation its questions, its time and its pass mark, and Börja provet starts it', async () => {
    sessionOfSteps([{ kind: 'exam' }]);
    await openPlan();

    await fireEvent.press(screen.getByTestId('plan-step-0'));

    expect(within(sheet()).getByRole('header', { name: 'Ett helt prov' })).toBeOnTheScreen();
    expect(within(sheet()).getByTestId('step-sheet-reason')).toHaveTextContent(
      'Som det riktiga provet, med frågor från alla områden. Felen du gör blir ditt nästa steg i planen.',
    );
    expect(
      within(sheet())
        .getAllByLabelText(/, /u)
        .map((fact) => fact.props.accessibilityLabel as string),
    ).toEqual(['Frågor, 12, varav 10 räknas', 'Tid, 10 minuter', 'För godkänt, 8 rätt']);
    expect(within(sheet()).queryByTestId('sheet-note')).not.toBeOnTheScreen();

    await fireEvent.press(within(sheet()).getByRole('button', { name: 'Börja provet' }));

    expect(screen.getByRole('header', { name: 'Prov' })).toBeOnTheScreen();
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
      'Frågorna du svarade fel på i provet igår. Du svarar på dem igen och ser förklaringen efter varje svar.',
    );
    expect(
      within(sheet())
        .getAllByLabelText(/ fel$/u)
        .map((fact) => fact.props.accessibilityLabel as string),
    ).toEqual([`${areaName(many)}, 3 fel`, `${areaName(few)}, 2 fel`]);
    expectAccessible();

    await fireEvent.press(within(sheet()).getByRole('button', { name: 'Se de 5 frågorna' }));

    expect(screen.queryByTestId('step-sheet')).not.toBeOnTheScreen();
    expect(screen.getByTestId('question-number')).toHaveTextContent('Fråga 1 av 5');
    const first = exam.questions.find((id) => exam.wrong.includes(id));
    expect(screen.getByTestId(`question-${String(first)}`)).toBeOnTheScreen();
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

    expect(screen.getByTestId('question-number')).toHaveTextContent('Fråga 1 av 12');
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
