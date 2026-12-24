import { beforeAll, describe, expect, it } from 'vitest';

import { estimateLikelyScore, estimateReadiness } from '../src/index.ts';
import {
  defaultLearnerSettings,
  simulatedBank,
  simulatedFormat,
  simulateLearners,
} from './simulated-learners.ts';

interface Result {
  expected: number;
  width: number;
  /** The true chance that the learner's score falls within the estimated range. */
  covered: number;
  /** The learner's true expected score. */
  trueExpected: number;
}

function mean(values: readonly number[]): number {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

const answerCounts = [20, 60, 150] as const;
const questions = simulatedBank(defaultLearnerSettings);

describe('likely score calibration', () => {
  const results = new Map<number, Result[]>();

  // The simulation takes a few seconds.
  beforeAll(() => {
    for (const answers of answerCounts) {
      const learners = simulateLearners({ ...defaultLearnerSettings, answers });
      results.set(
        answers,
        learners.map((learner) => {
          const request = {
            questions,
            events: learner.events,
            now: learner.now,
            format: simulatedFormat,
            examSessionIds: learner.examSessionIds,
          };
          const likely = estimateLikelyScore(request);
          return {
            expected: likely.expected,
            width: likely.high - likely.low,
            covered: learner.scoreChances
              .slice(likely.low, likely.high + 1)
              .reduce((sum, chance) => sum + chance, 0),
            trueExpected: learner.scoreChances.reduce(
              (sum, chance, score) => sum + chance * score,
              0,
            ),
          };
        }),
      );
    }
  }, 120_000);

  it.each(answerCounts)(
    'TC-APP-137 puts the score of 1,000 simulated learners with %i answers within the range 75 to 85 times in 100',
    (answers) => {
      const group = results.get(answers) ?? [];
      expect(group).toHaveLength(1000);
      const coverage = mean(group.map(({ covered }) => covered));
      expect(coverage).toBeGreaterThanOrEqual(0.75);
      expect(coverage).toBeLessThanOrEqual(0.85);
    },
  );

  it.each(answerCounts)(
    'TC-APP-137 keeps the mean likely score with %i answers within 2 points of the mean score',
    (answers) => {
      const group = results.get(answers) ?? [];
      const difference =
        mean(group.map(({ expected }) => expected)) -
        mean(group.map(({ trueExpected }) => trueExpected));
      expect(Math.abs(difference)).toBeLessThanOrEqual(2);
    },
  );

  it('TC-APP-137 narrows the range as the answers grow', () => {
    const widths = answerCounts.map((answers) =>
      mean((results.get(answers) ?? []).map(({ width }) => width)),
    );
    expect(widths[1]).toBeLessThan(widths[0] ?? 0);
    expect(widths[2]).toBeLessThan(widths[1] ?? 0);
  });
});

describe('likely score', () => {
  it('TC-APP-137 gives the readiness estimate as the share of the scores at or above the pass mark', () => {
    const [learner] = simulateLearners({ ...defaultLearnerSettings, learners: 1, answers: 60 });
    if (learner === undefined) throw new Error('No learner was simulated.');
    const request = {
      questions,
      events: learner.events,
      now: learner.now,
      format: simulatedFormat,
      examSessionIds: learner.examSessionIds,
    };
    const likely = estimateLikelyScore(request);
    expect(likely.probability).toBeCloseTo(estimateReadiness(request).probability, 10);
    expect(likely.low).toBeLessThanOrEqual(Math.round(likely.expected));
    expect(likely.high).toBeGreaterThanOrEqual(Math.round(likely.expected));
    expect(likely.high).toBeLessThanOrEqual(simulatedFormat.scored);
  });
});
