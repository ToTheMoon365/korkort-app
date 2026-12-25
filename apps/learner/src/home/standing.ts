// Where the learner stands now, from the answers on the device, as the head of
// Home (C36) and of the settings (S24) show it.
import {
  estimateLikelyScore,
  examShortfalls,
  readinessData,
  type AnswerEvent,
} from '@teoriproffs/core';
import {
  answerEvents,
  publishedQuestions,
  submittedExamIds,
  type Database,
  type InstalledRelease,
  type StoredQuestion,
} from '@teoriproffs/local-store';

import { answersTowards, standingOf, type Standing } from './home';

/** What the likely score is estimated from. */
interface Studied {
  questions: StoredQuestion[];
  events: AnswerEvent[];
  examSessionIds: ReadonlySet<string>;
  format: InstalledRelease['definition']['examFormat'];
  now: number;
}

/** What the learner has answered in the package, and its questions. */
export function readStudied(
  db: Database,
  { package: packageId, definition }: InstalledRelease,
): Studied {
  return {
    questions: publishedQuestions(db, packageId),
    events: answerEvents(db, packageId),
    examSessionIds: submittedExamIds(db, packageId),
    format: definition.examFormat,
    now: Date.now(),
  };
}

/**
 * Where the learner stands. The likely score stands for an exam that the
 * package can assemble (SWR-APP-174).
 *
 * @param free Whether the learner has the free version.
 */
export function standingFrom(studied: Studied, free: boolean): Standing {
  const { questions, format } = studied;
  return standingOf(
    answersTowards(readinessData(studied), free),
    examShortfalls(questions, format).length === 0 ? () => estimateLikelyScore(studied) : undefined,
    format,
    free,
  );
}
