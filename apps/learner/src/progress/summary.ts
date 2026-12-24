// The readiness estimate that goes with the report of the real test (S21,
// SWR-APP-056), from the core. Framsteg reads its own figures in
// progressFacts.ts.
import {
  estimateReadiness,
  readinessData,
  type AnswerEvent,
  type ExamFormat,
  type ExamQuestion,
} from '@teoriproffs/core';

interface ReadinessInput {
  /** The published questions of the package on the device. */
  questions: readonly ExamQuestion[];
  /** All the learner's answer events of the package. */
  events: readonly AnswerEvent[];
  /** The sessions that were submitted exam simulations. */
  examSessionIds: ReadonlySet<string>;
  /** The exam format of the installed release. */
  format: ExamFormat;
}

/**
 * The readiness estimate in percent as it was at the end of a day, from the
 * answers given until then, or null when the learner had not answered enough
 * by then (SWR-APP-033). The app sends it with an official result.
 *
 * @param endOfDay The end of the day, in milliseconds since 1970-01-01 UTC.
 */
export function readinessOn(input: ReadinessInput, endOfDay: number): number | null {
  const request = {
    ...input,
    events: input.events.filter((event) => event.answeredAt <= endOfDay),
    now: endOfDay,
  };
  if (readinessData(request).needed > 0) return null;
  return Math.round(100 * estimateReadiness(request).probability);
}
