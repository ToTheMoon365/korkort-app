import { describe, expect, it } from '@jest/globals';
import {
  estimateLikelyScore,
  type AnswerEvent,
  type ExamFormat,
  type ExamQuestion,
} from '@teoriproffs/core';

import {
  chanceOf,
  developmentOf,
  firstPictureDay,
  minutesFor,
  missingIn,
  pointDays,
  statusOf,
} from './progressPage';

const areas = ['rules', 'vehicle'];
const questions: ExamQuestion[] = areas.flatMap((testArea) =>
  Array.from({ length: 60 }, (_, index) => ({
    id: `${testArea}-${String(index)}`,
    testArea,
    knowledgePoint: `${testArea}-${String(index)}`,
  })),
);
const format: ExamFormat = {
  questions: 14,
  scored: 13,
  passMark: 10,
  timeLimitMinutes: 10,
  questionsPerTestArea: { rules: 8, vehicle: 6 },
};
/** Today, at half past three in the afternoon in the device's time zone. */
const now = new Date(2026, 11, 20, 15, 30).getTime();

/** The moment `minutes` after ten in the morning, `ago` days before today. */
const at = (ago: number, minutes = 0) => new Date(2026, 11, 20 - ago, 10, minutes).getTime();

/** Answers to the questions of an area from `from` on, `ago` days before today, of which every `wrong`th is wrong. */
function answers(
  ago: number,
  area: string,
  [from, count]: readonly [number, number],
  wrong: number,
  sessionId = `day-${String(ago)}`,
): AnswerEvent[] {
  return Array.from({ length: count }, (_, index) => ({
    questionId: `${area}-${String(from + index)}`,
    correct: index % wrong !== 0,
    sessionId,
    answeredAt: at(ago, index),
  }));
}

function developmentAt(
  events: readonly AnswerEvent[],
  {
    examSessionIds = new Set<string>(),
    exams = [],
    time = now,
  }: {
    examSessionIds?: ReadonlySet<string>;
    exams?: { submittedAt: number; correctScored: number; scored: number }[];
    time?: number;
  } = {},
) {
  const request = { questions, events, examSessionIds, format, now: time };
  return developmentOf({ ...request, exams, likely: estimateLikelyScore(request) });
}

/** What the estimate gave at the end of the day `ago` days before today. */
function estimateAfter(events: readonly AnswerEvent[], ago: number) {
  const end = new Date(2026, 11, 21 - ago).getTime() - 1;
  return estimateLikelyScore({
    questions,
    events: events.filter((event) => event.answeredAt <= end),
    examSessionIds: new Set(),
    format,
    now: end,
  });
}

const percent = (share: number | undefined) => Math.round(100 * (share ?? 0));

describe('the chance to pass', () => {
  it('TC-APP-237 says the chance as times of ten, and never promises the tenth', () => {
    const words = (probability: number) => {
      const chance = chanceOf(probability);
      return [chance.words, chance.times, chance.parts];
    };
    expect(words(0.02)).toEqual(['less', 1, 0]);
    expect([0.05, 0.09, 0.14, 0.15, 0.36, 0.84, 0.89].map(words)).toEqual(
      [1, 1, 1, 2, 4, 8, 8].map((times) => ['times', times, times]),
    );
    expect([0.9, 0.95].map(words)).toEqual([
      ['times', 9, 9],
      ['times', 9, 9],
    ]);
    expect([0.951, 1].map(words)).toEqual([
      ['more', 9, 9],
      ['more', 9, 9],
    ]);
  });
});

describe('where the learner stands (SWR-APP-287)', () => {
  it('counts the right answers up to the pass mark, or over it, until the learner is provklar', () => {
    expect(statusOf(46, 52, undefined)).toEqual({ kind: 'left', count: 6 });
    expect(statusOf(52, 52, undefined)).toEqual({ kind: 'over', count: 0 });
    expect(statusOf(56, 52, undefined)).toEqual({ kind: 'over', count: 4 });
    expect(statusOf(56, 52, '2026-12-27')).toEqual({ kind: 'provklar', since: '2026-12-27' });
  });

  it('counts half a minute an answer, in whole minutes (SWR-APP-292)', () => {
    expect([20, 14, 1].map(minutesFor)).toEqual([10, 7, 1]);
  });

  it('says how many answers an area lacks before the chance shows (SWR-APP-033)', () => {
    expect([0, 7, 10, 31].map(missingIn)).toEqual([10, 3, 0, 0]);
  });
});

describe('the likely score over time', () => {
  it('TC-APP-238 has a point for each of the first ten days, and then ten spread evenly', () => {
    expect(pointDays(0)).toEqual([0]);
    expect(pointDays(1)).toEqual([0, 1]);
    expect(pointDays(5)).toEqual([0, 1, 2, 3, 4, 5]);
    expect(pointDays(9)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(pointDays(40)).toEqual([0, 4, 9, 13, 18, 22, 27, 31, 36, 40]);
  });

  it('TC-APP-238 starts on the day with 20 different questions of the package answered', () => {
    const removed = answers(8, 'gone', [0, 30], 9);
    const twice = [...answers(7, 'rules', [0, 12], 3), ...answers(6, 'rules', [0, 12], 3)];
    expect(firstPictureDay(questions, [...removed, ...twice])).toBeUndefined();
    const events = [...answers(2, 'vehicle', [0, 9], 3), ...removed, ...twice];
    const first = firstPictureDay(questions, events);
    expect(new Date((first ?? 0) * 86_400_000).toISOString().slice(0, 10)).toBe('2026-12-18');
  });

  it('TC-APP-238 ends with the likely score of today, and each day before it has the one of its end', () => {
    const events = [
      ...answers(5, 'rules', [0, 12], 2),
      ...answers(5, 'vehicle', [0, 10], 2),
      ...answers(3, 'rules', [0, 20], 6),
      ...answers(0, 'vehicle', [0, 20], 8),
    ];
    const development = developmentAt(events);
    expect(development?.firstDay).toBe('2026-12-15');
    expect(development?.points.map(({ place }) => place)).toEqual([0, 0.2, 0.4, 0.6, 0.8, 1]);
    [5, 4, 3, 2, 1].forEach((ago, index) => {
      expect(development?.points[index]?.score).toBeCloseTo(estimateAfter(events, ago).expected, 9);
    });
    const { expected } = estimateLikelyScore({
      questions,
      events,
      examSessionIds: new Set(),
      format,
      now,
    });
    expect(development?.points.at(-1)?.score).toBe(expected);
  });

  it('TC-APP-238 has one point, no exam and no change on the first day', () => {
    const events = [...answers(0, 'rules', [0, 12], 3), ...answers(0, 'vehicle', [0, 12], 3)];
    const development = developmentAt(events, {
      exams: [{ submittedAt: at(0, 30), correctScored: 9, scored: 13 }],
    });
    expect(development?.points).toHaveLength(1);
    expect(development).toMatchObject({ firstDay: '2026-12-20', exams: [], change: undefined });
  });

  it('TC-APP-238 puts the exams on their time, each day as wide, with the score out of the format', () => {
    const events = [...answers(4, 'rules', [0, 12], 3), ...answers(4, 'vehicle', [0, 12], 3)];
    const exam = (time: number, correctScored: number, scored = 13) => ({
      submittedAt: time,
      correctScored,
      scored,
    });
    const development = developmentAt(events, {
      exams: [
        // The newest first, as Prov lists them: now, at noon two days ago and before the curve.
        exam(now, 11),
        exam(new Date(2026, 11, 18, 12).getTime(), 13, 26),
        exam(at(4, 50), 7),
      ],
    });
    expect(development?.exams).toEqual([
      { place: 0, score: 7 },
      { place: 0.375, score: 6.5 },
      { place: 1, score: 11 },
    ]);
  });

  it('has nothing before 20 answers', () => {
    expect(developmentAt(answers(3, 'rules', [0, 19], 3))).toBeUndefined();
  });
});

describe('what has changed', () => {
  // The first day has 20 answers, half of them wrong, and since then most are right.
  const events = (first: number, later: number) => [
    ...answers(first, 'rules', [0, 14], 2),
    ...answers(first, 'vehicle', [0, 6], 2),
    ...answers(later, 'rules', [0, 40], 9),
    ...answers(later, 'vehicle', [0, 8], 4),
  ];

  it('TC-APP-027 TC-APP-238 compares with the end of the day 30 days ago once the curve is as long', () => {
    const given = events(40, 10);
    const { change } = developmentAt(given) ?? {};
    const then = estimateAfter(given, 30);
    const today = estimateLikelyScore({
      questions,
      events: given,
      examSessionIds: new Set(),
      format,
      now,
    });
    expect(change?.since).toBe('window');
    expect(change?.score).toBe(Math.round(today.expected) - Math.round(then.expected));
    expect(change?.score).toBeGreaterThan(0);
    today.areas.forEach(({ testArea, expectedShare }, index) => {
      expect(change?.areas.get(testArea)).toBe(
        percent(expectedShare) - percent(then.areas[index]?.expectedShare),
      );
    });
    expect(change?.areas.get('rules')).toBeGreaterThan(change?.areas.get('vehicle') ?? 0);
  });

  it('TC-APP-027 TC-APP-238 compares with the end of the first day while it is less than 30 days ago', () => {
    const given = events(5, 1);
    const { change } = developmentAt(given) ?? {};
    const then = estimateAfter(given, 5);
    const today = estimateLikelyScore({
      questions,
      events: given,
      examSessionIds: new Set(),
      format,
      now,
    });
    expect(change?.since).toEqual({ day: '2026-12-15' });
    expect(change?.score).toBe(Math.round(today.expected) - Math.round(then.expected));
    today.areas.forEach(({ testArea, expectedShare }, index) => {
      expect(change?.areas.get(testArea)).toBe(
        percent(expectedShare) - percent(then.areas[index]?.expectedShare),
      );
    });
    // 29 days ago is still the first day, and 30 days ago is the window.
    expect(developmentAt(events(29, 1))?.change?.since).toEqual({ day: '2026-11-21' });
    expect(developmentAt(events(30, 1))?.change?.since).toBe('window');
  });

  it('TC-APP-027 has no change on the first day', () => {
    expect(developmentAt(events(0, 0))?.change).toBeUndefined();
  });
});
