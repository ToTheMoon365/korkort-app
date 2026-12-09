import { describe, expect, it } from 'vitest';

import {
  adaptiveGroups,
  defaultMasteryThreshold,
  mistakes,
  nextAdaptiveQuestion,
  questionRecords,
  seededRandom,
  type AnswerEvent,
  type Random,
} from '../src/index.ts';

const second = 1000;
const hour = 60 * 60 * second;
const day = 24 * hour;
const start = Date.UTC(2026, 11, 1, 9);

function answer(
  questionId: string,
  correct: boolean,
  sessionId: string,
  answeredAt: number,
): AnswerEvent {
  return { questionId, correct, sessionId, answeredAt };
}

function ids(prefix: string, count: number): string[] {
  return Array.from({ length: count }, (_, index) => `${prefix}-${String(index + 1)}`);
}

/**
 * Runs `count` questions of adaptive practice in one session. Each question is
 * answered with `isCorrect`, and its event is added to `events`.
 */
function practise(run: {
  scope: readonly string[];
  events: AnswerEvent[];
  sessionId: string;
  startAt: number;
  count: number;
  random: Random;
  isCorrect: (questionId: string) => boolean;
  threshold?: number;
}): string[] {
  const shown: string[] = [];
  for (let index = 0; index < run.count; index += 1) {
    const now = run.startAt + index * 10 * second;
    const request = { ...run, now, threshold: run.threshold ?? defaultMasteryThreshold };
    const id = nextAdaptiveQuestion(request, run.random);
    if (id === undefined) throw new Error('The session offered no question.');
    shown.push(id);
    run.events.push(answer(id, run.isCorrect(id), run.sessionId, now));
  }
  return shown;
}

describe('mistakes', () => {
  it('TC-APP-006 puts only the questions whose last answer was wrong in a mistakes session', () => {
    const events = [
      answer('q1', false, 's1', start),
      answer('q2', true, 's1', start + second),
      answer('q3', false, 's1', start + 2 * second),
      answer('q2', false, 's2', start + day),
      answer('q3', true, 's2', start + day + second),
    ];
    expect(mistakes(events, ['q1', 'q2', 'q3', 'q4'])).toEqual(['q1', 'q2']);
  });

  it('leaves out questions that the installed release no longer contains', () => {
    const events = [answer('gone', false, 's1', start), answer('q1', false, 's1', start + second)];
    expect(mistakes(events, ['q1'])).toEqual(['q1']);
  });
});

describe('mastery estimate', () => {
  it('TC-APP-019 stays between 0 and 1, follows only its own answers, and moves only in the direction of each answer', () => {
    const random = seededRandom(19);
    const faults: string[] = [];
    for (let history = 0; history < 10_000; history += 1) {
      const length = 1 + Math.floor(random() * 20);
      const events: AnswerEvent[] = [];
      let records = questionRecords(events);
      for (let index = 0; index < length; index += 1) {
        const questionId = `q${String(Math.floor(random() * 3))}`;
        const correct = random() < 0.6;
        const before = records.get(questionId)?.mastery;
        const session = `s${String(Math.floor(index / 5))}`;
        events.push(answer(questionId, correct, session, start + index * second));
        records = questionRecords(events);
        const after = records.get(questionId)?.mastery ?? Number.NaN;
        if (!(after >= 0 && after <= 1)) faults.push(`${String(history)}: ${String(after)}`);
        if (before !== undefined && (correct ? after < before : after > before)) {
          faults.push(
            `${String(history)}: ${String(before)} to ${String(after)} after ${String(correct)}`,
          );
        }
      }
      for (const [questionId, record] of records) {
        const own = events.filter((event) => event.questionId === questionId);
        if (questionRecords(own).get(questionId)?.mastery !== record.mastery) {
          faults.push(`${String(history)}: ${questionId} depends on other questions`);
        }
      }
    }
    expect(faults).toEqual([]);
  });

  it('needs one right answer at the first try, or two in a row after a wrong one, to stop a question being weak', () => {
    const mastery = (...answers: boolean[]) =>
      questionRecords(
        answers.map((correct, index) => answer('q', correct, 's', start + index * second)),
      ).get('q')?.mastery ?? 0;
    expect(mastery(true)).toBeGreaterThanOrEqual(defaultMasteryThreshold);
    expect(mastery(false, true)).toBeLessThan(defaultMasteryThreshold);
    expect(mastery(false, true, true)).toBeGreaterThanOrEqual(defaultMasteryThreshold);
  });

  it('takes the events in the order they were answered, whatever order they arrive in', () => {
    const events = [
      answer('q1', false, 's1', start),
      answer('q1', true, 's2', start + day),
      answer('q1', true, 's3', start + 2 * day),
    ];
    expect(questionRecords(events.toReversed())).toEqual(questionRecords(events));
  });
});

describe('adaptive selection', () => {
  const now = start + 10 * day;
  const due = ids('due', 5);
  const low = ids('low', 5);
  const middle = ids('middle', 5);
  const mastered = ids('mastered', 25);
  const unanswered = ids('new', 25);
  const scope = [...due, ...low, ...middle, ...mastered, ...unanswered];

  /** 5 due, 5 weak at 0.578125, 5 weak at 0.65625 and 50 others, all from earlier sessions. */
  function history(): AnswerEvent[] {
    return [
      // Wrong in an earlier session, so due at once.
      ...due.slice(0, 3).map((id) => answer(id, false, 'earlier', now - day)),
      // Right twice, the last time 5 days ago, so the interval of 3 days has passed.
      ...due
        .slice(3)
        .flatMap((id) => [
          answer(id, true, 'week-before', now - 9 * day),
          answer(id, true, 'earlier', now - 5 * day),
        ]),
      // Wrong, wrong and right within the hour: 0.578125, due tomorrow.
      ...low.flatMap((id) => [
        answer(id, false, 'earlier', now - 3 * hour),
        answer(id, false, 'earlier', now - 2 * hour),
        answer(id, true, 'earlier', now - hour),
      ]),
      // Wrong and right within the hour: 0.65625, due tomorrow.
      ...middle.flatMap((id) => [
        answer(id, false, 'earlier', now - 2 * hour),
        answer(id, true, 'earlier', now - hour),
      ]),
      // Right twice: 0.90625, due in 3 days.
      ...mastered
        .slice(0, 15)
        .flatMap((id) => [
          answer(id, true, 'earlier', now - 2 * hour),
          answer(id, true, 'earlier', now - hour),
        ]),
      // Right at the first try: 0.8125, due tomorrow.
      ...mastered.slice(15).map((id) => answer(id, true, 'earlier', now - hour)),
    ];
  }

  it('TC-APP-020 selects due and weak questions first, and others only when none of those are left', () => {
    for (const [threshold, weak] of [
      [0.8, [...low, ...middle]],
      [0.6, low],
    ] as const) {
      const shown = practise({
        scope,
        events: history(),
        sessionId: 'today',
        startAt: now,
        count: 20,
        random: seededRandom(20),
        isCorrect: () => true,
        threshold,
      });
      const first = due.length + weak.length;
      expect(shown.slice(0, first).toSorted()).toEqual([...due, ...weak].toSorted());
      expect(shown.slice(first).every((id) => !due.includes(id) && !weak.includes(id))).toBe(true);
    }
  });

  it('selects due questions, then weak ones, then unanswered ones before mastered ones, at random within each group', () => {
    const request = { scope, events: history(), sessionId: 'today', now };
    expect(adaptiveGroups(request)).toEqual({
      due,
      weak: [...low, ...middle],
      unanswered,
      mastered,
    });
    expect(adaptiveGroups({ ...request, threshold: 0.6 })).toEqual({
      due,
      weak: low,
      unanswered,
      mastered: [...middle, ...mastered],
    });

    const shown = practise({
      ...request,
      events: history(),
      startAt: now,
      count: 20,
      random: seededRandom(5),
      isCorrect: () => true,
    });
    expect(shown.slice(15).every((id) => unanswered.includes(id))).toBe(true);

    const firsts = new Set(
      [1, 2, 3, 4, 5, 6, 7, 8].map((seed) =>
        nextAdaptiveQuestion(
          { scope, events: history(), sessionId: 'today', now },
          seededRandom(seed),
        ),
      ),
    );
    expect([...firsts].every((id) => id !== undefined && due.includes(id))).toBe(true);
    expect(firsts.size).toBeGreaterThan(1);
  });

  it('TC-APP-021 lengthens the interval after each correct answer, and brings a mistake back after 20 further questions or in the next session', () => {
    const events: AnswerEvent[] = [];
    const intervals: number[] = [];
    let at = start;
    for (const session of ['s1', 's2', 's3']) {
      events.push(answer('q', true, session, at));
      const intervalDays = questionRecords(events).get('q')?.intervalDays ?? 0;
      intervals.push(intervalDays);
      at += intervalDays * day;
    }
    expect(intervals).toEqual([1, 3, 8]);

    const fillers = ids('filler', 40);
    const random = seededRandom(21);
    const request = (scope: readonly string[], sessionId: string, time: number) => ({
      scope,
      events,
      sessionId,
      now: time,
    });
    // In a scope of q alone no question is held back as a recent one, so the
    // groups show exactly when q becomes due.
    const isDue = (sessionId: string, time: number) =>
      adaptiveGroups(request(['q'], sessionId, time)).due.includes('q');

    events.push(answer('q', false, 's4', at));
    fillers.slice(0, 20).forEach((filler, index) => {
      const time = at + (index + 1) * 10 * second;
      expect(isDue('s4', time)).toBe(false);
      events.push(answer(filler, true, 's4', time));
    });
    expect(isDue('s4', at + hour)).toBe(true);
    expect(nextAdaptiveQuestion(request(['q', ...fillers], 's4', at + hour), random)).toBe('q');

    at += 2 * hour;
    events.push(answer('q', false, 's5', at));
    for (const [index, filler] of fillers.slice(20, 25).entries()) {
      events.push(answer(filler, true, 's5', at + (index + 1) * 10 * second));
    }
    expect(isDue('s5', at + 5 * 60 * second)).toBe(false);
    expect(isDue('s6', at + hour)).toBe(true);
    expect(nextAdaptiveQuestion(request(['q', ...fillers], 's6', at + hour), random)).toBe('q');
  });
});

describe('no immediate repeats', () => {
  it('TC-APP-022 never repeats a question within 20 questions, and in a small scope only as often as it must', () => {
    for (const [size, gap] of [
      [50, 20],
      [20, 19],
      [12, 11],
    ] as const) {
      const scope = ids('q', size);
      const random = seededRandom(size);
      const shown = practise({
        scope,
        events: [],
        sessionId: 's',
        startAt: start,
        count: 300,
        random,
        isCorrect: () => random() < 0.7,
      });
      const repeats = shown.flatMap((id, index) =>
        shown.slice(Math.max(0, index - gap), index).includes(id)
          ? [`${String(size)}: ${id} at ${String(index)}`]
          : [],
      );
      expect(repeats).toEqual([]);
      expect(new Set(shown).size).toBe(size);
    }
  });

  it('offers the only question of a scope of one, and nothing for an empty scope', () => {
    const events = [answer('only', true, 's', start)];
    const request = { events, sessionId: 's', now: start + second };
    expect(nextAdaptiveQuestion({ ...request, scope: ['only'] }, seededRandom(1))).toBe('only');
    expect(nextAdaptiveQuestion({ ...request, scope: [] }, seededRandom(1))).toBeUndefined();
  });
});
