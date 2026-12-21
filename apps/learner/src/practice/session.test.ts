import { describe, expect, it } from '@jest/globals';
import { seededRandom, type AnswerEvent } from '@kortklar/core';

import {
  nextQuestion,
  scopeFromParams,
  scopeParams,
  sessionCounts,
  sessionQuestions,
  studyActivityOf,
  type PracticeScope,
} from './session';

const questions = [
  { id: 'q1', testArea: 'rules' },
  { id: 'q2', testArea: 'rules' },
  { id: 'q3', testArea: 'safety' },
  { id: 'q4', testArea: 'safety' },
];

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
    expect(sessionQuestions({ kind: 'all' }, questions, [])).toEqual(['q1', 'q2', 'q3', 'q4']);
    expect(sessionQuestions({ kind: 'area', testArea: 'safety' }, questions, [])).toEqual([
      'q3',
      'q4',
    ]);
  });

  it('practises only the questions whose most recent answer was wrong (SWR-APP-008)', () => {
    const events = [
      answer('q1', false, 1),
      answer('q2', false, 2),
      answer('q2', true, 3),
      answer('q3', true, 4),
      answer('q4', false, 5),
    ];

    expect(sessionQuestions({ kind: 'mistakes' }, questions, events)).toEqual(['q1', 'q4']);
  });

  it('leaves out the questions that the release on the device no longer has', () => {
    const events = [answer('removed', false, 1), answer('q1', false, 2)];

    expect(sessionQuestions({ kind: 'mistakes' }, questions, events)).toEqual(['q1']);
  });

  it('practises only the saved questions that the release still has (SWR-APP-007)', () => {
    expect(sessionQuestions({ kind: 'saved' }, questions, [], ['q4', 'removed', 'q2'])).toEqual([
      'q2',
      'q4',
    ]);
    expect(sessionQuestions({ kind: 'saved' }, questions, [])).toEqual([]);
  });
});

describe('the next question', () => {
  it('stays in the chosen test area', () => {
    const scope: PracticeScope = { kind: 'area', testArea: 'rules' };
    const ids = sessionQuestions(scope, questions, []);
    const random = seededRandom(7);
    const events: AnswerEvent[] = [];

    for (let index = 0; index < 20; index += 1) {
      const id = nextQuestion(
        { scope, questions: ids, events, sessionId: 'now', now: start + index * 1000 },
        random,
      );
      expect(['q1', 'q2']).toContain(id);
      events.push(answer(id ?? '', true, index, 'now'));
    }
  });

  it('ends a session of mistakes when each mistake has been answered right', () => {
    const scope: PracticeScope = { kind: 'mistakes' };
    const earlier = [answer('q1', false, 1), answer('q3', false, 2)];
    const ids = sessionQuestions(scope, questions, earlier);
    const random = seededRandom(1);
    const now = start + day;

    const first = nextQuestion(
      { scope, questions: ids, events: earlier, sessionId: 'now', now },
      random,
    );
    expect(['q1', 'q3']).toContain(first);

    // Wrong again: the question stays in the session.
    const wrongAgain = [...earlier, answer(first ?? '', false, 60 * 24 + 1, 'now')];
    const second = nextQuestion(
      { scope, questions: ids, events: wrongAgain, sessionId: 'now', now },
      random,
    );
    expect(['q1', 'q3']).toContain(second);

    const allRight = [
      ...wrongAgain,
      answer('q1', true, 60 * 24 + 2, 'now'),
      answer('q3', true, 60 * 24 + 3, 'now'),
    ];
    expect(
      nextQuestion({ scope, questions: ids, events: allRight, sessionId: 'now', now }, random),
    ).toBeUndefined();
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
  });
});

describe('the scope in the route', () => {
  it('carries every kind of scope there and back', () => {
    const scopes: PracticeScope[] = [
      { kind: 'all' },
      { kind: 'area', testArea: 'traffic-rules' },
      { kind: 'mistakes' },
      { kind: 'saved' },
    ];
    for (const scope of scopes) expect(scopeFromParams(scopeParams(scope))).toEqual(scope);
  });

  it('practises all test areas for anything else', () => {
    expect(scopeFromParams({})).toEqual({ kind: 'all' });
    expect(scopeFromParams({ scope: 'area' })).toEqual({ kind: 'all' });
    expect(scopeFromParams({ scope: 'other' })).toEqual({ kind: 'all' });
    expect(scopeFromParams({ scope: ['mistakes', 'all'] })).toEqual({ kind: 'mistakes' });
  });
});
