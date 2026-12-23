// A question that a new content release no longer contains (SWR-APP-113),
// in the local store with the release of the test package that the
// development build installs.
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { parseRelease, type ContentRelease } from '@teoriproffs/content-schema';
import { assembleExam } from '@teoriproffs/core';
import {
  answerEvents,
  installRelease,
  publishedQuestions,
  recordAnswer,
  submittedExamIds,
} from '@teoriproffs/local-store';

import { bundledReleases } from '../content/releases';
import { openStore } from '../store/StoreProvider';
import { deleteStore } from '../test/device';

import { progressSummary } from './summary';

const withdrawn = 'test-q-1-01';

function testPackage(): ContentRelease {
  const release = bundledReleases()
    .map(parseRelease)
    .find((each) => each.package.id === 'test');
  if (release === undefined) throw new Error('The development build carries no test package.');
  return release;
}

beforeEach(() => {
  jest.spyOn(Math, 'random').mockReturnValue(0);
  deleteStore();
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('withdrawn questions (SWR-APP-113)', () => {
  it('TC-APP-085 leaves a question that the new release no longer contains out of practice, exams and readiness, and keeps its answers', () => {
    const db = openStore();
    const first = testPackage();
    recordAnswer(
      db,
      { package: 'test', questionId: withdrawn, answer: 'a', sessionId: 'session-1' },
      { now: Date.parse('2027-03-10T09:00:00Z'), random: new Uint8Array(10).fill(1) },
    );

    const next: ContentRelease = {
      ...first,
      number: first.number + 1,
      questions: first.questions.filter((question) => question.id !== withdrawn),
    };
    expect(installRelease(db, next, '2027-03-11T09:00:00Z')).toBe(true);

    const questions = publishedQuestions(db, 'test');
    expect(questions.map((question) => question.id)).not.toContain(withdrawn);
    expect(publishedQuestions(db, 'test', 'area-1')).toHaveLength(29);
    for (let draw = 0; draw < 20; draw += 1) {
      const exam = assembleExam(questions, next.package.examFormat, () => (draw + 0.5) / 20);
      expect(exam.paper.questionIds).not.toContain(withdrawn);
    }
    const summary = progressSummary({
      questions,
      events: answerEvents(db, 'test'),
      examSessionIds: submittedExamIds(db, 'test'),
      format: next.package.examFormat,
      now: Date.parse('2027-03-11T10:00:00Z'),
    });
    expect(summary.areas.find((area) => area.testArea === 'area-1')?.answered).toBe(0);
    expect(summary.data.answered).toBe(0);

    expect(answerEvents(db, 'test')).toEqual([
      expect.objectContaining({ questionId: withdrawn, answer: 'a' }),
    ]);
  });
});
