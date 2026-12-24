import { beforeAll, describe, expect, it } from 'vitest';

import {
  planLearnerSettings,
  simulatePlanLearners,
  simulationReport,
  type PlanSimulationReport,
} from './plan-simulation.ts';

/**
 * TC-APP-146 is an analysis of 1,000 learners at each level, which
 * `pnpm simulate:plan` runs against the target of 9 in 10 before each
 * delivery, in about 8 minutes. The tests run its first 100 learners at each
 * level, to catch a change that makes the plan clearly worse. So few learners
 * vary by chance: in the analysis of 2026-12-24, the ten hundreds of "begun"
 * lay between 87 and 97 %, and all of them together at 92.5 %. So a hundred
 * may be two standard errors under the target, and the analysis may not.
 */
const learners = 100;

describe.each(['begun', 'some', 'soon'] as const)(
  'the plan simulation of the level %s (SYS-224, SWR-APP-187, SWR-APP-189)',
  (level) => {
    let report: PlanSimulationReport;

    // The simulation takes about 15 seconds.
    beforeAll(() => {
      report = simulationReport(level, simulatePlanLearners(planLearnerSettings(level, learners)));
    }, 300_000);

    it('TC-APP-146 makes 9 in 10 learners provklar by a test day 21 days or more ahead', () => {
      expect(report.learners).toBe(learners);
      const standardError = Math.sqrt((0.9 * 0.1) / report.target.learners);
      expect(report.target.share).toBeGreaterThanOrEqual(0.9 - 2 * standardError);
    });
  },
);
