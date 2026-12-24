// The readiness estimate that goes with the report of the real test
// (SWR-APP-056), for a made-up learner in a package of 240 questions in three
// test areas.
import { describe, expect, it } from '@jest/globals';
import {
  estimateReadiness,
  type AnswerEvent,
  type ExamFormat,
  type ExamQuestion,
} from '@teoriproffs/core';

import { readinessOn } from './summary';

const minute = 60_000;
const day = 24 * 60 * minute;
const now = Date.UTC(2026, 11, 11, 12);
const areas = ['vehicle', 'rules', 'safety'] as const;

/** 80 questions in each test area, each with a knowledge point of its own. */
const questions: ExamQuestion[] = areas.flatMap((testArea) =>
  Array.from({ length: 80 }, (_, index) => ({
    id: `${testArea}-${String(index)}`,
    testArea,
    knowledgePoint: `${testArea}-${String(index)}`,
  })),
);

/** An exam of 12 questions, 4 from each area, of which 10 are scored and 8 pass. */
const format: ExamFormat = {
  questions: 12,
  scored: 10,
  passMark: 8,
  timeLimitMinutes: 10,
  questionsPerTestArea: { vehicle: 4, rules: 4, safety: 4 },
};

/** An answer two days ago to 50 questions of each area, of which 80 % are right. */
const before: AnswerEvent[] = areas.flatMap((area, place) =>
  Array.from({ length: 50 }, (_, index) => ({
    questionId: `${area}-${String(index)}`,
    correct: index < 40,
    sessionId: 'practice',
    answeredAt: now - 2 * day + (place * 50 + index) * minute,
  })),
);

describe('the readiness estimate on the date of an official test (SWR-APP-056)', () => {
  it('TC-APP-043 counts only the answers given until the end of the test date', () => {
    const endOfTestDay = now - day;
    // Twenty more questions of each area answered wrong after the test.
    const after: AnswerEvent[] = areas.flatMap((area, place) =>
      Array.from({ length: 20 }, (_, index) => ({
        questionId: `${area}-${String(50 + index)}`,
        correct: false,
        sessionId: 'practice',
        answeredAt: endOfTestDay + (place * 20 + index + 1) * minute,
      })),
    );
    const input = { questions, examSessionIds: new Set<string>(), format };

    const sent = readinessOn({ ...input, events: [...before, ...after] }, endOfTestDay);

    expect(sent).toBe(
      Math.round(
        100 * estimateReadiness({ ...input, events: before, now: endOfTestDay }).probability,
      ),
    );
    expect(sent).not.toBe(readinessOn({ ...input, events: [...before, ...after] }, now));
    // With one answer less, the learner had too few answers on the test date.
    expect(readinessOn({ ...input, events: before.slice(1) }, endOfTestDay)).toBeNull();
  });
});
