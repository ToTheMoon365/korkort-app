/** One answer by the learner, as the app stores it (ADR-001, principle 3). */
export interface AnswerEvent {
  questionId: string;
  correct: boolean;
  /** The study session in which the learner answered. */
  sessionId: string;
  /** When the learner answered, in milliseconds since 1970-01-01 UTC. */
  answeredAt: number;
}

/** What the core knows about one question that the learner has answered. */
export interface QuestionRecord {
  /** The mastery estimate, between 0 and 1 (SWR-APP-024). */
  mastery: number;
  /**
   * The days from the last answer until the question is due again: longer
   * after each correct answer (SWR-APP-026), and 0 after a wrong answer,
   * which SWR-APP-027 schedules by questions instead of days.
   */
  intervalDays: number;
  /** The learner's most recent answer to the question. */
  last: AnswerEvent;
}

/**
 * The estimate before the first answer. With it, one correct answer gives
 * 0.8125, above the default threshold of 0.8, so a question answered
 * correctly at the first try is not weak. A question answered wrongly needs
 * two correct answers in a row: 0.3125, then 0.65625, then 0.828125.
 */
const prior = 0.625;
/** How far one answer moves the estimate towards 1 or 0. */
const learningRate = 0.5;
const firstIntervalDays = 1;
const intervalGrowth = 2.5;
/**
 * The days until a question that was answered correctly at the first try
 * comes again. The next day it would only feel like the same question, and
 * the time goes to what the learner does not know yet (D-202).
 */
const knownAtOnceDays = 7;

/**
 * One record per answered question, from the learner's answer events.
 *
 * The events are taken in the order of `answeredAt`, so events synced late
 * from another device count in the right place. Events with the same time
 * keep their order.
 *
 * The mastery estimate is a moving average of the question's own answers. It
 * starts at 0.625, and each answer moves it halfway towards 1 when correct
 * and halfway towards 0 when wrong. It therefore stays between 0 and 1 and
 * depends only on the question's own events, and a correct answer never
 * lowers it while a wrong answer never raises it (SWR-APP-024). Recent
 * answers weigh most, so a question that the learner has learned recovers
 * quickly.
 */
export function questionRecords(events: readonly AnswerEvent[]): Map<string, QuestionRecord> {
  const records = new Map<string, QuestionRecord>();
  for (const event of inAnswerOrder(events)) {
    const previous = records.get(event.questionId);
    const nextDays = previous === undefined ? knownAtOnceDays : nextInterval(previous.intervalDays);
    records.set(event.questionId, {
      mastery: masteryAfter(previous?.mastery, event.correct),
      intervalDays: event.correct ? nextDays : 0,
      last: event,
    });
  }
  return records;
}

/** The events in the order the learner gave them. */
export function inAnswerOrder<Event extends { answeredAt: number }>(
  events: readonly Event[],
): Event[] {
  return [...events].sort((a, b) => a.answeredAt - b.answeredAt);
}

/**
 * The mastery estimate after an answer, from the estimate before it, which is
 * undefined before the first answer (SWR-APP-024).
 */
export function masteryAfter(before: number | undefined, correct: boolean): number {
  const mastery = before ?? prior;
  return correct ? mastery + learningRate * (1 - mastery) : mastery * (1 - learningRate);
}

/** 1 day after the first correct answer to what was wrong, then 2.5 times longer each time, rounded up: 1, 3, 8, 20, 50 days. */
export function nextInterval(days: number): number {
  return days === 0 ? firstIntervalDays : Math.ceil(days * intervalGrowth);
}
