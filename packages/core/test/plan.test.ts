import { describe, expect, it } from 'vitest';

import {
  dailyGoal,
  isProvklar,
  isPaused,
  latestExam,
  minutesLeft,
  momentOfNow,
  nextStep,
  notDone,
  orderOfTheDay,
  planOfTheDay,
  planPhase,
  planRules,
  questionRecords,
  questionsFromAllAreas,
  readinessData,
  repetitionQuestions,
  seededRandom,
  sessionPlan,
  stepMinutes,
  stepTimes,
  todaysSession,
  warmUpQuestions,
  weakQuestions,
  type AnswerEvent,
  type ExamQuestion,
  type MomentState,
  type PlanMoment,
  type PlanStep,
  type SessionRequest,
  type StepTimes,
} from '../src/index.ts';
import { defaultLearnerSettings, simulatedBank, simulatedFormat } from './simulated-learners.ts';

const dayMs = 24 * 60 * 60 * 1000;
const defaults: StepTimes = { lesson: 6, check: 2, question: 0.5, exam: 50 };

/** A moment with one knowledge point of the same name. */
function moment(id: string, testArea: string, plan: number): PlanMoment {
  return { id, testArea, plan, knowledgePoints: [`${id}-kp`] };
}

/** Twelve questions of each moment's knowledge point. */
function questionsOf(moments: readonly PlanMoment[]): ExamQuestion[] {
  return moments.flatMap((m) =>
    Array.from({ length: 12 }, (_, index) => ({
      id: `${m.id}-q${String(index + 1)}`,
      testArea: m.testArea,
      knowledgePoint: `${m.id}-kp`,
    })),
  );
}

function states(entries: Record<string, MomentState>): Map<string, MomentState> {
  return new Map(Object.entries(entries));
}

const six = [
  moment('A1', 'A', 1),
  moment('B1', 'B', 2),
  moment('C1', 'C', 3),
  moment('A2', 'A', 4),
  moment('B2', 'B', 5),
  moment('C2', 'C', 6),
];

describe('the order of the plan and the moment of now (SWR-APP-166, SWR-APP-167)', () => {
  const shares = (a: number, b: number, c: number): Map<string, number> =>
    new Map([
      ['A', a],
      ['B', b],
      ['C', c],
    ]);
  const now = (ranking: readonly string[], done: Map<string, MomentState>, mastery = new Map()) =>
    momentOfNow({ moments: six, states: done, ranking, mastery });

  it('TC-APP-132 follows the plan, then the weakest test area, and keeps the order for the day', () => {
    const first = orderOfTheDay(undefined, {
      today: 1,
      moments: six,
      answers: 10,
      areaShares: shares(0.9, 0.5, 0.3),
    });
    expect(first.ranking).toEqual(['A1', 'B1', 'C1', 'A2', 'B2', 'C2']);
    expect(now(first.ranking, new Map())).toBe('A1');

    const doneA1 = states({ A1: 'understood' });
    const second = orderOfTheDay(undefined, {
      today: 1,
      moments: six,
      answers: 20,
      areaShares: shares(0.8, 0.6, 0.4),
    });
    expect(notDone(second.ranking, doneA1)).toEqual(['C1', 'C2', 'B1', 'B2', 'A2']);
    expect(now(second.ranking, doneA1)).toBe('C1');

    const sameDay = orderOfTheDay(second, {
      today: 1,
      moments: six,
      answers: 25,
      areaShares: shares(0.8, 0.3, 0.6),
    });
    expect(notDone(sameDay.ranking, doneA1)).toEqual(['C1', 'C2', 'B1', 'B2', 'A2']);

    const newDay = orderOfTheDay(sameDay, {
      today: 2,
      moments: six,
      answers: 30,
      areaShares: shares(0.8, 0.3, 0.6),
    });
    expect(notDone(newDay.ranking, doneA1)).toEqual(['B1', 'B2', 'C1', 'C2', 'A2']);

    const allDone = states({
      A1: 'understood',
      B1: 'partly understood',
      C1: 'understood',
      A2: 'understood',
      B2: 'understood',
      C2: 'not understood',
    });
    expect(now(newDay.ranking, allDone)).toBe('B1');

    const allUnderstood = new Map<string, MomentState>(six.map((m) => [m.id, 'understood']));
    const mastery = new Map([
      ['A1', 0.9],
      ['B1', 0.8],
      ['C1', 0.85],
      ['A2', 0.6],
      ['B2', 0.7],
      ['C2', 0.95],
    ]);
    expect(now(newDay.ranking, allUnderstood, mastery)).toBe('A2');
  });

  it('TC-APP-132 makes the order again once the learner reaches 20 answers during the day', () => {
    const morning = orderOfTheDay(undefined, {
      today: 1,
      moments: six,
      answers: 0,
      areaShares: shares(0.5, 0.5, 0.5),
    });
    const after = orderOfTheDay(morning, {
      today: 1,
      moments: six,
      answers: 20,
      areaShares: shares(0.8, 0.6, 0.4),
    });
    expect(after.ranking.slice(0, 2)).toEqual(['C1', 'C2']);
  });
});

/** An exam simulation that ends at `at`, with `wrong` answers wrong and others right. */
function examEvents(questions: readonly string[], wrong: ReadonlySet<string>, at: number) {
  return questions.map((questionId, index): AnswerEvent => ({
    questionId,
    correct: !wrong.has(questionId),
    sessionId: 'exam-1',
    answeredAt: at - (questions.length - index) * 20_000,
  }));
}

describe('the next step (SWR-APP-169, SWR-APP-171, SWR-APP-180)', () => {
  const questions = questionsOf(six);
  const today = 100;
  const examAt = (today - 1) * dayMs;
  const wrong = ['A1-q1', 'A1-q2', 'A1-q3', 'B1-q1', 'B1-q2', 'B1-q3'];
  const examQuestions = [...wrong, 'C1-q1', 'A2-q1', 'B2-q1', 'C2-q1'];
  const exam = examEvents(examQuestions, new Set(wrong), examAt);
  const practice = wrong.map((questionId, index): AnswerEvent => ({
    questionId,
    correct: true,
    sessionId: 'practice-1',
    answeredAt: examAt + 60_000 * (index + 1),
  }));
  const base = {
    moments: six,
    states: new Map<string, MomentState>(),
    ranking: six.map((m) => m.id),
    mastery: new Map<string, number>(),
    level: 'some' as const,
    today,
    todayStart: today * dayMs,
    testDay: today + 40,
    firstStepTaken: true,
    examInProgress: false,
    lastStudyDay: today - 1,
    provklar: false,
    likelyAtPass: false,
    latestExam: undefined,
    checkedAt: new Map<string, number>(),
    weak: [] as string[],
  };

  it('TC-APP-133 proposes each step of the chart of the next step', () => {
    expect(nextStep({ ...base, testDay: today })).toEqual({ kind: 'warm-up', questions: 10 });
    expect(nextStep({ ...base, lastStudyDay: today - 15 })).toEqual({
      kind: 'warm-up',
      questions: 10,
    });
    expect(nextStep({ ...base, provklar: true })).toEqual({ kind: 'repetition', questions: 10 });

    const exams = new Set(['exam-1']);
    const unpractised = latestExam(questions, six, exam, exams, new Map());
    expect(unpractised?.moments).toEqual(['A1', 'B1']);
    const training = { ...base, testDay: today + 10, latestExam: unpractised };
    expect(nextStep(training)).toEqual({ kind: 'mistakes', questions: wrong });
    // The mistakes of an exam come first also 40 days before the test.
    expect(nextStep({ ...base, latestExam: unpractised })).toEqual({
      kind: 'mistakes',
      questions: wrong,
    });

    // A question left without an answer is a mistake too, as in the exam's result.
    const leftOpen = new Map([['exam-1', ['C1-q2']]]);
    const open = latestExam(questions, six, exam, exams, leftOpen);
    expect(open?.moments).toEqual(['A1', 'B1', 'C1']);
    expect(nextStep({ ...base, latestExam: open })).toEqual({
      kind: 'mistakes',
      questions: [...wrong, 'C1-q2'],
    });

    const practised = latestExam(questions, six, [...exam, ...practice], exams, new Map());
    expect(nextStep({ ...training, latestExam: practised })).toEqual({
      kind: 'checks',
      moments: ['A1', 'B1'],
    });

    const checked = new Map([
      ['A1', examAt + dayMs / 2],
      ['B1', examAt + dayMs / 2],
    ]);
    expect(
      nextStep({
        ...training,
        latestExam: practised,
        checkedAt: checked,
        states: states({ A1: 'partly understood', B1: 'understood' }),
      }),
    ).toEqual({ kind: 'exam' });

    expect(nextStep({ ...base, likelyAtPass: true })).toEqual({ kind: 'exam' });
    const everyChecked = states({
      A1: 'understood',
      B1: 'understood',
      C1: 'partly understood',
      A2: 'understood',
      B2: 'not understood',
      C2: 'understood',
    });
    expect(nextStep({ ...base, states: everyChecked })).toEqual({ kind: 'exam' });
    expect(nextStep(base)).toEqual({ kind: 'moment', moment: 'A1', lesson: false });
    expect(nextStep({ ...base, examInProgress: true })).toBeUndefined();
  });

  it('TC-APP-133 takes the weakest spot as the first step of the day', () => {
    const gaps = states({ A1: 'understood', B1: 'partly understood', C1: 'not understood' });
    const yesterday = new Map([['C1', (today - 1) * dayMs + 3_600_000]]);
    const weak = Array.from({ length: 12 }, (_, index) => `A1-q${String(index + 1)}`);
    const first = { ...base, states: gaps, checkedAt: yesterday, weak, firstOfDay: true };
    expect(nextStep(first)).toEqual({ kind: 'moment', moment: 'C1', lesson: true });

    const checkedToday = new Map([['C1', today * dayMs + 3_600_000]]);
    expect(nextStep({ ...first, checkedAt: checkedToday })).toEqual({
      kind: 'weak',
      questions: weak.slice(0, 10),
    });
    expect(nextStep({ ...first, checkedAt: checkedToday, weak: weak.slice(0, 9) })).toEqual({
      kind: 'moment',
      moment: 'A2',
      lesson: false,
    });
    expect(nextStep({ ...first, firstOfDay: false })).toEqual({
      kind: 'moment',
      moment: 'A2',
      lesson: false,
    });
  });

  it('TC-APP-133 counts the learner as provklar only with the answers that the estimate needs', () => {
    const simulatedQuestions = simulatedBank(defaultLearnerSettings);
    const answer = (ids: readonly string[]): AnswerEvent[] =>
      ids.map((questionId, index) => ({
        questionId,
        correct: true,
        sessionId: 's',
        answeredAt: index,
      }));
    const perArea = (count: number, area: number): string[] =>
      simulatedQuestions
        .filter((q) => q.testArea === `area-${String(area)}`)
        .slice(0, count)
        .map((q) => q.id);
    const short = [30, 30, 30, 30, 29].flatMap((count, index) => perArea(count, index + 1));
    const enough = [30, 30, 30, 30, 30].flatMap((count, index) => perArea(count, index + 1));
    const request = (ids: readonly string[]) => ({
      questions: simulatedQuestions,
      events: answer(ids),
      now: 0,
      format: simulatedFormat,
    });
    expect(short).toHaveLength(149);
    expect(isProvklar(readinessData(request(short)).needed, 0.92)).toBe(false);
    expect(isProvklar(readinessData(request(enough)).needed, 0.92)).toBe(true);
    expect(isProvklar(readinessData(request(enough)).needed, 0.89)).toBe(false);
  });

  it('TC-APP-264 proposes the exam that the level asks for before everything but the warm-up of the test day (SWR-APP-319)', () => {
    const asked = { ...base, level: 'soon' as const, examAsked: true };
    expect(nextStep(asked)).toEqual({ kind: 'exam' });
    expect(nextStep({ ...asked, testDay: undefined })).toEqual({ kind: 'exam' });
    // Also with the mistakes of an earlier exam left, when provklar, with weak spots and after a long break.
    const unpractised = latestExam(questions, six, exam, new Set(['exam-1']), new Map());
    expect(nextStep({ ...asked, latestExam: unpractised })).toEqual({ kind: 'exam' });
    expect(nextStep({ ...asked, provklar: true })).toEqual({ kind: 'exam' });
    expect(nextStep({ ...asked, firstOfDay: true, weak: Array(10).fill('q') })).toEqual({
      kind: 'exam',
    });
    expect(nextStep({ ...asked, lastStudyDay: today - 15 })).toEqual({ kind: 'exam' });

    expect(nextStep({ ...asked, testDay: today })).toEqual({ kind: 'warm-up', questions: 10 });
    expect(nextStep({ ...asked, examInProgress: true })).toBeUndefined();
    // Once an exam is submitted, the plan goes on by its order.
    expect(nextStep({ ...asked, examAsked: false, latestExam: unpractised })).toEqual({
      kind: 'mistakes',
      questions: wrong,
    });
  });

  it('TC-APP-133 gives the first step that the level gives before it is taken', () => {
    const first = { ...base, firstStepTaken: false };
    expect(nextStep({ ...first, level: 'begun' })).toEqual({
      kind: 'moment',
      moment: 'A1',
      lesson: true,
    });
    expect(nextStep({ ...first, level: 'some' })).toEqual({ kind: 'questions', questions: 20 });
    expect(nextStep({ ...first, level: 'soon' })).toEqual({ kind: 'exam' });
  });
});

describe('the daily goal (SWR-APP-050)', () => {
  it('TC-APP-038 divides the minutes left by the days left', () => {
    const goal = (testDay: number | undefined, left: number, provklar = false) =>
      dailyGoal({ today: 0, testDay, minutesLeft: left, provklar }).minutes;
    expect(goal(40, 910)).toBe(25);
    expect(goal(40, 800)).toBe(20);
    expect(goal(10, 0)).toBe(10);
    expect(goal(2, 900)).toBe(120);
    expect(goal(0, 300)).toBe(120);
    expect(goal(40, 910, true)).toBe(10);
    expect(goal(undefined, 910)).toBe(15);
  });
});

/** A plan of 60 moments whose test areas take turns, starting with the basic rules. */
const areas = ['traffic-rules', 'vehicle', 'environment', 'traffic-safety', 'personal'];
const sixty = Array.from({ length: 60 }, (_, index) =>
  moment(index === 0 ? 'basic-rules' : `m${String(index + 1)}`, areas[index % 5] ?? '', index + 1),
);

describe('the daily goal kept for the day (SWR-APP-050)', () => {
  const day = 200;
  const understood = new Map<string, MomentState>(
    sixty.slice(0, 20).map((m) => [m.id, 'understood']),
  );
  const plan = (request: Partial<Parameters<typeof planOfTheDay>[0]>) =>
    planOfTheDay({
      level: 'some',
      today: day,
      todayStart: day * dayMs,
      now: day * dayMs + 9 * 60 * 60 * 1000,
      testDay: day + 40,
      questions: questionsOf(sixty),
      events: [],
      examSessionIds: new Set(),
      leftOpen: new Map(),
      format: {
        ...simulatedFormat,
        questionsPerTestArea: Object.fromEntries(areas.map((area) => [area, 14])),
      },
      moments: sixty,
      states: new Map(),
      checkedAt: new Map(),
      minutesByDay: new Map(),
      activities: [],
      firstStepTaken: true,
      examInProgress: false,
      keptOrder: undefined,
      keptGoal: undefined,
      ...request,
    });

  it('TC-APP-038 holds the goal during the day, and sets it again on a new day and for a new test date', () => {
    const first = plan({});
    expect(first.minutesLeft).toBe(910);
    expect(first.goal.minutes).toBe(25);

    // 20 moments understood leave 770 minutes, but the goal holds for the day.
    const later = plan({ states: understood, keptGoal: first.keptGoal });
    expect(later.minutesLeft).toBe(770);
    expect(later.goal.minutes).toBe(25);

    const next = plan({
      today: day + 1,
      todayStart: (day + 1) * dayMs,
      now: (day + 1) * dayMs,
      states: understood,
      keptGoal: later.keptGoal,
    });
    expect(next.goal.minutes).toBe(20);

    const moved = plan({
      today: day + 1,
      todayStart: (day + 1) * dayMs,
      now: (day + 1) * dayMs,
      testDay: day + 30,
      states: understood,
      keptGoal: next.keptGoal,
    });
    expect(moved.goal.minutes).toBe(30);
  });
});

describe('the weak questions (SWR-APP-204)', () => {
  const now = 100 * dayMs;
  const daysAgo = (days: number) => now - days * dayMs;
  const answer = (questionId: string, correct: boolean, answeredAt: number): AnswerEvent => ({
    questionId,
    correct,
    sessionId: 's',
    answeredAt,
  });
  const ids = ['q1', 'q2', 'q3', 'q4', 'q5', 'q6'];
  const scope = ids.map((id) => ({ id, testArea: 'a', knowledgePoint: id }));
  const events = [
    answer('q3', false, daysAgo(9)),
    answer('q4', false, daysAgo(9)),
    answer('q3', false, daysAgo(8)),
    answer('q4', false, daysAgo(8)),
    answer('q3', true, daysAgo(7)),
    answer('q5', true, daysAgo(7)),
    answer('q3', true, daysAgo(6)),
    answer('q4', true, daysAgo(5)),
    answer('q5', true, daysAgo(4)),
    answer('q1', false, daysAgo(3)),
    answer('q2', false, daysAgo(1)),
  ];

  it('TC-APP-160 takes the wrong answers, the oldest first, and then the low mastery, the lowest first', () => {
    const records = questionRecords(events);
    expect(records.get('q3')?.mastery).toBe(0.7890625);
    expect(records.get('q4')?.mastery).toBe(0.578125);
    expect(records.get('q5')?.mastery).toBe(0.90625);
    // The fifth was right both times, so it is no weak spot, however long ago it was.
    expect(records.get('q5')?.intervalDays).toBe(18);

    expect(weakQuestions({ scope, events, now })).toEqual(['q1', 'q2', 'q4', 'q3']);

    const once = [...events, answer('q1', true, now)];
    expect(questionRecords(once).get('q1')?.mastery).toBe(0.65625);
    const tomorrow = now + dayMs;
    expect(weakQuestions({ scope, events: once, now: tomorrow })).toEqual(['q2', 'q4', 'q1', 'q3']);

    const twice = [...once, answer('q1', true, now + 60_000)];
    expect(questionRecords(twice).get('q1')?.mastery).toBe(0.828125);
    expect(weakQuestions({ scope, events: twice, now: now + 60_000 })).toEqual(['q2', 'q4', 'q3']);
  });

  it('TC-APP-249 puts the questions of this sitting after the others, so that two steps are not about the same ones', () => {
    // q1 and q2 come again half an hour ago, wrong once more, and q5 is right as before.
    const again = [
      ...events,
      answer('q1', false, now - 30 * 60_000),
      answer('q2', false, now - 29 * 60_000),
      answer('q5', true, now - 28 * 60_000),
    ];
    const request = { scope, events: again, now };
    expect(weakQuestions(request)).toEqual(['q4', 'q3', 'q1', 'q2']);
    // The warm-up takes those that were right, and q5 last. The repetition takes everything, those three last.
    expect(warmUpQuestions(request, seededRandom(1), 2)).not.toContain('q5');
    for (const seed of [1, 2, 3, 4]) {
      const three = repetitionQuestions(request, seededRandom(seed), 3);
      expect(three.toSorted()).toEqual(['q3', 'q4', 'q6']);
      expect(repetitionQuestions(request, seededRandom(seed), 10).toSorted()).toEqual(ids);
    }
    // Two hours later the mistakes come first again.
    expect(weakQuestions({ ...request, now: now + 2 * 60 * 60_000 }).slice(0, 2)).toEqual([
      'q1',
      'q2',
    ]);
  });

  const area = (name: string, count: number) =>
    Array.from({ length: count }, (_, index) => ({
      id: `${name}${String(index)}`,
      testArea: name,
      knowledgePoint: `${name}-rule${String(index % 5)}`,
    }));
  const inArea = (picked: readonly string[], name: string) =>
    picked.filter((id) => id.startsWith(name)).length;

  it('TC-APP-148 takes the 20 questions of the first step of a learner who has studied some from each test area in turn', () => {
    const all = [...area('a', 2), ...area('b', 5), ...area('c', 10)];
    const picked = questionsFromAllAreas(all, [], seededRandom(3), 9);
    expect(new Set(picked).size).toBe(9);
    expect(['a', 'b', 'c'].map((name) => inArea(picked, name))).toEqual([2, 4, 3]);
    expect(questionsFromAllAreas(all, [], seededRandom(3))).toHaveLength(17);
  });

  it('TC-APP-249 takes new questions for a step from all areas, and then those had longest ago, with the areas mixed', () => {
    const all = [...area('a', 10), ...area('b', 10)];
    // The first eight of each area have an answer, a0 and b0 longest ago.
    const had = ['a', 'b'].flatMap((name) =>
      Array.from({ length: 8 }, (_, index) =>
        answer(`${name}${String(index)}`, true, daysAgo(20 - index)),
      ),
    );
    const picked = questionsFromAllAreas(all, had, seededRandom(4), 8);
    expect(picked.toSorted()).toEqual(['a0', 'a1', 'a8', 'a9', 'b0', 'b1', 'b8', 'b9']);
    // The areas take turns.
    const areas = picked.map((id) => id.slice(0, 1));
    expect(areas.every((name, place) => name !== areas[place - 1])).toBe(true);
    // Another start gives other questions while there are enough new ones.
    const orders = [1, 2, 3, 4].map((seed) =>
      questionsFromAllAreas(all, [], seededRandom(seed), 8).join(' '),
    );
    expect(new Set(orders).size).toBe(4);
  });

  it('fills a warm-up with questions answered right, and a repetition with as many as Din plan asks (D-168)', () => {
    const random = seededRandom(7);
    const request = { scope, events, now };
    expect([...warmUpQuestions(request, random)].sort()).toEqual(['q3', 'q4', 'q5']);
    expect(warmUpQuestions(request, random, 2)).toHaveLength(2);
    expect(new Set(repetitionQuestions(request, random))).toEqual(new Set(ids));
    expect(repetitionQuestions(request, random, 4)).toHaveLength(4);
  });
});

describe('the minutes left and the goal from the first day (SWR-APP-050, SWR-APP-189)', () => {
  const left = (
    level: 'begun' | 'some' | 'soon',
    testDay: number,
    done: Map<string, MomentState> = new Map(),
    weak = 0,
  ) =>
    minutesLeft({
      level,
      moments: sixty,
      states: done,
      today: 0,
      testDay,
      times: defaults,
      weak,
      examTraining: testDay <= 14,
    });
  const goal = (testDay: number, minutes: number) =>
    dailyGoal({ today: 0, testDay, minutesLeft: minutes, provklar: false });

  it('TC-APP-149 gives Elin, Amina and Noah a goal from the first day', () => {
    expect(left('some', 35)).toBe(910);
    expect(goal(35, 910).minutes).toBe(30);

    const twenty = new Map<string, MomentState>(
      sixty.slice(40).map((m, index) => [m.id, index < 10 ? 'partly understood' : 'understood']),
    );
    expect(left('some', 20, twenty)).toBe(280 + 130 + 490);
    expect(goal(20, 900).minutes).toBe(45);

    expect(left('soon', 10)).toBe(350);
    expect(goal(10, 350).minutes).toBe(35);
    expect(left('soon', 10, twenty, 30)).toBe(350 + 130 + 15);

    expect(left('begun', 90)).toBe(1270);
    expect(goal(90, 1270).minutes).toBe(15);
    expect(dailyGoal({ today: 0, testDay: undefined, minutesLeft: 0, provklar: false })).toEqual({
      minutes: 15,
    });
  });
});

describe("today's session (SWR-APP-187, SWR-APP-188)", () => {
  const questions = questionsOf(sixty);
  const today = 200;
  const full = (request: Partial<SessionRequest>): SessionRequest => ({
    moments: sixty,
    states: new Map(),
    ranking: sixty.map((m) => m.id),
    mastery: new Map(),
    level: 'some',
    today,
    todayStart: today * dayMs,
    testDay: today + 35,
    firstStepTaken: true,
    examInProgress: false,
    lastStudyDay: today,
    provklar: false,
    likelyAtPass: false,
    latestExam: undefined,
    checkedAt: new Map(),
    weak: [],
    goal: 30,
    studiedToday: 0,
    warmedUpToday: false,
    times: defaults,
    ...request,
  });
  const session = (request: Partial<SessionRequest>): PlanStep[] => todaysSession(full(request));
  const minutes = (steps: readonly PlanStep[]) =>
    steps.reduce((sum, step) => sum + stepMinutes(step, defaults), 0);

  it('TC-APP-148 plans Noah, Elin and Amina as the approved design shows them', () => {
    const noah = { level: 'begun' as const, testDay: undefined, goal: 15, lastStudyDay: undefined };
    const noahFirst = session({ ...noah, firstStepTaken: false });
    expect(noahFirst).toEqual([{ kind: 'moment', moment: 'basic-rules', lesson: true }]);
    expect(minutes(noahFirst)).toBe(13);
    expect(
      session({ ...noah, studiedToday: 13, states: states({ 'basic-rules': 'understood' }) }),
    ).toEqual([]);

    const elinOrder = orderOfTheDay(undefined, {
      today,
      moments: sixty,
      answers: 20,
      areaShares: new Map(areas.map((area) => [area, area === 'traffic-safety' ? 0.4 : 0.7])),
    });
    const elin = { ranking: elinOrder.ranking, studiedToday: 10 };
    const elinSession = session(elin);
    expect(elinSession).toEqual(
      ['m4', 'm9', 'm14'].map((id) => ({ kind: 'moment', moment: id, lesson: false })),
    );
    expect(10 + minutes(elinSession)).toBe(31);

    const after = session({ ...elin, studiedToday: 17, states: states({ m4: 'understood' }) });
    expect(after).toEqual(
      ['m9', 'm14'].map((id) => ({ kind: 'moment', moment: id, lesson: false })),
    );
    expect(session({ ...elin, studiedToday: 30 })).toEqual([]);
    // Once the session is done, the next step is there for a learner who wants more.
    expect(sessionPlan(full({ ...elin, studiedToday: 30 })).following).toEqual({
      kind: 'moment',
      moment: 'm4',
      lesson: false,
    });

    const examAt = (today - 1) * dayMs;
    const behind = ['m2', 'm3', 'm5', 'm6', 'm7', 'm8'];
    const wrong = behind.flatMap((id, index) =>
      Array.from({ length: index < 3 ? 4 : 3 }, (_, n) => `${id}-q${String(n + 1)}`),
    );
    const right = ['m10', 'm11', 'm12', 'm13', 'm15'].flatMap((id) =>
      Array.from({ length: 12 }, (_, n) => `${id}-q${String(n + 1)}`),
    );
    const exam = latestExam(
      questions,
      sixty,
      examEvents([...wrong, ...right].slice(0, 70), new Set(wrong), examAt),
      new Set(['exam-1']),
      new Map(),
    );
    expect(exam?.unpractised).toHaveLength(21);
    const amina = {
      level: 'soon' as const,
      testDay: today + 10,
      goal: 35,
      latestExam: exam,
      lastStudyDay: today - 1,
    };
    const aminaSession = session(amina);
    expect(aminaSession).toEqual([
      { kind: 'mistakes', questions: wrong },
      { kind: 'checks', moments: behind },
    ]);
    expect(aminaSession.map((step) => stepMinutes(step, defaults))).toEqual([10.5, 12]);
    expect(minutes(aminaSession) + 50).toBe(72.5);
    // The exam would take the day far over the goal, so it comes the next day (SWR-APP-190).
    expect(sessionPlan(full(amina)).following).toEqual({ kind: 'exam' });
    expect(sessionPlan(full({ ...amina, testDay: today })).following).toBeUndefined();
    expect(session({ ...amina, testDay: today })).toEqual([{ kind: 'warm-up', questions: 10 }]);
    expect(minutes(session({ ...amina, testDay: today }))).toBe(5);
    expect(session({ ...amina, testDay: today, warmedUpToday: true })).toEqual([]);

    const examDay = session({ ...elin, studiedToday: 0, testDay: today + 14 });
    expect(examDay).toEqual([{ kind: 'exam' }]);
    expect(minutes(examDay)).toBe(50);
  });

  it('TC-APP-264 plans the exam that the level asks for whatever its minutes (SWR-APP-319)', () => {
    const asked = { level: 'soon' as const, examAsked: true, goal: 15 };
    expect(session({ ...asked, studiedToday: 0 })).toEqual([{ kind: 'exam' }]);
    expect(session({ ...asked, studiedToday: 5 })).toEqual([{ kind: 'exam' }]);
    expect(session({ ...asked, studiedToday: 40 })).toEqual([{ kind: 'exam' }]);
    // An exam that the plan itself comes to waits for the next day.
    expect(session({ level: 'soon', goal: 15, studiedToday: 5, testDay: today + 14 })).toEqual([]);
  });

  it('TC-APP-148 plans Noah from what the app keeps', () => {
    const plan = planOfTheDay({
      level: 'begun',
      today,
      todayStart: today * dayMs,
      now: today * dayMs + 17 * 60 * 60 * 1000,
      testDay: undefined,
      questions,
      events: [],
      examSessionIds: new Set(),
      leftOpen: new Map(),
      format: {
        ...simulatedFormat,
        questionsPerTestArea: Object.fromEntries(areas.map((a) => [a, 14])),
      },
      moments: sixty,
      states: new Map(),
      checkedAt: new Map(),
      minutesByDay: new Map(),
      activities: [],
      firstStepTaken: false,
      examInProgress: false,
      keptOrder: undefined,
      keptGoal: undefined,
    });
    expect(plan.goal.minutes).toBe(15);
    expect(plan.phase).toBe('getting started');
    expect(plan.paused).toBe(false);
    expect(plan.momentOfNow).toBe('basic-rules');
    expect(plan.session).toEqual([{ kind: 'moment', moment: 'basic-rules', lesson: true }]);
  });

  it("takes the learner's own mean minutes after three of a kind in 14 days", () => {
    const lessons = [7, 8, 9].map((minutes, index) => ({
      activity: 'lesson' as const,
      day: today - index,
      minutes,
    }));
    const old = { activity: 'check' as const, day: today - 14, minutes: 9 };
    const checks = [1, 1, old].map((item, index) =>
      typeof item === 'number'
        ? { activity: 'check' as const, day: today - index, minutes: 1 }
        : item,
    );
    const practice = [
      { activity: 'practice' as const, day: today, minutes: 10, questions: 20 },
      { activity: 'warm-up' as const, day: today - 1, minutes: 4, questions: 10 },
      { activity: 'mistakes' as const, day: today - 2, minutes: 6, questions: 10 },
    ];
    expect(stepTimes(simulatedFormat, [...lessons, ...checks, ...practice], today)).toEqual({
      lesson: 8,
      check: planRules.checkMinutes,
      question: 0.5,
      exam: 50,
    });
  });
});

describe('the phase (SWR-APP-191)', () => {
  it('TC-APP-150 follows the test day, the answers, provklar and the likely score', () => {
    const phase = (request: Partial<Parameters<typeof planPhase>[0]>) =>
      planPhase({
        today: 0,
        testDay: 30,
        answers: 200,
        provklar: false,
        likelyAtPass: false,
        allMomentsDone: false,
        ...request,
      });
    expect(phase({ testDay: 0 })).toBe('test day');
    expect(phase({ answers: 19 })).toBe('getting started');
    expect(phase({ provklar: true })).toBe('keeping in form');
    expect(phase({ testDay: 14 })).toBe('exam training');
    expect(phase({ likelyAtPass: true })).toBe('exam training');
    expect(phase({ allMomentsDone: true })).toBe('exam training');
    expect(phase({})).toBe('moments');
    expect(phase({ testDay: undefined, provklar: true })).toBe('keeping in form');
  });
});

describe("the plan's pause (SWR-APP-193)", () => {
  const today = 100;
  const studied = (from: number, to: number) =>
    new Map(Array.from({ length: to - from + 1 }, (_, index) => [from + index, 30]));

  it('TC-APP-152 pauses after 3 days without study and never says the learner is behind', () => {
    expect(isPaused(studied(80, 96), today)).toBe(true);
    expect(isPaused(studied(80, 97), today)).toBe(false);
    expect(isPaused(studied(100, 100), today)).toBe(false);
    expect(isPaused(new Map(), today)).toBe(false);
    expect(isPaused(new Map([[90, 0]]), today)).toBe(false);
  });
});
