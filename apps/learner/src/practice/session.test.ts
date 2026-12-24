import { describe, expect, it } from '@jest/globals';
import { seededRandom, type AnswerEvent, type ExamQuestion } from '@teoriproffs/core';

import {
  bringsNew,
  leftToAnswer,
  nextQuestion,
  scopeAfter,
  scopeFromParams,
  scopeParams,
  sessionCounts,
  sessionQuestions,
  studyActivityOf,
  type PracticeScope,
  type PracticeStep,
} from './session';

const question = (id: string, testArea: string): ExamQuestion => ({
  id,
  testArea,
  knowledgePoint: `rule of ${id}`,
});
const questions = [
  question('q1', 'rules'),
  question('q2', 'rules'),
  question('q3', 'safety'),
  question('q4', 'safety'),
];
/** The questions with the IDs, in their order. */
const those = (...ids: string[]) =>
  ids.flatMap((id) => questions.find((candidate) => candidate.id === id) ?? []);

const day = 24 * 60 * 60 * 1000;
const start = Date.UTC(2026, 11, 10, 9);

function answer(
  questionId: string,
  correct: boolean,
  minutes: number,
  sessionId = 'earlier',
): AnswerEvent {
  return { questionId, correct, sessionId, answeredAt: start + minutes * 60_000 };
}

describe('the questions of a session', () => {
  it('practises every question of the package, or those of one test area (SWR-APP-001)', () => {
    expect(sessionQuestions({ kind: 'all' }, questions, [])).toEqual(questions);
    expect(sessionQuestions({ kind: 'area', testArea: 'safety' }, questions, [])).toEqual(
      those('q3', 'q4'),
    );
  });

  it('practises only the questions whose most recent answer was wrong (SWR-APP-008)', () => {
    const events = [
      answer('q1', false, 1),
      answer('q2', false, 2),
      answer('q2', true, 3),
      answer('q3', true, 4),
      answer('q4', false, 5),
    ];

    expect(sessionQuestions({ kind: 'mistakes' }, questions, events)).toEqual(those('q1', 'q4'));
  });

  it('leaves out the questions that the release on the device no longer has', () => {
    const events = [answer('removed', false, 1), answer('q1', false, 2)];

    expect(sessionQuestions({ kind: 'mistakes' }, questions, events)).toEqual(those('q1'));
  });

  it("practises the questions that Din plan chose for a step, in the plan's order (S32)", () => {
    const scope: PracticeScope = {
      kind: 'step',
      step: 'weak',
      questions: ['q4', 'removed', 'q1'],
    };

    expect(sessionQuestions(scope, questions, [])).toEqual(those('q4', 'q1'));
  });

  it('practises the questions missed in an exam, in its order (SWR-APP-245)', () => {
    const scope: PracticeScope = { kind: 'exam', questions: ['q4', 'removed', 'q1'] };

    expect(sessionQuestions(scope, questions, [])).toEqual(those('q4', 'q1'));
  });

  it('practises only the saved questions that the release still has (SWR-APP-007)', () => {
    expect(sessionQuestions({ kind: 'saved' }, questions, [], ['q4', 'removed', 'q2'])).toEqual(
      those('q2', 'q4'),
    );
    expect(sessionQuestions({ kind: 'saved' }, questions, [])).toEqual([]);
  });
});

describe('the few questions of the free version (SWR-APP-264)', () => {
  it('TC-APP-222 takes the questions left to answer first, and all of them once each has an answer', () => {
    const events = [answer('q1', false, 1), answer('q3', true, 2)];
    expect(leftToAnswer(questions, events)).toEqual(those('q2', 'q4'));
    expect(leftToAnswer(questions, [])).toEqual(questions);
    expect(
      leftToAnswer(questions, [...events, answer('q2', true, 3), answer('q4', true, 4)]),
    ).toEqual(questions);
  });

  it.each<[PracticeScope, boolean]>([
    [{ kind: 'all' }, true],
    [{ kind: 'area', testArea: 'rules' }, true],
    [{ kind: 'step', step: 'questions', questions: ['q1'] }, true],
    [{ kind: 'step', step: 'mistakes', questions: ['q1'] }, false],
    [{ kind: 'step', step: 'warm-up', questions: ['q1'] }, false],
    [{ kind: 'exam', questions: ['q1'] }, false],
    [{ kind: 'mistakes' }, false],
    [{ kind: 'saved' }, false],
  ])('knows which sessions bring new questions: %j %s', (scope, brings) => {
    expect(bringsNew(scope)).toBe(brings);
  });
});

describe('the next question', () => {
  it('stays in the chosen test area', () => {
    const scope: PracticeScope = { kind: 'area', testArea: 'rules' };
    const own = sessionQuestions(scope, questions, []);
    const random = seededRandom(7);
    const events: AnswerEvent[] = [];

    for (let index = 0; index < 20; index += 1) {
      const id = nextQuestion(
        { scope, questions: own, events, sessionId: 'now', now: start + index * 1000 },
        random,
      );
      expect(['q1', 'q2']).toContain(id);
      events.push(answer(id ?? '', true, index, 'now'));
    }
  });

  it('ends a session of mistakes when each mistake has been answered right', () => {
    const scope: PracticeScope = { kind: 'mistakes' };
    const earlier = [answer('q1', false, 1), answer('q3', false, 2)];
    const own = sessionQuestions(scope, questions, earlier);
    const random = seededRandom(1);
    const now = start + day;

    const first = nextQuestion(
      { scope, questions: own, events: earlier, sessionId: 'now', now },
      random,
    );
    expect(['q1', 'q3']).toContain(first);

    // Wrong again: the question stays in the session.
    const wrongAgain = [...earlier, answer(first ?? '', false, 60 * 24 + 1, 'now')];
    const second = nextQuestion(
      { scope, questions: own, events: wrongAgain, sessionId: 'now', now },
      random,
    );
    expect(['q1', 'q3']).toContain(second);

    const allRight = [
      ...wrongAgain,
      answer('q1', true, 60 * 24 + 2, 'now'),
      answer('q3', true, 60 * 24 + 3, 'now'),
    ];
    expect(
      nextQuestion({ scope, questions: own, events: allRight, sessionId: 'now', now }, random),
    ).toBeUndefined();
  });

  it("takes the questions of a step of Din plan once each, in the plan's order", () => {
    const scope: PracticeScope = { kind: 'step', step: 'warm-up', questions: ['q3', 'q1'] };
    const random = seededRandom(1);
    const request = { scope, questions: those('q3', 'q1'), sessionId: 'now', now: start };

    expect(nextQuestion({ ...request, events: [answer('q3', true, 1)] }, random)).toBe('q3');
    // A wrong answer does not come back: the plan takes it into its next steps.
    const once = [answer('q3', false, 2, 'now')];
    expect(nextQuestion({ ...request, events: once }, random)).toBe('q1');
    expect(
      nextQuestion({ ...request, events: [...once, answer('q1', true, 3, 'now')] }, random),
    ).toBeUndefined();
  });

  it('takes the questions missed in an exam once each, and goes on with those that are left (SWR-APP-245)', () => {
    const scope: PracticeScope = { kind: 'exam', questions: ['q3', 'q1'] };
    const random = seededRandom(1);
    const request = { scope, questions: those('q3', 'q1'), sessionId: 'now', now: start };

    // The wrong answer that the exam itself left does not count as an answer of the session.
    expect(nextQuestion({ ...request, events: [answer('q3', false, 1, 'exam')] }, random)).toBe(
      'q3',
    );
    const once = [answer('q3', false, 2, 'now')];
    expect(nextQuestion({ ...request, events: once }, random)).toBe('q1');
    expect(scopeAfter(scope, ['q1'])).toEqual({ kind: 'exam', questions: ['q1'] });
    expect(
      nextQuestion({ ...request, events: [...once, answer('q1', true, 3, 'now')] }, random),
    ).toBeUndefined();
    expect(scopeAfter(scope, [])).toEqual({ kind: 'all' });
  });

  it('has none when the scope is empty', () => {
    expect(
      nextQuestion(
        { scope: { kind: 'all' }, questions: [], events: [], sessionId: 'now', now: start },
        seededRandom(1),
      ),
    ).toBeUndefined();
  });
});

describe('the counts of a session', () => {
  it('counts only the answers of the session', () => {
    const events = [
      answer('q1', true, 1),
      answer('q1', true, 2, 'now'),
      answer('q2', false, 3, 'now'),
      answer('q3', true, 4, 'now'),
    ];

    expect(sessionCounts(events, 'now')).toEqual({ answered: 3, correct: 2 });
  });
});

describe('the study time of a session (SWR-APP-173, SWR-APP-197)', () => {
  it('counts as the practice of mistakes or of saved questions, or otherwise as practice', () => {
    expect(studyActivityOf({ kind: 'all' })).toBe('practice');
    expect(studyActivityOf({ kind: 'area', testArea: 'rules' })).toBe('practice');
    expect(studyActivityOf({ kind: 'mistakes' })).toBe('mistakes');
    expect(studyActivityOf({ kind: 'saved' })).toBe('saved');
    expect(studyActivityOf({ kind: 'exam', questions: ['q1'] })).toBe('mistakes');
  });

  it("counts a step of Din plan as a warm-up, as the practice of an exam's mistakes, or as practice", () => {
    const step = (kind: PracticeStep): PracticeScope => ({
      kind: 'step',
      step: kind,
      questions: [],
    });
    expect(studyActivityOf(step('warm-up'))).toBe('warm-up');
    expect(studyActivityOf(step('mistakes'))).toBe('mistakes');
    expect(studyActivityOf(step('repetition'))).toBe('practice');
    expect(studyActivityOf(step('weak'))).toBe('practice');
    expect(studyActivityOf(step('questions'))).toBe('practice');
  });
});

describe('the scope in the route', () => {
  it('carries every kind of scope there and back', () => {
    const scopes: PracticeScope[] = [
      { kind: 'all' },
      { kind: 'area', testArea: 'traffic-rules' },
      { kind: 'mistakes' },
      { kind: 'saved' },
      { kind: 'step', step: 'repetition', questions: ['q1', 'q2', 'q3'] },
      { kind: 'exam', questions: ['q2', 'q1'] },
    ];
    for (const scope of scopes) expect(scopeFromParams(scopeParams(scope))).toEqual(scope);
  });

  it('practises all test areas for anything else', () => {
    expect(scopeFromParams({})).toEqual({ kind: 'all' });
    expect(scopeFromParams({ scope: 'area' })).toEqual({ kind: 'all' });
    expect(scopeFromParams({ scope: 'other' })).toEqual({ kind: 'all' });
    expect(scopeFromParams({ scope: ['mistakes', 'all'] })).toEqual({ kind: 'mistakes' });
    expect(scopeFromParams({ scope: 'step', step: 'other', questions: 'q1' })).toEqual({
      kind: 'all',
    });
    expect(scopeFromParams({ scope: 'step', step: 'weak', questions: '' })).toEqual({
      kind: 'all',
    });
    expect(scopeFromParams({ scope: 'exam', questions: '' })).toEqual({ kind: 'all' });
  });
});
