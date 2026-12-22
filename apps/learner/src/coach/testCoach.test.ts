// The test coach of a development build (D-177): its updates, as the
// gateway streams them, and its count of the free questions of the day.
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';

import { clearStoredChoices } from '../test/device';

import type { CoachUpdate } from './client';
import {
  askTestCoach,
  freeQuestions,
  testQuestionsLeft,
  thinkingTime,
  wordTime,
} from './testCoach';

const morning = new Date(2026, 11, 22, 9, 0);
const nextDay = new Date(2026, 11, 23, 0, 30);

/** Asks the test coach and lets its time pass until its last update. */
async function updatesOf(answer: string, at: Date, signal = new AbortController().signal) {
  const updates: CoachUpdate[] = [];
  const asking = (async () => {
    for await (const update of askTestCoach(answer, signal, () => at)) updates.push(update);
  })();
  await jest.advanceTimersByTimeAsync(thinkingTime + 10 * wordTime);
  await asking;
  return updates;
}

beforeEach(() => {
  clearStoredChoices();
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('the test coach (SWR-APP-228, SWR-APP-229)', () => {
  it('writes its answer word by word after the wait, and counts the question', async () => {
    expect(testQuestionsLeft(morning)).toBe(freeQuestions);

    expect(await updatesOf('Inte igång än.', morning)).toEqual([
      { type: 'text', text: 'Inte ' },
      { type: 'text', text: 'igång ' },
      { type: 'text', text: 'än.' },
      { type: 'end', questionsLeft: 2 },
    ]);
    expect(testQuestionsLeft(morning)).toBe(2);
  });

  it("refuses a question after the day's last, as the gateway does, until the next day", async () => {
    for (const left of [2, 1, 0]) {
      expect((await updatesOf('Svar.', morning)).at(-1)).toEqual({
        type: 'end',
        questionsLeft: left,
      });
    }
    expect(await updatesOf('Svar.', morning)).toEqual([
      { type: 'error', error: 'daily-limit', questionsLeft: 0 },
    ]);

    expect(testQuestionsLeft(nextDay)).toBe(freeQuestions);
    expect((await updatesOf('Svar.', nextDay)).at(-1)).toEqual({ type: 'end', questionsLeft: 2 });
  });

  it('ends its answer when the learner leaves, and the question still counts', async () => {
    const leaving = new AbortController();
    const updates: CoachUpdate[] = [];
    const asking = (async () => {
      for await (const update of askTestCoach(
        'Ett svar i flera ord.',
        leaving.signal,
        () => morning,
      )) {
        updates.push(update);
      }
    })();
    await jest.advanceTimersByTimeAsync(thinkingTime + wordTime);
    leaving.abort();
    await jest.advanceTimersByTimeAsync(10 * wordTime);
    await asking;

    expect(updates).toEqual([
      { type: 'text', text: 'Ett ' },
      { type: 'text', text: 'svar ' },
    ]);
    expect(testQuestionsLeft(morning)).toBe(2);
  });
});
