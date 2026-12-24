// TC-APP-146, the analysis of the plan (SYS-224): simulates 1,000 learners at
// each level of S31, who follow the plan of Din plan, and prints the report as
// a Markdown table for the record. Run it before each delivery with
// `pnpm simulate:plan`. It takes about 8 minutes, and it fails when fewer
// than 9 in 10 of the learners at any level whose test day is 21 days or more
// ahead are provklar on it.
import {
  planLearnerSettings,
  reportTable,
  simulatePlanLearners,
  simulationReport,
} from './plan-simulation.ts';

const reports = (['begun', 'some', 'soon'] as const).map((level) =>
  simulationReport(level, simulatePlanLearners(planLearnerSettings(level))),
);
console.log(reportTable(reports));
if (reports.some((report) => report.target.share < 0.9)) process.exitCode = 1;
