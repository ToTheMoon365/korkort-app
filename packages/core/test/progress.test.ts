import { describe, expect, it } from 'vitest';

import {
  areaProgress,
  estimateLikelyScore,
  estimateReadiness,
  likelyScoresAt,
  passProbability,
  readinessData,
  unevenRules,
  type AnswerEvent,
  type ExamFormat,
  type ExamQuestion,
} from '../src/index.ts';

const dayMs = 24 * 60 * 60 * 1000;
const start = Date.UTC(2027, 2, 1, 10);

function question(id: string, testArea: string): ExamQuestion {
  return { id, testArea, knowledgePoint: id };
}

/** Questions `area-q1` to `area-qN`. */
function questionsOf(testArea: string, count: number): ExamQuestion[] {
  return Array.from({ length: count }, (_, index) =>
    question(`${testArea}-q${String(index + 1)}`, testArea),
  );
}

/** Answers on day `day` after the start, one second apart. */
function answersOn(
  day: number,
  answers: readonly (readonly [string, boolean])[],
  sessionId = `day-${String(day)}`,
): AnswerEvent[] {
  return answers.map(([questionId, correct], index) => ({
    questionId,
    correct,
    sessionId,
    answeredAt: start + day * dayMs + index * 1000,
  }));
}

describe('progress per test area', () => {
  it('TC-APP-027 counts the answered questions, the share whose latest answer is correct and the change against 30 days earlier', () => {
    const questions = [
      ...questionsOf('a', 4),
      ...questionsOf('b', 2),
      ...questionsOf('c', 1),
      ...questionsOf('d', 1),
    ];
    const events = [
      ...answersOn(0, [
        ['a-q1', true],
        ['a-q2', false],
        ['a-q3', false],
        ['b-q1', true],
      ]),
      ...answersOn(30, [
        ['a-q2', true],
        ['a-q4', false],
        ['b-q1', false],
        ['b-q2', true],
        ['c-q1', true],
        ['removed-q1', true],
      ]),
    ];
    // Now is 40 days after the first answers and 10 days after the second.
    const progress = areaProgress({ questions, events, now: start + 40 * dayMs });

    expect(progress.map(({ testArea }) => testArea)).toEqual(['a', 'b', 'c', 'd']);
    // a: a-q1 and a-q2 correct of 4. 30 days earlier: a-q1 correct of 3.
    expect(progress[0]).toMatchObject({ testArea: 'a', answered: 4, shareCorrect: 0.5 });
    expect(progress[0]?.change).toBeCloseTo(0.5 - 1 / 3, 12);
    // b: b-q2 correct of 2, since b-q1 was wrong the last time. 30 days earlier: b-q1 correct of 1.
    expect(progress[1]).toEqual({ testArea: 'b', answered: 2, shareCorrect: 0.5, change: -0.5 });
    // c: nothing answered 30 days earlier, so no change.
    expect(progress[2]).toEqual({ testArea: 'c', answered: 1, shareCorrect: 1, change: undefined });
    expect(progress[3]).toEqual({
      testArea: 'd',
      answered: 0,
      shareCorrect: undefined,
      change: undefined,
    });
  });
});

describe('minimum data for the readiness estimate', () => {
  const questions = [...questionsOf('a', 100), ...questionsOf('b', 100), ...questionsOf('c', 100)];
  const format: ExamFormat = {
    questions: 6,
    scored: 6,
    passMark: 5,
    timeLimitMinutes: 10,
    questionsPerTestArea: { a: 2, b: 2, c: 2 },
  };
  /** The first `count` questions of each area, answered once. */
  function answered(counts: Record<string, number>): AnswerEvent[] {
    return Object.entries(counts).flatMap(([area, count]) =>
      answersOn(
        0,
        questionsOf(area, count).map(({ id }) => [id, true] as const),
      ),
    );
  }
  const needed = (events: AnswerEvent[]): number =>
    readinessData({ questions, events, now: start + dayMs, format }).needed;

  it('needs 150 answered questions in all', () => {
    expect(needed([])).toBe(150);
    expect(needed(answered({ a: 50, b: 50, c: 49 }))).toBe(1);
    expect(needed(answered({ a: 50, b: 50, c: 50 }))).toBe(0);
  });

  it('needs 10 answered questions in each test area of the format', () => {
    expect(needed(answered({ a: 9, b: 71, c: 70 }))).toBe(1);
    expect(needed(answered({ a: 10, b: 70, c: 70 }))).toBe(0);
    expect(needed(answered({ a: 3, b: 80, c: 77 }))).toBe(7);
  });

  it('counts a new question towards both minimums, so the larger shortfall counts', () => {
    // 10 short of 150 in all, and 5 short in area a: 10 new questions of area a fill both.
    expect(needed(answered({ a: 5, b: 70, c: 65 }))).toBe(10);
  });

  it('counts a question once, and only questions of the release', () => {
    const events = [
      ...answered({ a: 50, b: 50, c: 49 }),
      ...answersOn(1, [
        ['a-q1', false],
        ['removed-q1', true],
      ]),
    ];
    const data = readinessData({ questions, events, now: start + 2 * dayMs, format });
    expect(data).toEqual({ answered: 149, answeredPerArea: { a: 50, b: 50, c: 49 }, needed: 1 });
  });
});

describe('probability of passing', () => {
  it('counts every way to leave questions unscored', () => {
    // One of three questions is unscored. Only when it is the wrong one in b do both scored answers pass.
    const format: ExamFormat = {
      questions: 3,
      scored: 2,
      passMark: 2,
      timeLimitMinutes: 5,
      questionsPerTestArea: { a: 2, b: 1 },
    };
    const areas = [
      { testArea: 'a', expectedShare: 1 },
      { testArea: 'b', expectedShare: 0 },
    ];
    expect(passProbability(format, areas)).toBeCloseTo(1 / 3, 12);
  });

  it('gives the binomial chance when the shares are equal', () => {
    const format: ExamFormat = {
      questions: 70,
      scored: 65,
      passMark: 52,
      timeLimitMinutes: 50,
      questionsPerTestArea: { a: 30, b: 40 },
    };
    const share = 0.8;
    let chance = (1 - share) ** 65;
    let atLeastPassMark = 0;
    for (let correct = 0; correct <= 65; correct += 1) {
      if (correct >= 52) atLeastPassMark += chance;
      chance *= ((65 - correct) / (correct + 1)) * (share / (1 - share));
    }
    const areas = [
      { testArea: 'a', expectedShare: share },
      { testArea: 'b', expectedShare: share },
    ];
    expect(passProbability(format, areas)).toBeCloseTo(atLeastPassMark, 12);
    expect(
      passProbability(
        format,
        areas.map((area) => ({ ...area, expectedShare: 1 })),
      ),
    ).toBe(1);
    expect(
      passProbability(
        format,
        areas.map((area) => ({ ...area, expectedShare: 0 })),
      ),
    ).toBe(0);
  });

  it('refuses a test area of the format without an expected share', () => {
    const format: ExamFormat = {
      questions: 2,
      scored: 2,
      passMark: 1,
      timeLimitMinutes: 5,
      questionsPerTestArea: { a: 1, b: 1 },
    };
    expect(() => passProbability(format, [{ testArea: 'a', expectedShare: 1 }])).toThrow(
      'Test area b has no expected share.',
    );
  });
});

describe('readiness estimate', () => {
  const questions = [...questionsOf('a', 20), ...questionsOf('b', 20)];
  const format: ExamFormat = {
    questions: 10,
    scored: 10,
    passMark: 8,
    timeLimitMinutes: 10,
    questionsPerTestArea: { a: 5, b: 5 },
  };
  const all = (correct: boolean, ids = questions.map(({ id }) => id)) =>
    ids.map((id) => [id, correct] as const);

  it('gives a learner without answers one half in each area, with a wide uncertainty', () => {
    const readiness = estimateReadiness({
      questions,
      events: [],
      now: start,
      format,
      examSessionIds: new Set(),
    });
    expect(readiness.areas).toEqual([
      { testArea: 'a', expectedShare: 0.5 },
      { testArea: 'b', expectedShare: 0.5 },
    ]);
    // At one half, 8 of 10 pass with 56/1024, but without answers the uncertainty is wide,
    // and shares far above one half pass almost surely.
    expect(readiness.probability).toBeGreaterThan(0.2);
    expect(readiness.probability).toBeLessThan(0.3);
  });

  it('gives a learner who answers everything correctly a high probability', () => {
    const events = [
      ...answersOn(0, all(true)),
      ...answersOn(1, all(true)),
      ...answersOn(4, all(true)),
      ...answersOn(5, all(true), 'exam'),
    ];
    const readiness = estimateReadiness({
      questions,
      events,
      now: start + 6 * dayMs,
      format,
      examSessionIds: new Set(['exam']),
    });
    for (const area of readiness.areas) expect(area.expectedShare).toBeGreaterThan(0.95);
    expect(readiness.probability).toBeGreaterThan(0.95);
  });

  it('calibrates the mastery estimates by the learner’s own answers and the days since the previous answer', () => {
    const inA = questionsOf('a', 20).map(({ id }) => id);
    const firstHalf = inA.slice(0, 10);
    const secondHalf = inA.slice(10);
    const events = [
      ...answersOn(0, all(true, inA)),
      ...answersOn(1, all(true, inA)),
      ...answersOn(4, all(true, inA)),
      ...answersOn(12, all(true, inA)),
      ...answersOn(40, [...all(false, firstHalf), ...all(true, secondHalf)]),
    ];
    const onlyA: ExamFormat = { ...format, questionsPerTestArea: { a: 10 } };
    const shareOn = (day: number): number | undefined =>
      estimateReadiness({
        questions: questionsOf('a', 20),
        events,
        now: start + day * dayMs,
        format: onlyA,
        examSessionIds: new Set(),
      }).areas[0]?.expectedShare;

    // Mastery before the answers on day 12: 0.953125, and on day 40: 0.9765625. Of
    // those 40 answers, 30 were correct, against 38.59375 expected: a correction of
    // (30 - 38.59375) / (40 + 10) = -0.171875 for estimates from 0.95.
    // After day 40, the first half has 0.48828125, where no answers calibrate it,
    // and the second half 0.98828125.
    // On day 41, one day after the last answers, no answers calibrate that time:
    // 0.98828125 - 0.171875 = 0.81640625.
    expect(shareOn(41)).toBeCloseTo((0.48828125 + 0.81640625) / 2, 12);
    // On day 70, after 30 days, the answers of day 40 count, which came after 28 days:
    // (10 - 19.53125 + 10 * -0.171875) / (20 + 10) = -0.375.
    expect(shareOn(70)).toBeCloseTo((0.48828125 + (0.98828125 - 0.375)) / 2, 12);
  });

  it('counts each unanswered question with the accuracy on new questions of its area', () => {
    const at = (questionId: string, correct: boolean): AnswerEvent => ({
      questionId,
      correct,
      sessionId: 'practice',
      answeredAt: start,
    });
    const events = [
      ...questionsOf('a', 10).map(({ id }) => at(id, true)),
      ...questionsOf('b', 10).map(({ id }) => at(id, false)),
    ];
    const readiness = estimateReadiness({
      questions,
      events,
      now: start,
      format,
      examSessionIds: new Set(),
    });
    // In all areas: (10 + 2 * 0.5) / (20 + 2) = 0.5. In a: (10 + 5 * 0.5) / (10 + 5), and in b: 2.5 / 15.
    // The answered questions count with their mastery: 0.8125 in a and 0.3125 in b.
    expect(readiness.areas[0]?.expectedShare).toBeCloseTo((0.8125 + 12.5 / 15) / 2, 12);
    expect(readiness.areas[1]?.expectedShare).toBeCloseTo((0.3125 + 2.5 / 15) / 2, 12);
  });

  it('weighs a first answer half as much after 14 days', () => {
    const inA = questionsOf('a', 30);
    const at = (day: number, questionId: string, correct: boolean): AnswerEvent => ({
      questionId,
      correct,
      sessionId: `day-${String(day)}`,
      answeredAt: start + day * dayMs,
    });
    const events = [
      ...inA.slice(0, 10).map(({ id }) => at(0, id, true)),
      ...inA.slice(10, 20).map(({ id }) => at(14, id, false)),
    ];
    const readiness = estimateReadiness({
      questions: inA,
      events,
      now: start + 14 * dayMs,
      format: { ...format, questionsPerTestArea: { a: 10 } },
      examSessionIds: new Set(),
    });
    // Weighted first answers: 5 correct of 15. In all areas: (5 + 1) / (15 + 2), and in a:
    // (5 + 5 * 6 / 17) / (15 + 5). Answered: ten at 0.8125 and ten at 0.3125.
    const newQuestions = (5 + (5 * 6) / 17) / 20;
    expect(readiness.areas[0]?.expectedShare).toBeCloseTo((0.8125 + 0.3125 + newQuestions) / 3, 12);
  });

  it('corrects the estimate by the exam simulations of the last 30 days', () => {
    const events = [
      ...answersOn(0, all(true)),
      ...answersOn(1, all(true)),
      ...answersOn(
        3,
        all(
          false,
          questions.slice(0, 30).map(({ id }) => id),
        ),
        'exam',
      ),
    ];
    const estimate = (now: number, examSessionIds: ReadonlySet<string>) =>
      estimateReadiness({ questions, events, now, format, examSessionIds });

    const withoutExam = estimate(start + 4 * dayMs, new Set());
    const withExam = estimate(start + 4 * dayMs, new Set(['exam']));
    expect(withExam.probability).toBeLessThan(withoutExam.probability);
    withExam.areas.forEach((area, index) => {
      expect(area.expectedShare).toBeLessThan(withoutExam.areas[index]?.expectedShare ?? 0);
    });

    // 34 days later, the exam is older than 30 days and no longer corrects anything.
    const later = start + 38 * dayMs;
    expect(estimate(later, new Set(['exam']))).toEqual(estimate(later, new Set()));
  });

  it('ignores answers to questions that are not in the release', () => {
    const events = [...answersOn(0, all(true)), ...answersOn(1, all(false))];
    const removed = answersOn(2, [
      ['removed-q1', true],
      ['removed-q2', false],
    ]);
    const estimate = (answers: AnswerEvent[]) =>
      estimateReadiness({
        questions,
        events: answers,
        now: start + 3 * dayMs,
        format,
        examSessionIds: new Set(['day-2']),
      });
    expect(estimate([...events, ...removed])).toEqual(estimate(events));
  });

  it('gives the likely score the expected share of each area, so that Home can name the weakest', () => {
    const ids = (testArea: string) => questionsOf(testArea, 20).map(({ id }) => id);
    const request = {
      questions,
      events: [...answersOn(0, all(true, ids('a'))), ...answersOn(0, all(false, ids('b')), 'b')],
      now: start + dayMs,
      format,
      examSessionIds: new Set<string>(),
    };
    const likely = estimateLikelyScore(request);
    expect(likely.areas).toEqual(estimateReadiness(request).areas);
    const [a, b] = likely.areas;
    expect([a?.testArea, b?.testArea]).toEqual(['a', 'b']);
    expect(a?.expectedShare).toBeGreaterThan(b?.expectedShare ?? 1);
  });

  it('TC-APP-238 gives the likely score at several times in one pass, each as the estimate gave it then', () => {
    // Practice on most days of 40, where the answers get better, and an exam of
    // half the questions on days 9 and 35. The first exam is too old after day 39.
    const practice = Array.from({ length: 40 }, (_, day) =>
      day % 4 === 3
        ? []
        : answersOn(
            day,
            questions
              .filter((_question, index) => (index * 7 + day * 3) % 5 === 0)
              .map(
                ({ id }, index) => [id, (index + day) % 7 !== 0 && index * 3 < day + 14] as const,
              ),
          ),
    ).flat();
    const exams = [9, 35].flatMap((day) =>
      answersOn(
        day,
        questions.slice(0, 20).map(({ id }, index) => [id, index % 4 !== 0 || day > 20] as const),
        `exam-${String(day)}`,
      ),
    );
    // An answer to a question that a newer release has taken away counts at no time.
    const events = [...exams, ...answersOn(5, [['removed-q1', false]]), ...practice];
    const request = { questions, events, format, examSessionIds: new Set(['exam-9', 'exam-35']) };

    const days = [0, 1, 8, 9, 20, 34, 36, 40];
    const times = days.map((day) => start + (day + 0.5) * dayMs);
    const scores = likelyScoresAt(request, times);

    expect(scores.map(({ at }) => at)).toEqual(times);
    scores.forEach(({ at, expected, areas }, index) => {
      const then = estimateLikelyScore({
        ...request,
        now: at,
        events: events.filter(({ answeredAt }) => answeredAt <= at),
      });
      const day = `day ${String(days[index])}`;
      expect(expected, day).toBeCloseTo(then.expected, 9);
      areas.forEach((area, place) => {
        expect(area.testArea, day).toBe(then.areas[place]?.testArea);
        expect(area.expectedShare, day).toBeCloseTo(then.areas[place]?.expectedShare ?? -1, 9);
      });
    });
    const now = times.at(-1) ?? 0;
    expect(scores.at(-1)?.expected).toBe(estimateLikelyScore({ ...request, now }).expected);
    // The scores move with the answers, or the comparison above would say little.
    expect(new Set(scores.map(({ expected }) => expected.toFixed(3))).size).toBe(days.length);
  });

  it('TC-APP-238 gives the scores in the order of time, and none without a time', () => {
    const request = {
      questions,
      events: answersOn(0, all(true)),
      format,
      examSessionIds: new Set<string>(),
    };
    const later = start + 2 * dayMs;
    expect(likelyScoresAt(request, [later, start]).map(({ at }) => at)).toEqual([start, later]);
    expect(likelyScoresAt(request, [])).toEqual([]);
  });

  it('gives the likely score as the mean of the scores by their chances', () => {
    const inA = questionsOf('a', 20).map(({ id }) => id);
    const request = {
      questions,
      events: [...answersOn(0, all(true, inA)), ...answersOn(1, [['b-q1', false]])],
      now: start + 2 * dayMs,
      // Two of the twelve questions are not scored.
      format: { ...format, questions: 12, questionsPerTestArea: { a: 9, b: 3 } },
      examSessionIds: new Set<string>(),
    };
    // The mean is the sum of the chances to reach each score from 1 up.
    const reached = Array.from(
      { length: format.scored },
      (_, index) =>
        estimateReadiness({ ...request, format: { ...request.format, passMark: index + 1 } })
          .probability,
    );
    const mean = reached.reduce((sum, chance) => sum + chance, 0);
    expect(estimateLikelyScore(request).expected).toBeCloseTo(mean, 9);
  });

  it('refuses a test area of the format without questions', () => {
    const request = {
      questions,
      events: [],
      now: start,
      format: { ...format, questionsPerTestArea: { a: 5, c: 5 } },
      examSessionIds: new Set<string>(),
    };
    expect(() => estimateReadiness(request)).toThrow(
      'Test area c of the exam format has no questions.',
    );
  });
});

describe('unevenRules (SWR-APP-182, D-172)', () => {
  const questions = [
    { id: 'q1', knowledgePoint: 'kp-a' },
    { id: 'q2', knowledgePoint: 'kp-a' },
    { id: 'q3', knowledgePoint: 'kp-b' },
    { id: 'q4', knowledgePoint: 'kp-b' },
    { id: 'q5', knowledgePoint: 'kp-c' },
  ];
  const answer = (questionId: string, correct: boolean, answeredAt: number) => ({
    questionId,
    correct,
    sessionId: 's1',
    answeredAt,
  });

  it('TC-APP-141 counts the rules whose questions have both a right and a wrong latest answer', () => {
    const events = [
      answer('q1', true, 1),
      answer('q2', false, 2),
      answer('q3', true, 3),
      answer('q4', true, 4),
      answer('q5', false, 5),
    ];
    expect(unevenRules(questions, events)).toBe(1);
  });

  it('TC-APP-141 goes by the latest answer of each question, in the order the learner gave them', () => {
    const events = [answer('q2', true, 9), answer('q1', true, 1), answer('q2', false, 2)];
    expect(unevenRules(questions, events)).toBe(0);
    expect(unevenRules(questions, [])).toBe(0);
  });
});
