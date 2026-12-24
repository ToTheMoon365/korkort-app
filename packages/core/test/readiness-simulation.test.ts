import { describe, expect, it } from 'vitest';

import { estimateReadiness, readinessData } from '../src/index.ts';
import {
  defaultLearnerSettings,
  simulatedBank,
  simulatedFormat,
  simulateLearners,
  type LearnerSettings,
} from './simulated-learners.ts';

interface Result {
  needed: number;
  estimate: number;
  passRate: number;
}

/** The simulation takes a few seconds. */
const timeout = 60_000;

function simulate(settings: LearnerSettings): Result[] {
  const questions = simulatedBank(settings);
  return simulateLearners(settings).map((learner) => {
    const request = {
      questions,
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
}

function mean(values: readonly number[]): number {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

/** How far the mean estimate of the learners is from their mean pass rate. */
function error(results: readonly Result[]): number {
  return Math.abs(
    mean(results.map(({ estimate }) => estimate)) - mean(results.map(({ passRate }) => passRate)),
  );
}

describe('readiness calibration', () => {
  it.each([
    ['after 14 to 40 days', defaultLearnerSettings],
    // The estimate rests on the fewest answers on the day when it first shows (SWR-APP-033).
    ['on the first day that it shows', { ...defaultLearnerSettings, untilShown: true }],
    [
      'when most of what they know about a rule carries over to its other questions',
      { ...defaultLearnerSettings, perRule: 3, carriesOver: 0.9 },
    ],
  ])(
    'TC-APP-024 keeps the mean estimate of 1,000 simulated learners within 5 points of their pass rate, and of each fifth of them within 10, %s',
    (_when, settings) => {
      const results = simulate(settings);
      expect(results).toHaveLength(1000);
      expect(results.every(({ needed }) => needed === 0)).toBe(true);
      expect(error(results)).toBeLessThanOrEqual(0.05);
      // The mean alone would also pass for an estimate that says the same to everyone.
      const ranked = results.toSorted((a, b) => a.estimate - b.estimate);
      for (let fifth = 0; fifth < 5; fifth += 1) {
        const group = ranked.slice(fifth * 200, (fifth + 1) * 200);
        expect(error(group), `fifth ${String(fifth + 1)}`).toBeLessThanOrEqual(0.1);
      }
    },
    timeout,
  );

  it(
    'TC-APP-024 keeps the mean estimate within 5 points also when the learners have had all the questions, so that their exams repeat them',
    () => {
      const results = simulate({ ...defaultLearnerSettings, perArea: 60 });
      expect(results.every(({ needed }) => needed === 0)).toBe(true);
      expect(error(results)).toBeLessThanOrEqual(0.05);
    },
    timeout,
  );
});
