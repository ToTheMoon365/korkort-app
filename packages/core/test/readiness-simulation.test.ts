import { beforeAll, describe, expect, it } from 'vitest';

import { estimateReadiness, readinessData } from '../src/index.ts';
import {
  defaultLearnerSettings,
  simulatedFormat,
  simulatedQuestions,
  simulateLearners,
} from './simulated-learners.ts';

interface Result {
  needed: number;
  estimate: number;
  passRate: number;
}

function mean(values: readonly number[]): number {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

describe('readiness calibration', () => {
  let results: Result[] = [];

  // The simulation takes a few seconds.
  beforeAll(() => {
    results = simulateLearners(defaultLearnerSettings).map((learner) => {
      const request = {
        questions: simulatedQuestions,
        events: learner.events,
        now: learner.now,
        format: simulatedFormat,
      };
      return {
        needed: readinessData(request).needed,
        estimate: estimateReadiness({ ...request, examSessionIds: learner.examSessionIds })
          .probability,
        passRate: learner.passRate,
      };
    });
  }, 60_000);

  it('TC-APP-024 keeps the mean estimate of 1,000 simulated learners within 5 points of their pass rate', () => {
    expect(results).toHaveLength(1000);
    expect(results.every(({ needed }) => needed === 0)).toBe(true);
    const difference =
      mean(results.map(({ estimate }) => estimate)) - mean(results.map(({ passRate }) => passRate));
    expect(Math.abs(difference)).toBeLessThanOrEqual(0.05);
  });

  it('keeps each fifth of the learners, ranked by their estimate, within 10 points of their pass rate', () => {
    // The mean alone would also pass for an estimate that says the same to everyone.
    const ranked = results.toSorted((a, b) => a.estimate - b.estimate);
    for (let fifth = 0; fifth < 5; fifth += 1) {
      const group = ranked.slice(fifth * 200, (fifth + 1) * 200);
      const difference =
        mean(group.map(({ estimate }) => estimate)) - mean(group.map(({ passRate }) => passRate));
      expect(Math.abs(difference), `fifth ${String(fifth + 1)}`).toBeLessThanOrEqual(0.1);
    }
  });
});
