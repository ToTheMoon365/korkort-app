// Puts submitted exams of the test package on the device, as a learner who
// has taken them has them (SWR-APP-020). The exam has 12 questions, 10 scored,
// with the pass mark 8, and the free exam 10 questions, all scored.
import { assembleExam, seededRandom } from '@kortklar/core';
import {
  answerExamQuestion,
  installedRelease,
  publishedQuestions,
  startExam,
  submitExam,
} from '@kortklar/local-store';

import { freeExamQuestions } from '../access/offer';
import { openStore } from '../store/StoreProvider';

/** The exams taken, so that each gets its own questions and IDs. */
let taken = 0;
let made = 0;

/** Bytes for an ID that no other call gives. */
function randomBytes(count: number): Uint8Array {
  made += 1;
  return new Uint8Array(count).map((_, place) => (made >> (8 * (place % 4))) & 255);
}

interface Taken {
  /** The right answers among the scored questions. The questions that do not count are answered right. */
  right: number;
  /** When the learner submits it, in milliseconds since 1970. */
  at: number;
  minutes?: number;
  /** Whether it is the free exam of the free tier. */
  free?: boolean;
}

/** Takes an exam, whose last scored questions get a wrong answer, and gives its ID and the questions missed. */
export function takeExam({ right, at, minutes = 7, free = false }: Taken): {
  id: string;
  questionIds: readonly string[];
  missed: string[];
} {
  const db = openStore();
  const definition = installedRelease(db, 'test')?.definition;
  const freeTier = definition?.freeTier;
  if (definition === undefined || freeTier === undefined) {
    throw new Error('The device has no test package with a free tier.');
  }
  const all = publishedQuestions(db, 'test');
  const format = free ? freeTier.examFormat : definition.examFormat;
  taken += 1;
  const assembled = assembleExam(
    free ? freeExamQuestions(all, freeTier) : all,
    format,
    seededRandom(taken),
  );
  const startedAt = at - minutes * 60_000;
  const exam = startExam(
    db,
    { package: 'test', assembled, timeLimitMinutes: format.timeLimitMinutes, free },
    { now: startedAt, random: randomBytes(10) },
  );
  const scored = new Set(assembled.key.scoredIds);
  const missed = exam.questionIds.filter((id) => scored.has(id)).slice(right);
  for (const questionId of exam.questionIds) {
    const option = all
      .find((question) => question.id === questionId)
      ?.options.find((candidate) => candidate.correct !== missed.includes(questionId));
    if (option === undefined) throw new Error(`Question ${questionId} has too few options.`);
    answerExamQuestion(db, exam.id, { questionId, answer: option.id }, startedAt + 1000);
  }
  submitExam(db, exam.id, { now: at, randomBytes });
  return { id: exam.id, questionIds: exam.questionIds, missed };
}
