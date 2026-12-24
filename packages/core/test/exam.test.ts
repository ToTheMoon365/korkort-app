import { loadTestPackage } from '@teoriproffs/test-package';
import { describe, expect, it } from 'vitest';

import {
  assembleExam,
  examShortfalls,
  scoreExam,
  seededRandom,
  type ExamFormat,
  type ExamKey,
} from '../src/index.ts';

const { definition, questions } = loadTestPackage();
const format = definition.examFormat;
const byId = new Map(questions.map((question) => [question.id, question]));
const seeds = Array.from({ length: 1000 }, (_, index) => index + 1);

/** An answer set in which exactly the first `count` scored questions are correct. */
function correctScored(key: ExamKey, count: number): (questionId: string) => boolean {
  const correct = new Set(key.scoredIds.slice(0, count));
  return (questionId) => correct.has(questionId);
}

describe('exam assembly', () => {
  it('TC-APP-010 gives every exam the questions per test area of the format, from the release, each knowledge point once', () => {
    const faults: string[] = [];
    for (const seed of seeds) {
      const { paper } = assembleExam(questions, format, seededRandom(seed));
      const chosen = paper.questionIds.map((id) => byId.get(id));
      if (chosen.some((question) => question === undefined))
        faults.push(`${String(seed)}: not in the release`);
      for (const [area, count] of Object.entries(format.questionsPerTestArea)) {
        const inArea = chosen.filter((question) => question?.testArea === area).length;
        if (inArea !== count) faults.push(`${String(seed)}: ${area} has ${String(inArea)}`);
      }
      const points = chosen.map((question) => question?.knowledgePoint);
      if (new Set(points).size !== points.length)
        faults.push(`${String(seed)}: a knowledge point twice`);
      if (paper.questionIds.length !== format.questions)
        faults.push(`${String(seed)}: wrong length`);
    }
    expect(faults).toEqual([]);
  });

  it('gives the same exam for the same seed and mixes the test areas', () => {
    const first = assembleExam(questions, format, seededRandom(42));
    expect(assembleExam(questions, format, seededRandom(42))).toEqual(first);
    const areas = first.paper.questionIds.map((id) => byId.get(id)?.testArea);
    expect(areas.slice(0, 4).every((area) => area === areas[0])).toBe(false);
  });

  it('keeps the exact number of questions when a test area has too few knowledge points', () => {
    const onePoint = questions.map((question) => ({
      ...question,
      knowledgePoint: question.testArea,
    }));
    const { paper } = assembleExam(onePoint, format, seededRandom(1));
    expect(paper.questionIds).toHaveLength(format.questions);
  });

  it('refuses a test area with too few questions, and a format that does not add up', () => {
    const fewer = questions.filter(
      (question) => question.testArea !== 'area-2' || question.id.endsWith('1'),
    );
    expect(() => assembleExam(fewer, format, seededRandom(1))).toThrow(
      'Test area area-2 has 3 questions, but the exam format needs 4.',
    );
    const broken: ExamFormat = { ...format, questions: 13 };
    expect(() => assembleExam(questions, broken, seededRandom(1))).toThrow(
      'The exam format has 13 questions, but its test areas add up to 12.',
    );
    const unreachable: ExamFormat = { ...format, passMark: format.scored + 1 };
    expect(() => assembleExam(questions, unreachable, seededRandom(1))).toThrow(
      /within its 12 questions/,
    );
  });

  it('names the test areas that lack questions for an exam, so that the app offers an exam only without them', () => {
    expect(examShortfalls(questions, format)).toEqual([]);

    const fewer = questions.filter(
      (question) => question.testArea !== 'area-2' || question.id.endsWith('1'),
    );
    expect(examShortfalls(fewer, format)).toEqual([
      { testArea: 'area-2', needed: 4, available: 3 },
    ]);

    const oneArea = questions.filter((question) => question.testArea === 'area-1');
    expect(examShortfalls(oneArea, format)).toEqual([
      { testArea: 'area-2', needed: 4, available: 0 },
      { testArea: 'area-3', needed: 4, available: 0 },
    ]);
  });
});

describe('scored questions and the pass mark', () => {
  it('TC-APP-011 scores exactly the defined number at random, hides them from the screens, and passes from the pass mark', () => {
    const scoredSets = new Set<string>();
    for (const seed of seeds) {
      const { paper, key } = assembleExam(questions, format, seededRandom(seed));
      expect(new Set(key.scoredIds).size).toBe(format.scored);
      expect(key.scoredIds.every((id) => paper.questionIds.includes(id))).toBe(true);
      expect(Object.keys(paper).toSorted()).toEqual(['questionIds', 'timeLimitMinutes']);
      scoredSets.add(key.scoredIds.toSorted().join());
    }
    expect(scoredSets.size).toBeGreaterThan(990);

    const { paper, key } = assembleExam(questions, format, seededRandom(7));
    expect(scoreExam(key, correctScored(key, format.passMark - 1)).passed).toBe(false);
    expect(scoreExam(key, correctScored(key, format.passMark)).passed).toBe(true);
    expect(scoreExam(key, correctScored(key, format.passMark + 1)).passed).toBe(true);

    const unscored = new Set(paper.questionIds.filter((id) => !key.scoredIds.includes(id)));
    const onlyUnscoredRight = scoreExam(key, (id) => unscored.has(id));
    expect(onlyUnscoredRight).toEqual({ scored: 10, correctScored: 0, passMark: 8, passed: false });
  });
});

describe('the exam format of the release', () => {
  it('TC-APP-088 follows a new format of 14 questions and a pass mark of 10 without a code change', () => {
    const newFormat: ExamFormat = {
      ...format,
      questions: 14,
      scored: 12,
      passMark: 10,
      timeLimitMinutes: 12,
      questionsPerTestArea: { 'area-1': 5, 'area-2': 5, 'area-3': 4 },
    };
    const { paper, key } = assembleExam(questions, newFormat, seededRandom(3));
    expect(paper.questionIds).toHaveLength(14);
    expect(paper.timeLimitMinutes).toBe(12);
    expect(key.scoredIds).toHaveLength(12);
    expect(scoreExam(key, correctScored(key, 9)).passed).toBe(false);
    expect(scoreExam(key, correctScored(key, 10)).passed).toBe(true);
  });
});
