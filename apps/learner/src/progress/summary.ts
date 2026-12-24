// What the progress screen shows (WP-047), from the core's estimates.
import {
  areaProgress,
  estimateReadiness,
  readinessData,
  type AnswerEvent,
  type AreaProgress,
  type ExamFormat,
  type ExamQuestion,
  type Readiness,
  type ReadinessData,
} from '@teoriproffs/core';

export interface ProgressInput {
  /** The published questions of the package on the device. */
  questions: readonly ExamQuestion[];
  /** All the learner's answer events of the package. */
  events: readonly AnswerEvent[];
  /** The sessions that were submitted exam simulations. */
  examSessionIds: ReadonlySet<string>;
  /** The exam format of the installed release. */
  format: ExamFormat;
  /** The time now, in milliseconds since 1970-01-01 UTC. */
  now: number;
}

export interface ProgressSummary {
  /** The answers that the readiness estimate still needs (SWR-APP-033). */
  data: ReadinessData;
  /**
   * The readiness estimate with the expected share per test area
   * (SWR-APP-031, SWR-APP-032), only when the learner has answered enough
   * questions (SWR-APP-033).
   */
  readiness: Readiness | undefined;
  /** The progress in each test area that has questions (SWR-APP-034). */
  areas: AreaProgress[];
  /**
   * The pass mark's share of the scored questions, from 0 to 1, against
   * which the bar of each test area shows its share (SWR-APP-212).
   */
  pass: number;
}

/** The learner's readiness and progress in the package. */
export function progressSummary(input: ProgressInput): ProgressSummary {
  const data = readinessData(input);
  return {
    data,
    readiness: data.needed === 0 ? estimateReadiness(input) : undefined,
    areas: areaProgress(input),
    pass: input.format.passMark / input.format.scored,
  };
}

/** A share between 0 and 1 as a whole percentage. */
export function percentOf(share: number): number {
  return Math.round(100 * share);
}

/**
 * The readiness estimate in percent as it was at the end of a day, from the
 * answers given until then, or null when the learner had not answered enough
 * by then. The app sends it with an official result (SWR-APP-056).
 *
 * @param endOfDay The end of the day, in milliseconds since 1970-01-01 UTC.
 */
export function readinessOn(input: Omit<ProgressInput, 'now'>, endOfDay: number): number | null {
  const { readiness } = progressSummary({
    ...input,
    events: input.events.filter((event) => event.answeredAt <= endOfDay),
    now: endOfDay,
  });
  return readiness === undefined ? null : percentOf(readiness.probability);
}
