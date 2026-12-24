// The rules of the end of a practice session (S44, D-175), which the screen
// only shows.
import { describe, expect, it } from '@jest/globals';
import type { AnswerEvent } from '@teoriproffs/core';

import { eventsBefore, sessionEndOf } from './sessionEnd';

const ids = (count: number, from = 1) =>
  Array.from({ length: count }, (_, index) => `q-${String(from + index)}`);
const published = ids(40);

let clock = 0;
function event(questionId: string, correct: boolean, sessionId: string): AnswerEvent {
  clock += 1;
  return { questionId, correct, sessionId, answeredAt: clock };
}

describe('the end of a practice session', () => {
  it('TC-APP-173 gives the answers in the order they came, and the mistakes that the session leaves in Dina fel', () => {
    const events = [
      event('q-1', false, 'earlier'),
      event('q-2', false, 'now'),
      event('q-3', true, 'now'),
      event('q-1', false, 'now'),
    ];
    const end = sessionEndOf({
      scope: { kind: 'all' },
      sessionId: 'now',
      questions: ['q-1', 'q-2', 'q-3'],
      events,
      offered: published,
      open: published,
      published,
      free: false,
    });

    expect(end.answers).toEqual([false, true, false]);
    expect(end.right).toBe(1);
    expect(end.inMistakes).toBe(2);
    // q-1 was in Dina fel before the session, so only q-2 is new.
    expect(end.added).toBe(1);
    expect(end.mistakes).toBe(2);
    expect(end.noMistakesLeft).toBe(false);
  });

  it('TC-APP-174 shows the gain only from the 20th answer before the session, for its test area', () => {
    const before = ids(19).map((id) => event(id, true, 'earlier'));
    const facts = {
      scope: { kind: 'area' as const, testArea: 'area-2' },
      sessionId: 'now',
      questions: ['q-30'],
      offered: published,
      open: published,
      published,
      free: false,
    };

    const nineteen = sessionEndOf({ ...facts, events: [...before, event('q-30', true, 'now')] });
    expect(nineteen.showsGain).toBe(false);

    const twenty = sessionEndOf({
      ...facts,
      events: [...before, event('q-20', true, 'earlier'), event('q-30', true, 'now')],
    });
    expect(twenty.showsGain).toBe(true);
    expect(twenty.gainArea).toBe('area-2');
    // A new answer to the same question counts as one more, but not in the free version (D-201).
    const again = [...before, event('q-1', false, 'earlier'), event('q-30', true, 'now')];
    expect(sessionEndOf({ ...facts, events: again }).showsGain).toBe(true);
    expect(sessionEndOf({ ...facts, events: again, free: true }).showsGain).toBe(false);
    expect(sessionEndOf({ ...facts, scope: { kind: 'all' }, events: [] }).gainArea).toBeUndefined();
  });

  it('TC-APP-176 says when a session of mistakes leaves no mistake', () => {
    const events = [
      event('q-1', false, 'earlier'),
      event('q-2', false, 'earlier'),
      event('q-1', true, 'now'),
      event('q-2', true, 'now'),
    ];
    const end = sessionEndOf({
      scope: { kind: 'mistakes' },
      sessionId: 'now',
      questions: ['q-1', 'q-2'],
      events,
      offered: published,
      open: published,
      published,
      free: false,
    });

    expect(end.noMistakesLeft).toBe(true);
    expect(end.mistakes).toBe(0);
    expect(end.inMistakes).toBe(0);
  });

  it('TC-APP-174 estimates the share before the session from the answers before it', () => {
    const events = [event('q-1', true, 'earlier'), event('q-2', false, 'now')];
    expect(eventsBefore(events, 'now')).toEqual([events[0]]);
  });
});
