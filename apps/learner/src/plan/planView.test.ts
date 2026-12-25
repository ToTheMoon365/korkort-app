// What Din plan (S32) shows of the plan: the head, the phase, today's session
// and the practice of a step, from facts made by hand, so that each rule is
// checked apart from the store and the texts.
import { describe, expect, it } from '@jest/globals';
import { parseRelease } from '@teoriproffs/content-schema';
import { seededRandom, type Plan } from '@teoriproffs/core';

import { bundledReleases } from '../content/releases';
import type { PlanFacts } from './planFacts';
import {
  foldOf,
  headOf,
  mistakesByArea,
  opensOnTap,
  phaseOf,
  practiceOf,
  reasonOf,
  roadOf,
  sessionOf,
} from './planView';

const today = 100;

/** A learner on day 100 without a test date who has not studied, with `change` over it. */
function factsOf(
  change: Partial<Omit<PlanFacts, 'plan'>> & { plan?: Partial<Plan> } = {},
): PlanFacts {
  const plan: Plan = {
    order: { day: today, byArea: false, ranking: [] },
    momentOfNow: undefined,
    answers: 0,
    likely: { expected: 0, low: 0, high: 0, probability: 0, areas: [] },
    provklar: false,
    likelyAtPass: false,
    phase: 'getting started',
    paused: false,
    times: { lesson: 6, check: 2, question: 0.5, exam: 50 },
    weak: [],
    minutesLeft: undefined,
    goal: { minutes: 15 },
    keptGoal: { day: today, testDay: undefined, goal: { minutes: 15 } },
    studiedToday: 0,
    next: undefined,
    session: [],
    following: undefined,
    ...change.plan,
  };
  return {
    today,
    testDay: undefined,
    moments: [],
    momentSigns: new Map(),
    states: new Map(),
    doneToday: [],
    lastStudyDay: undefined,
    provklarSince: undefined,
    answers: 0,
    share: 0,
    examInProgress: undefined,
    examAsked: false,
    latestExamDay: undefined,
    latestExamId: undefined,
    level: 'begun',
    free: undefined,
    ...change,
    plan,
  };
}

describe('the head of Din plan (SWR-APP-194, D-167, D-168)', () => {
  it('TC-APP-153 says what holds now: the test day, provklar, the test date, or no test date', () => {
    expect(headOf(factsOf()).title).toBe('none');
    expect(headOf(factsOf({ testDay: today + 47 }))).toMatchObject({
      title: 'date',
      daysLeft: 47,
    });
    const provklar = { plan: { provklar: true }, provklarSince: today - 1 };
    expect(headOf(factsOf({ ...provklar, testDay: today + 2 }))).toMatchObject({
      title: 'provklar',
      daysLeft: 2,
      provklarSince: today - 1,
    });
    expect(headOf(factsOf({ ...provklar, testDay: today })).title).toBe('test day');
  });

  it('TC-APP-153 states the last day of study and the minutes of today when the plan is paused', () => {
    const paused = { plan: { paused: true, goal: { minutes: 20 } }, lastStudyDay: today - 4 };
    expect(headOf(factsOf(paused)).pause).toEqual({
      lastStudyDay: today - 4,
      daysAgo: 4,
      minutes: 20,
    });
    // On the test day, today's session is the warm-up alone.
    expect(
      headOf(
        factsOf({
          ...paused,
          testDay: today,
          plan: { ...paused.plan, session: [{ kind: 'warm-up', questions: 10 }] },
        }),
      ).pause?.minutes,
    ).toBe(5);
    expect(headOf(factsOf({ lastStudyDay: today - 4 })).pause).toBeUndefined();
  });
});

describe('the phase shown (SWR-APP-192)', () => {
  const moments = [{ id: 'm1' }, { id: 'm2' }, { id: 'm3' }, { id: 'm4' }];
  const states = new Map([['m1', 'understood' as const]]);
  const phase = (plan: Pick<Plan, 'phase' | 'answers'>, testDay?: number) =>
    phaseOf({ plan, today, testDay, moments, states });

  it('TC-APP-151 places the phase among the five and fills it as far as the learner has come', () => {
    expect(phase({ phase: 'getting started', answers: 10 })).toEqual({ index: 0, share: 0.5 });
    expect(phase({ phase: 'moments', answers: 40 })).toEqual({ index: 1, share: 0.25 });
    expect(phase({ phase: 'exam training', answers: 40 }, today + 10)).toEqual({
      index: 2,
      share: 4 / 14,
    });
    expect(phase({ phase: 'exam training', answers: 40 })).toEqual({ index: 2, share: 0.25 });
    expect(phase({ phase: 'keeping in form', answers: 90 })).toEqual({ index: 3, share: 1 });
    expect(phase({ phase: 'test day', answers: 90 }, today)).toEqual({ index: 4, share: 1 });
  });
});

describe("today's session shown (SWR-APP-190, D-168)", () => {
  it('TC-APP-151 shows the steps done today, then the planned steps with their minutes', () => {
    const session = sessionOf(
      factsOf({
        plan: {
          phase: 'moments',
          studiedToday: 6.6,
          goal: { minutes: 20 },
          session: [
            { kind: 'moment', moment: 'm2', lesson: false },
            { kind: 'moment', moment: 'm3', lesson: true },
          ],
        },
        doneToday: [{ kind: 'check', moment: 'm1', state: 'understood' }],
      }),
    );
    expect(session.rows).toEqual([
      { kind: 'done', done: { kind: 'check', moment: 'm1', state: 'understood' } },
      {
        kind: 'planned',
        step: { kind: 'moment', moment: 'm2', lesson: false },
        minutes: 7,
        first: true,
        locked: false,
      },
      {
        kind: 'planned',
        step: { kind: 'moment', moment: 'm3', lesson: true },
        minutes: 13,
        first: false,
        locked: false,
      },
    ]);
    expect(session).toMatchObject({ studied: 7, goal: 20, finished: false, testDay: false });
    expect(session.start).toEqual({ kind: 'moment', moment: 'm2', lesson: false });
  });

  it('TC-APP-151 shows the steps of repetition of a learner who is provklar as one step (D-168)', () => {
    const repetition = { kind: 'repetition' as const, questions: 10 };
    const session = sessionOf(
      factsOf({ plan: { provklar: true, session: [repetition, repetition] } }),
    );
    expect(session.rows).toEqual([
      {
        kind: 'planned',
        step: { kind: 'repetition', questions: 20 },
        minutes: 10,
        first: true,
        locked: false,
      },
    ]);
  });

  it('TC-APP-151 says that the exam comes the next day when it would follow the session', () => {
    const session = sessionOf(
      factsOf({
        plan: {
          session: [
            { kind: 'mistakes', questions: Array.from({ length: 21 }, (_, n) => `q${String(n)}`) },
          ],
          following: { kind: 'exam' },
        },
      }),
    );
    expect(session.rows[0]).toMatchObject({ minutes: 11, first: true });
    expect(session.examTomorrow).toBe(50);
    expect(session.more).toBeUndefined();
  });

  it('TC-APP-151 says when the session is done, with the next step for a learner who wants more', () => {
    const next = { kind: 'moment' as const, moment: 'm4', lesson: false };
    const session = sessionOf(
      factsOf({ plan: { studiedToday: 21, goal: { minutes: 20 }, following: next } }),
    );
    expect(session).toMatchObject({ finished: true, examTomorrow: undefined, start: next });
    expect(session.more).toEqual({ step: next, minutes: 7 });
  });

  it('holds the warm-up on the test day, and continues an exam in progress', () => {
    const warmUp = { kind: 'warm-up' as const, questions: 10 };
    expect(sessionOf(factsOf({ testDay: today, plan: { session: [warmUp] } }))).toMatchObject({
      testDay: true,
      start: warmUp,
    });
    expect(sessionOf(factsOf({ examInProgress: 'exam-1' })).start).toEqual({ kind: 'exam' });
  });
});

describe('the plan in the free version (SWR-APP-266, D-193)', () => {
  /** The free version with three moments, two questions left to answer and its exam not taken. */
  const free = {
    moments: new Set(['m1', 'm2', 'm3']),
    questions: new Set(['q1', 'q2']),
    newQuestions: 2,
    exam: { questions: 10, minutes: 7, taken: false },
  };
  const freeMoment = { kind: 'moment' as const, moment: 'm2', lesson: true };
  const lockedMoment = { kind: 'moment' as const, moment: 'm4', lesson: true };
  const steps = (facts: Parameters<typeof factsOf>[0]) =>
    sessionOf(factsOf(facts)).rows.map((row) =>
      row.kind === 'planned' ? [row.step.kind, row.locked] : row.kind,
    );

  it('TC-APP-224 takes the steps that are free first, and those of Hela vägen last with their lock', () => {
    const session = sessionOf(
      factsOf({ free, plan: { session: [lockedMoment, { kind: 'exam' }, freeMoment] } }),
    );
    expect(session.rows).toMatchObject([
      { step: { kind: 'exam' }, first: true, locked: false },
      { step: freeMoment, first: false, locked: false },
      { step: lockedMoment, first: false, locked: true },
    ]);
    expect(session).toMatchObject({ start: { kind: 'exam' }, startLocked: false });
  });

  it('TC-APP-224 keeps of a step only what the free version has of it', () => {
    const session = sessionOf(
      factsOf({
        free,
        plan: {
          session: [
            { kind: 'mistakes', questions: ['q2', 'q8', 'q9'] },
            { kind: 'checks', moments: ['m4', 'm1'] },
            { kind: 'questions', questions: 20 },
            { kind: 'weak', questions: ['q8', 'q9'] },
          ],
        },
      }),
    );
    expect(session.rows).toMatchObject([
      { step: { kind: 'mistakes', questions: ['q2'] }, locked: false },
      { step: { kind: 'checks', moments: ['m1'] }, locked: false },
      { step: { kind: 'questions', questions: 2 }, locked: false },
      // Nothing of this step is free, so it stands whole, with its lock.
      { step: { kind: 'weak', questions: ['q8', 'q9'] }, locked: true },
    ]);
  });

  it('TC-APP-224 leads to what is left to try before it meets a lock: the questions, and then the exam', () => {
    const session = [lockedMoment];
    expect(steps({ free, plan: { session } })).toEqual([
      ['questions', false],
      ['moment', true],
    ]);
    expect(steps({ free: { ...free, newQuestions: 0 }, plan: { session } })).toEqual([
      ['exam', false],
      ['moment', true],
    ]);
    const tried = { ...free, newQuestions: 0, exam: { ...free.exam, taken: true } };
    expect(sessionOf(factsOf({ free: tried, plan: { session } }))).toMatchObject({
      rows: [{ step: lockedMoment, first: true, locked: true }],
      start: lockedMoment,
      startLocked: true,
    });
  });

  it('TC-APP-224 does the same for the learner who wants more once the session is done', () => {
    const plan = { studiedToday: 21, following: lockedMoment };
    expect(sessionOf(factsOf({ free, plan }))).toMatchObject({
      finished: true,
      more: { step: { kind: 'questions', questions: 2 }, minutes: 1 },
      startLocked: false,
    });
    const tried = { ...free, newQuestions: 0, exam: { ...free.exam, taken: true } };
    expect(sessionOf(factsOf({ free: tried, plan }))).toMatchObject({
      start: lockedMoment,
      startLocked: true,
    });
  });

  it('TC-APP-224 adds nothing to try on the test day, and promises no whole exam for the next day', () => {
    expect(sessionOf(factsOf({ free, testDay: today })).start).toBeUndefined();
    const plan = { session: [freeMoment], following: { kind: 'exam' as const } };
    expect(sessionOf(factsOf({ free, plan })).examTomorrow).toBeUndefined();
  });
});

describe('the steps done today folded (SWR-APP-205, D-169)', () => {
  it('TC-APP-161 folds two or more steps done into one row with their number, the states of their checks and the latest two parts', () => {
    expect(foldOf([])).toBeUndefined();
    expect(foldOf([{ kind: 'check', moment: 'm1', state: 'understood' }])).toBeUndefined();
    expect(
      foldOf([
        { kind: 'check', moment: 'm1', state: 'partly understood' },
        { kind: 'check', moment: 'm2', state: 'understood' },
        { kind: 'activity', activity: 'practice', id: 'p1', questions: 10 },
        { kind: 'check', moment: 'm3', state: 'understood' },
        { kind: 'activity', activity: 'exam', id: 'e1', questions: 65 },
      ]),
    ).toEqual({
      count: 5,
      states: [
        { state: 'understood', count: 2 },
        { state: 'partly understood', count: 1 },
      ],
      front: 'exam',
      back: 'book',
    });
  });

  it('TC-APP-161 counts no state without a check, and draws one part twice when every step was done there', () => {
    expect(
      foldOf([
        { kind: 'activity', activity: 'warm-up', id: 'w1', questions: 10 },
        { kind: 'activity', activity: 'mistakes', id: 'm1', questions: 21 },
      ]),
    ).toEqual({ count: 2, states: [], front: 'practice', back: 'practice' });
  });

  it("TC-APP-161 gives today's session the row of the steps done from the second", () => {
    const one = { kind: 'check', moment: 'm1', state: 'not understood' } as const;
    expect(sessionOf(factsOf({ doneToday: [one] })).fold).toBeUndefined();
    expect(sessionOf(factsOf({ doneToday: [one, one] })).fold).toEqual({
      count: 2,
      states: [{ state: 'not understood', count: 2 }],
      front: 'book',
      back: 'book',
    });
  });
});

describe('the practice of a step (SWR-APP-187)', () => {
  const offered = ['a', 'b', 'c'].flatMap((area) =>
    Array.from({ length: 10 }, (_, n) => ({
      id: `${area}${String(n)}`,
      testArea: area,
      knowledgePoint: `rule ${area}${String(n)}`,
    })),
  );
  const random = seededRandom(5);

  it('practises the questions that the plan named, and fills the others when the step starts', () => {
    expect(practiceOf({ kind: 'weak', questions: ['a1', 'b2'] }, offered, [], 0, random)).toEqual({
      kind: 'step',
      step: 'weak',
      questions: ['a1', 'b2'],
    });
    const first = practiceOf({ kind: 'questions', questions: 20 }, offered, [], 0, random);
    expect(first?.kind === 'step' ? first.questions : []).toHaveLength(20);
    const repetition = practiceOf({ kind: 'repetition', questions: 20 }, offered, [], 0, random);
    expect(repetition?.kind === 'step' ? repetition.questions : []).toHaveLength(20);
    expect(
      practiceOf({ kind: 'moment', moment: 'm1', lesson: true }, offered, [], 0, random),
    ).toBeUndefined();
  });
});

describe('the reasons of the steps (SWR-APP-207, D-170)', () => {
  const moment = (id: string, testArea: string) =>
    ({ id, testArea }) as PlanFacts['moments'][number];
  const moments = [moment('m1', 'rules'), moment('m2', 'safety')];
  const byArea = {
    order: { day: today, byArea: true, ranking: ['m1', 'm2'] },
    likely: {
      expected: 40,
      low: 36,
      high: 44,
      probability: 0.2,
      areas: [
        { testArea: 'safety', expectedShare: 0.7 },
        { testArea: 'rules', expectedShare: 0.5 },
      ],
    },
  } as Partial<Plan>;

  it("TC-APP-163 gives a moment not done its test area as the weakest once the plan ranks by area, and the plan's order before", () => {
    const step = (id: string) => ({ kind: 'moment', moment: id, lesson: false }) as const;
    expect(reasonOf(step('m1'), factsOf({ moments }))).toEqual({
      kind: 'plan order',
      lesson: false,
    });
    expect(reasonOf(step('m1'), factsOf({ moments, plan: byArea }))).toEqual({
      kind: 'weakest area',
      area: 'rules',
      lesson: false,
    });
    expect(reasonOf(step('m2'), factsOf({ moments, plan: byArea }))).toEqual({
      kind: 'area order',
      area: 'safety',
      lesson: false,
    });
  });

  it('TC-APP-163 gives a moment that has a check what its latest check showed', () => {
    const states = new Map([
      ['m1', 'partly understood' as const],
      ['m2', 'not understood' as const],
    ]);
    expect(
      reasonOf({ kind: 'moment', moment: 'm1', lesson: false }, factsOf({ moments, states })),
    ).toEqual({ kind: 'check showed', state: 'partly understood', lesson: false });
    expect(
      reasonOf({ kind: 'moment', moment: 'm2', lesson: true }, factsOf({ moments, states })),
    ).toEqual({ kind: 'check showed', state: 'not understood', lesson: true });
  });

  it('TC-APP-163 names the day of the exam behind its mistakes and the checks of their moments', () => {
    const mistakes = { kind: 'mistakes', questions: ['q1'] } as const;
    const checks = { kind: 'checks', moments: ['m1'] } as const;
    expect(reasonOf(mistakes, factsOf({ latestExamDay: today }))).toEqual({
      kind: 'mistakes',
      day: 'today',
    });
    expect(reasonOf(mistakes, factsOf({ latestExamDay: today - 1 }))).toEqual({
      kind: 'mistakes',
      day: 'yesterday',
    });
    expect(reasonOf(checks, factsOf({ latestExamDay: today - 5 }))).toEqual({
      kind: 'checks',
      day: 'earlier',
    });
  });

  it('TC-APP-163 gives each other step the reason of its kind', () => {
    expect(reasonOf({ kind: 'exam' }, factsOf())).toEqual({
      kind: 'exam',
      ongoing: false,
      asked: false,
    });
    expect(reasonOf({ kind: 'exam' }, factsOf({ examInProgress: 'e1' }))).toEqual({
      kind: 'exam',
      ongoing: true,
      asked: false,
    });
    expect(reasonOf({ kind: 'exam' }, factsOf({ examAsked: true }))).toEqual({
      kind: 'exam',
      ongoing: false,
      asked: true,
    });
    expect(reasonOf({ kind: 'questions', questions: 20 }, factsOf())).toEqual({
      kind: 'questions',
    });
    expect(reasonOf({ kind: 'warm-up', questions: 10 }, factsOf({ testDay: today }))).toEqual({
      kind: 'warm-up',
      testDay: true,
    });
    expect(reasonOf({ kind: 'warm-up', questions: 10 }, factsOf())).toEqual({
      kind: 'warm-up',
      testDay: false,
    });
    expect(reasonOf({ kind: 'repetition', questions: 20 }, factsOf())).toEqual({
      kind: 'repetition',
    });
    expect(reasonOf({ kind: 'weak', questions: ['q1'] }, factsOf())).toEqual({ kind: 'weak' });
  });
});

describe('the facts of a step and the rows that open (SWR-APP-208, SWR-APP-209, D-170)', () => {
  it('TC-APP-164 counts the mistakes of an exam by test area, the most first, and a tie in the order of the package', () => {
    const areaOf = new Map([
      ['q1', 'environment'],
      ['q2', 'rules'],
      ['q3', 'rules'],
      ['q4', 'rules'],
      ['q5', 'environment'],
      ['q6', 'safety'],
      ['q7', 'safety'],
    ]);
    expect(
      mistakesByArea(['q1', 'q2', 'q3', 'q4', 'q5', 'q6', 'q7', 'unknown'], areaOf, [
        'rules',
        'safety',
        'environment',
      ]),
    ).toEqual([
      { area: 'rules', count: 3 },
      { area: 'safety', count: 2 },
      { area: 'environment', count: 2 },
    ]);
  });

  it('TC-APP-165 opens every planned step, a moment done and an exam submitted today, and nothing else', () => {
    const planned = {
      kind: 'planned',
      step: { kind: 'exam' },
      minutes: 50,
      first: true,
      locked: false,
    } as const;
    const done = (row: Parameters<typeof opensOnTap>[0] & { kind: 'done' }) => row;
    expect(opensOnTap(planned)).toBe(true);
    expect(
      opensOnTap(
        done({ kind: 'done', done: { kind: 'check', moment: 'm1', state: 'understood' } }),
      ),
    ).toBe(true);
    expect(
      opensOnTap(
        done({
          kind: 'done',
          done: { kind: 'activity', activity: 'exam', id: 'e1', questions: 12 },
        }),
      ),
    ).toBe(true);
    expect(
      opensOnTap(
        done({
          kind: 'done',
          done: { kind: 'activity', activity: 'practice', id: 'p1', questions: 10 },
        }),
      ),
    ).toBe(false);
  });
});

describe('the road of the plan (SWR-APP-165, D-166)', () => {
  // The nine moments of the test package, the first understood and the second not.
  const moments =
    bundledReleases()
      .map(parseRelease)
      .find((release) => release.package.id === 'test')?.moments ?? [];
  const ids = moments.map((moment) => moment.id);
  const roadFacts = (change: Partial<Omit<PlanFacts, 'plan'>> = {}) =>
    factsOf({
      moments,
      states: new Map([
        [ids[0] ?? '', 'understood'],
        [ids[1] ?? '', 'not understood'],
      ]),
      ...change,
      plan: {
        order: { day: today, byArea: false, ranking: [...ids.slice(1), ...ids.slice(0, 1)] },
        momentOfNow: ids[2],
      },
    });

  it('TC-APP-131 counts the moments behind by state and puts the next four after the moment of now', () => {
    const road = roadOf(roadFacts());

    expect(road).toMatchObject({ total: 9, understood: 1, partly: 0, not: 1, more: 2 });
    expect(road?.now).toEqual({
      step: { kind: 'moment', moment: ids[2], lesson: true },
      minutes: 13,
      testArea: moments[2]?.testArea,
      locked: false,
    });
    expect(road?.ahead.map((moment) => moment.step.moment)).toEqual(ids.slice(3, 7));
  });

  it('TC-APP-224 shows the moments of Hela vägen locked in the free version (SWR-APP-266)', () => {
    const free = {
      moments: new Set(ids.slice(0, 3)),
      questions: new Set<string>(),
      newQuestions: 0,
      exam: { questions: 10, minutes: 7, taken: true },
    };
    const road = roadOf(roadFacts({ free }));
    expect(road?.now).toMatchObject({ step: { moment: ids[2] }, locked: false });
    expect(road?.ahead.map((moment) => moment.locked)).toEqual([true, true, true, true]);
  });

  it('TC-APP-131 gives the exam training ahead of a test day more than 14 days away, and the days left nearer it', () => {
    expect(roadOf(roadFacts({ testDay: today + 20 }))?.test).toEqual({
      day: today + 20,
      daysLeft: 20,
      trainingFrom: today + 6,
    });
    expect(roadOf(roadFacts({ testDay: today + 14 }))?.test).toEqual({
      day: today + 14,
      daysLeft: 14,
      trainingFrom: undefined,
    });
    expect(roadOf(roadFacts({ testDay: today - 1 }))?.test).toBeUndefined();
    expect(roadOf(factsOf())).toBeUndefined();
  });
});
