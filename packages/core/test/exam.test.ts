import { loadTestPackage } from '@teoriproffs/test-package';
import { describe, expect, it } from 'vitest';

import {
  assembleExam,
  examShortfalls,
  lastMet,
  scoreExam,
  seededRandom,
  type ExamFormat,
  type ExamKey,
  type ExamQuestion,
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

  it('TC-APP-246 spreads the test areas over the whole exam, and never has two of the same in a row', () => {
    for (const seed of seeds.slice(0, 100)) {
      const { paper } = assembleExam(questions, format, seededRandom(seed));
      const areas = paper.questionIds.map((id) => byId.get(id)?.testArea);
      expect(areas.some((area, place) => area === areas[place - 1])).toBe(false);
      for (let part = 0; part < 12; part += 6) {
        expect(new Set(areas.slice(part, part + 6)).size).toBe(3);
      }
    }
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

describe('TC-APP-247 the questions of an exam are new to the learner (SWR-APP-297)', () => {
  const minute = 60 * 1000;
  const hour = 60 * minute;
  const start = Date.UTC(2027, 0, 4);
  /** Area 1 has 30 questions, two about each of its 15 rules, and an exam takes four. */
  const inArea = questions.filter((question) => question.testArea === 'area-1');

  function fromArea1(questionIds: readonly string[]): string[] {
    return questionIds.filter((id) => byId.get(id)?.testArea === 'area-1');
  }

  function rulesOf(questionIds: readonly string[], bank: readonly ExamQuestion[] = questions) {
    return new Set(
      bank.filter(({ id }) => questionIds.includes(id)).map(({ knowledgePoint }) => knowledgePoint),
    );
  }

  /** Exams that follow each other, each an hour after the one before, whose questions the learner has met then. */
  function examsInARow(
    count: number,
    seed: number,
    bank: readonly ExamQuestion[] = questions,
  ): string[][] {
    const random = seededRandom(seed);
    const shown: { questionId: string; at: number }[] = [];
    return Array.from({ length: count }, (_, index) => {
      const { paper } = assembleExam(bank, format, random, lastMet([], shown));
      for (const questionId of paper.questionIds) {
        shown.push({ questionId, at: start + index * hour });
      }
      return [...paper.questionIds];
    });
  }

  it('asks no question again until the learner has met them all, and then those met longest ago', () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      const exams = examsInARow(20, seed);
      // The 90 questions are 30 in each area, so four in each last for seven exams.
      expect(new Set(exams.slice(0, 7).flat()).size).toBe(84);
      const again = exams.flatMap((exam, place) => {
        const before = new Set(exams.slice(Math.max(0, place - 5), place).flat());
        return exam.filter((id) => before.has(id));
      });
      expect(again).toEqual([]);
      expect(new Set(exams.flat()).size).toBe(90);
    }
  });

  it('shares no question with the exam before, also when an area has fewer rules than the exam asks for', () => {
    // The 30 questions of area 1 are about three rules here: 20, 6 and 4 of them.
    const fewRules = questions.map((question) => {
      const place = inArea.indexOf(question);
      if (place === -1) return question;
      return {
        ...question,
        knowledgePoint: place < 20 ? 'large' : place < 26 ? 'middle' : 'small',
      };
    });
    for (const seed of [1, 2, 3, 4, 5]) {
      const exams = examsInARow(20, seed, fewRules).map(fromArea1);
      expect(new Set(exams.slice(0, 7).flat()).size).toBe(28);
      exams.forEach((exam, place) => {
        expect(exam).toHaveLength(4);
        const before = new Set(exams[place - 1]);
        expect(exam.filter((id) => before.has(id))).toEqual([]);
      });
      // One question is about each rule before a second is about any.
      expect(rulesOf(exams[0] ?? [], fewRules).size).toBe(3);
    }
  });

  it('counts an answer in practice as met, and a question left without an answer in an exam too', () => {
    // All but five of the area's questions have come up, some with an answer and some without.
    const events = inArea.slice(0, 15).map((question, index) => ({
      questionId: question.id,
      correct: index % 2 === 0,
      sessionId: 'practice',
      answeredAt: start + index * 1000,
    }));
    const leftOpen = inArea
      .slice(15, 25)
      .map((question) => ({ questionId: question.id, at: start + hour }));
    const met = lastMet(events, leftOpen);
    expect(met.size).toBe(25);
    expect(met.get(inArea[0]?.id ?? '')).toBe(start);
    const unmet = inArea.slice(25).map(({ id }) => id);
    for (const seed of [1, 2, 3, 4, 5]) {
      const { paper } = assembleExam(questions, format, seededRandom(seed), met);
      const chosen = fromArea1(paper.questionIds);
      // The four are new, although the five new ones are about only three rules.
      expect(chosen).toHaveLength(4);
      expect(chosen.filter((id) => !unmet.includes(id))).toEqual([]);
      expect(rulesOf(chosen).size).toBe(3);
    }
  });

  it('adds those met longest ago about other rules when the new ones are too few', () => {
    // The learner has met the first 28 questions, one a minute, and the two others are about the last rule.
    const met = new Map(inArea.slice(0, 28).map(({ id }, index) => [id, start + index * minute]));
    for (const seed of [1, 2, 3, 4, 5]) {
      const { paper } = assembleExam(questions, format, seededRandom(seed), met);
      const expected = [0, 2, 28, 29].map((place) => inArea[place]?.id);
      expect(fromArea1(paper.questionIds).toSorted()).toEqual(expected);
    }
  });

  it('takes one of the latest only when the area has no other', () => {
    // An exam of 20 from the 30 questions, which the learner has all met: ten of the latest 20 have to come.
    const large: ExamFormat = {
      ...format,
      questions: 20,
      questionsPerTestArea: { 'area-1': 20 },
    };
    const met = new Map(inArea.map(({ id }, index) => [id, start + index * minute]));
    const { paper } = assembleExam(inArea, large, seededRandom(1), met);
    const oldest = inArea.slice(0, 20).map(({ id }) => id);
    expect([...paper.questionIds].toSorted()).toEqual(oldest);
  });

  it('takes the later of two times that the learner met a question', () => {
    const event = { questionId: 'q', correct: true, sessionId: 's', answeredAt: start };
    expect(lastMet([event], [{ questionId: 'q', at: start - hour }]).get('q')).toBe(start);
    expect(lastMet([event], [{ questionId: 'q', at: start + hour }]).get('q')).toBe(start + hour);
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
