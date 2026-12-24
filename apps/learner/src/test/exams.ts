// Puts submitted exams of the test package on the device, as a learner who
// has taken them has them (SWR-APP-020). The exam has 12 questions, 10 scored,
// with the pass mark 8, and the free exam 10 questions, all scored.
import { assembleExam, seededRandom, type AssembledExam } from '@teoriproffs/core';
import {
  answerExamQuestion,
  installedRelease,
  publishedQuestions,
  startExam,
  submitExam,
} from '@teoriproffs/local-store';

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

/** The test package on the device, with the format of its whole exam and of the free one. */
function testPackage() {
  const definition = installedRelease(openStore(), 'test')?.definition;
  const freeTier = definition?.freeTier;
  if (definition === undefined || freeTier === undefined) {
    throw new Error('The device has no test package with a free tier.');
  }
  return { definition, freeTier, questions: publishedQuestions(openStore(), 'test') };
}

/** Takes an exam, whose last scored questions get a wrong answer, and gives its ID and the questions missed. */
export function takeExam({ right, at, minutes = 7, free = false }: Taken): {
  id: string;
  questionIds: readonly string[];
  missed: string[];
} {
  const { definition, freeTier, questions } = testPackage();
  taken += 1;
  const assembled = assembleExam(
    free ? freeExamQuestions(questions, freeTier) : questions,
    free ? freeTier.examFormat : definition.examFormat,
    seededRandom(taken),
  );
  const scored = new Set(assembled.key.scoredIds);
  const missed = assembled.paper.questionIds.filter((id) => scored.has(id)).slice(right);
  const id = submitAnswers(assembled, { wrong: missed, none: [], at, minutes, free });
  return { id, questionIds: assembled.paper.questionIds, missed };
}

/**
 * Takes a whole exam of these 12 questions in this order, of which the first
 * 10 count, and gives its ID. The others than the wrong ones and those
 * without an answer are answered right.
 */
export function takeExamOf({
  questions,
  wrong = [],
  none = [],
  at,
  minutes = 7,
}: {
  questions: readonly string[];
  wrong?: readonly string[];
  none?: readonly string[];
  at: number;
  minutes?: number;
}): string {
  const { scored, passMark, timeLimitMinutes } = testPackage().definition.examFormat;
  return submitAnswers(
    {
      paper: { questionIds: questions, timeLimitMinutes },
      key: { scoredIds: questions.slice(0, scored), passMark },
    },
    { wrong, none, at, minutes, free: false },
  );
}

/**
 * Begins a whole exam at the time `at` and answers its first questions right,
 * and leaves it in progress, as a learner who closes the app does.
 */
export function beginExam({ at, answered }: { at: number; answered: number }): void {
  const { definition, questions } = testPackage();
  taken += 1;
  const assembled = assembleExam(questions, definition.examFormat, seededRandom(taken));
  const none = assembled.paper.questionIds.slice(answered);
  answerExam(assembled, { wrong: [], none, startedAt: at, free: false });
}

/** Starts an exam, answers its questions and submits it, and gives its ID. */
function submitAnswers(
  assembled: AssembledExam,
  {
    at,
    minutes,
    ...answers
  }: {
    wrong: readonly string[];
    none: readonly string[];
    at: number;
    minutes: number;
    free: boolean;
  },
): string {
  const id = answerExam(assembled, { ...answers, startedAt: at - minutes * 60_000 });
  submitExam(openStore(), id, { now: at, randomBytes });
  return id;
}

/** Starts an exam and answers its questions, and gives its ID. */
function answerExam(
  assembled: AssembledExam,
  {
    wrong,
    none,
    startedAt,
    free,
  }: {
    wrong: readonly string[];
    none: readonly string[];
    startedAt: number;
    free: boolean;
  },
): string {
  const db = openStore();
  const { definition, freeTier, questions } = testPackage();
  const { timeLimitMinutes } = free ? freeTier.examFormat : definition.examFormat;
  const exam = startExam(
    db,
    { package: 'test', assembled, timeLimitMinutes, free },
    { now: startedAt, random: randomBytes(10) },
  );
  for (const questionId of exam.questionIds) {
    if (none.includes(questionId)) continue;
    const option = questions
      .find((question) => question.id === questionId)
      ?.options.find((candidate) => candidate.correct !== wrong.includes(questionId));
    if (option === undefined) throw new Error(`Question ${questionId} has too few options.`);
    answerExamQuestion(db, exam.id, { questionId, answer: option.id }, startedAt + 1000);
  }
  return exam.id;
}
