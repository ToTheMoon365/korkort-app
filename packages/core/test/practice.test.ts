import { describe, expect, it } from 'vitest';

import {
  adaptiveGroups,
  defaultMasteryThreshold,
  mistakes,
  nextAdaptiveQuestion,
  questionRecords,
  seededRandom,
  type AnswerEvent,
  type ExamQuestion,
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

/** Questions of one test area, each about a rule of its own, so that only the learner's answers decide the order. */
function questions(of: readonly string[]): ExamQuestion[] {
  return of.map((id) => ({ id, testArea: 'area-1', knowledgePoint: `rule of ${id}` }));
}

/**
 * Runs `count` questions of adaptive practice in one session. Each question is
 * answered with `isCorrect`, and its event is added to `events`.
 */
function practise(run: {
  scope: readonly ExamQuestion[];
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
  const missed = ids('missed', 3);
  const due = ids('due', 2);
  const low = ids('low', 5);
  const middle = ids('middle', 5);
  const mastered = ids('mastered', 25);
  const unanswered = ids('new', 25);
  const had = [...missed, ...due, ...low, ...middle, ...mastered];
  const scope = questions([...had, ...unanswered]);

  /** 3 missed, 2 due, 5 weak at 0.578125, 5 weak at 0.65625 and 25 that the learner knows, all from earlier days or hours. */
  function history(): AnswerEvent[] {
    return [
      // Wrong yesterday, so due at once in another sitting.
      ...missed.map((id) => answer(id, false, 'earlier', now - day)),
      // Right at the first try 8 days ago, so the 7 days have passed.
      ...due.map((id) => answer(id, true, 'week-before', now - 8 * day)),
      // Wrong, wrong and right some hours ago: 0.578125, due tomorrow.
      ...low.flatMap((id) => [
        answer(id, false, 'earlier', now - 5 * hour),
        answer(id, false, 'earlier', now - 4 * hour),
        answer(id, true, 'earlier', now - 3 * hour),
      ]),
      // Wrong and right some hours ago: 0.65625, due tomorrow.
      ...middle.flatMap((id) => [
        answer(id, false, 'earlier', now - 4 * hour),
        answer(id, true, 'earlier', now - 3 * hour),
      ]),
      // Right at the first try some hours ago: 0.8125, due in a week.
      ...mastered.map((id) => answer(id, true, 'earlier', now - 3 * hour)),
    ];
  }

  it('TC-APP-020 makes two of three questions new, and the third one that is due, a mistake before the others', () => {
    const shown = practise({
      scope,
      events: history(),
      sessionId: 'today',
      startAt: now,
      count: 24,
      random: seededRandom(20),
      isCorrect: () => true,
    });
    const repeats = shown.filter((id) => !unanswered.includes(id));
    // The session begins with a new one, and the new ones just before it count too.
    // Then every third is due, and only new ones follow once nothing is.
    expect(shown.flatMap((id, place) => (unanswered.includes(id) ? [] : [place]))).toEqual([
      1, 4, 7, 10, 13,
    ]);
    expect(repeats.slice(0, 3).toSorted()).toEqual(missed);
    expect(repeats.slice(3).toSorted()).toEqual(due);
    expect(new Set(shown).size).toBe(24);
  });

  it('TC-APP-020 repeats the due questions, then the weak ones and then those had longest ago, once nothing is new', () => {
    for (const [threshold, weak] of [
      [0.8, [...low, ...middle]],
      [0.6, low],
    ] as const) {
      const shown = practise({
        scope: questions(had),
        events: history(),
        sessionId: 'today',
        startAt: now,
        count: 20,
        random: seededRandom(20),
        isCorrect: () => true,
        threshold,
      });
      expect(shown.slice(0, 3).toSorted()).toEqual(missed);
      expect(shown.slice(3, 5).toSorted()).toEqual(due);
      expect(shown.slice(5, 5 + weak.length).toSorted()).toEqual([...weak].toSorted());
      expect(shown.slice(5 + weak.length).every((id) => ![...missed, ...due].includes(id))).toBe(
        true,
      );
    }
  });

  it('sorts the questions by why they come, and varies the choice among them', () => {
    const request = { scope, events: history(), sessionId: 'today', now };
    const groupsOf = (threshold?: number) =>
      Object.fromEntries(
        Object.entries(
          adaptiveGroups({ ...request, ...(threshold !== undefined && { threshold }) }),
        ).map(([group, inGroup]: [string, ExamQuestion[]]) => [group, inGroup.map(({ id }) => id)]),
      );
    expect(groupsOf()).toEqual({
      missed,
      due,
      unanswered,
      weak: [...low, ...middle],
      mastered,
    });
    expect(groupsOf(0.6)).toEqual({
      missed,
      due,
      unanswered,
      weak: low,
      mastered: [...middle, ...mastered],
    });

    const firsts = new Set(
      [1, 2, 3, 4, 5, 6, 7, 8].map((seed) => nextAdaptiveQuestion(request, seededRandom(seed))),
    );
    expect([...firsts].every((id) => id !== undefined && unanswered.includes(id))).toBe(true);
    expect(firsts.size).toBeGreaterThan(3);
  });

  it('TC-APP-021 repeats after a week when the first try was right, and after a day when it was wrong, and then lengthens the interval', () => {
    const intervalsOf = (answers: readonly boolean[]) => {
      const events: AnswerEvent[] = [];
      let at = start;
      return answers.map((correct, index) => {
        events.push(answer('q', correct, `s${String(index)}`, at));
        const intervalDays = questionRecords(events).get('q')?.intervalDays ?? Number.NaN;
        at += Math.max(1, intervalDays) * day;
        return intervalDays;
      });
    };
    expect(intervalsOf([true, true, true])).toEqual([7, 18, 45]);
    expect(intervalsOf([false, true, true, true])).toEqual([0, 1, 3, 8]);
    expect(intervalsOf([true, false, true])).toEqual([7, 0, 1]);
  });

  it('TC-APP-021 brings a mistake back after 20 further questions, also in a new session, or after a pause', () => {
    const events = [answer('q', false, 's1', start)];
    const fillers = ids('filler', 25);
    // In a scope of q alone no question is held back as a recent one, so the
    // groups show exactly when q becomes due.
    const isDue = (sessionId: string, at: number) =>
      adaptiveGroups({ scope: questions(['q']), events, sessionId, now: at }).missed.length === 1;

    // The learner leaves the session after 11 further questions, and goes on in a new one at once.
    let at = start;
    for (const [index, filler] of fillers.slice(0, 20).entries()) {
      expect(isDue(index < 11 ? 's1' : 's2', at)).toBe(false);
      at += 20 * second;
      events.push(answer(filler, true, index < 11 ? 's1' : 's2', at));
    }
    expect(isDue('s2', at + second)).toBe(true);

    events.push(answer('q', false, 's2', at + 20 * second));
    at += 20 * second;
    expect(isDue('s3', at + hour - second)).toBe(false);
    expect(isDue('s3', at + hour)).toBe(true);
    // The same session goes on after a pause: q waits for the 20 questions there.
    expect(isDue('s2', at + 2 * hour)).toBe(false);
  });
});

describe('no immediate repeats', () => {
  /** The places where a question came again among the `gap` questions after it. */
  const repeatsWithin = (shown: readonly string[], gap: number) =>
    shown.flatMap((id, index) =>
      shown.slice(Math.max(0, index - gap), index).includes(id)
        ? [`${id} at ${String(index)}`]
        : [],
    );

  it('TC-APP-022 never repeats a question within 20 questions, and in a small scope only as often as it must', () => {
    for (const [size, gap] of [
      [50, 20],
      [20, 19],
      [12, 11],
    ] as const) {
      const random = seededRandom(size);
      const shown = practise({
        scope: questions(ids('q', size)),
        events: [],
        sessionId: 's',
        startAt: start,
        count: 300,
        random,
        isCorrect: () => random() < 0.7,
      });
      expect(repeatsWithin(shown, gap)).toEqual([]);
      expect(new Set(shown).size).toBe(size);
    }
  });

  it('TC-APP-022 keeps the gap over sessions that follow each other, also with many wrong answers', () => {
    const scope = questions(ids('q', 60));
    for (const seed of [1, 2, 3, 4, 5]) {
      const random = seededRandom(seed);
      const events: AnswerEvent[] = [];
      let startAt = start;
      const shown = [11, 5, 5, 5, 8, 1, 30, 20].flatMap((count, session) => {
        const own = practise({
          scope,
          events,
          sessionId: `s${String(session)}`,
          startAt,
          count,
          random,
          isCorrect: () => random() < 0.4,
        });
        // A few minutes on another page, and then a new session.
        startAt += count * 10 * second + 5 * 60 * second;
        return own;
      });
      expect(repeatsWithin(shown, 20)).toEqual([]);
      // The first 16 of a learner who leaves after 11 and comes back are all new.
      expect(new Set(shown.slice(0, 16)).size).toBe(16);
    }
  });

  it('offers the only question of a scope of one, and nothing for an empty scope', () => {
    const events = [answer('only', true, 's', start)];
    const request = { events, sessionId: 's', now: start + second };
    const only = questions(['only']);
    expect(nextAdaptiveQuestion({ ...request, scope: only }, seededRandom(1))).toBe('only');
    expect(nextAdaptiveQuestion({ ...request, scope: [] }, seededRandom(1))).toBeUndefined();
  });
});
