import { beforeAll, describe, expect, it } from 'vitest';

import {
  planLearnerSettings,
  simulatePlanLearners,
  simulationReport,
  type PlanSimulationReport,
} from './plan-simulation.ts';

/**
 * TC-APP-146 is an analysis of 1,000 learners at each level, which
 * `pnpm simulate:plan` runs before each delivery in about 8 minutes. The
 * tests run its first 100 learners at each level against the same target.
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

    it('TC-APP-146 makes 9 in 10 learners kortklar by a test day 21 days or more ahead', () => {
      expect(report.learners).toBe(learners);
      expect(report.target.share).toBeGreaterThanOrEqual(0.9);
    });
  },
);
