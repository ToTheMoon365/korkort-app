import { describe, expect, it } from 'vitest';

import {
  inMixedOrder,
  nextAdaptiveQuestion,
  optionsInTurn,
  seededRandom,
  type AnswerEvent,
  type ExamQuestion,
} from '../src/index.ts';

const areas = ['area-1', 'area-2', 'area-3', 'area-4', 'area-5'];

/** A bank whose rules have `perRule` questions each, as a real bank has several about the same rule. */
function bank(inArea: (area: number) => number, perRule: number): ExamQuestion[] {
  return areas.flatMap((testArea, area) =>
    Array.from({ length: inArea(area) }, (_, index) => ({
      id: `${testArea}-q${String(index)}`,
      testArea,
      knowledgePoint: `${testArea}-rule${String(Math.floor(index / perRule))}`,
    })),
  );
}

/** The questions of `count` answers in one practice session, a third of them wrong. */
function practised(
  questions: readonly ExamQuestion[],
  count: number,
  seed: number,
  weights?: Record<string, number>,
): ExamQuestion[] {
  const random = seededRandom(seed);
  const byId = new Map(questions.map((question) => [question.id, question]));
  const events: AnswerEvent[] = [];
  return Array.from({ length: count }, (_, index) => {
    const now = Date.UTC(2027, 0, 4, 17) + index * 20_000;
    const id = nextAdaptiveQuestion(
      { scope: questions, events, sessionId: 's', now, ...(weights !== undefined && { weights }) },
      random,
    );
    const question = byId.get(id ?? '');
    if (question === undefined) throw new Error('The session offered no question.');
    events.push({
      questionId: question.id,
      correct: random() < 0.67,
      sessionId: 's',
      answeredAt: now,
    });
    return question;
  });
}

/** How many of the questions are in each test area, in the order of the areas. */
const inAreas = (questions: readonly ExamQuestion[]) =>
  areas.map((area) => questions.filter(({ testArea }) => testArea === area).length);

/** The places where a question is about the same rule as one of the 10 before it. */
const sameRule = (questions: readonly ExamQuestion[]) =>
  questions.flatMap(({ knowledgePoint }, place) =>
    questions
      .slice(Math.max(0, place - 10), place)
      .some((before) => before.knowledgePoint === knowledgePoint)
      ? [place]
      : [],
  );

/** The places where a question is of the same test area as the one before it. */
const sameArea = (questions: readonly ExamQuestion[]) =>
  questions.flatMap(({ testArea }, place) =>
    questions[place - 1]?.testArea === testArea ? [place] : [],
  );

describe('TC-APP-246 the mix of questions (SWR-APP-296)', () => {
  it('keeps 10 questions between two about the same rule, and never has two of a test area in a row', () => {
    const questions = bank(() => 40, 5);
    for (const seed of [1, 2, 3, 4, 5]) {
      const shown = practised(questions, 100, seed);
      expect(sameRule(shown)).toEqual([]);
      expect(sameArea(shown)).toEqual([]);
    }
  });

  it('spreads the test areas after their shares of the exam, whatever share of the bank they have', () => {
    // The first area has 200 questions, and the others 40 each.
    const questions = bank((area) => (area === 0 ? 200 : 40), 5);
    const alike = practised(questions, 100, 6);
    for (const count of inAreas(alike)) {
      expect(count).toBeGreaterThanOrEqual(17);
      expect(count).toBeLessThanOrEqual(23);
    }
    const shares = { 'area-1': 20, 'area-2': 20, 'area-3': 10, 'area-4': 10, 'area-5': 10 };
    const weighted = inAreas(practised(questions, 140, 7, shares));
    expect(weighted.map((count) => Math.round(count / 10))).toEqual([4, 4, 2, 2, 2]);
  });

  it('lets a mistake wait while its rule or its test area has just come up', () => {
    // Two questions about each rule, and the learner missed the first of them all yesterday.
    const questions = bank(() => 40, 2);
    const [missed] = questions;
    if (missed === undefined) throw new Error('The bank is empty.');
    const now = Date.UTC(2027, 0, 4, 17);
    const nextAfter = (before: readonly (string | undefined)[], seed: number) =>
      nextAdaptiveQuestion(
        {
          scope: questions,
          events: [
            {
              questionId: missed.id,
              correct: false,
              sessionId: 'yesterday',
              answeredAt: now - 1e8,
            },
            ...before.map((id, index) => ({
              questionId: id ?? '',
              correct: true,
              sessionId: 's',
              answeredAt: now - (before.length - index) * 20_000,
            })),
          ],
          sessionId: 's',
          now,
        },
        seededRandom(seed),
      );
    for (const seed of [1, 2, 3, 4, 5]) {
      // After two new ones from other test areas the mistake comes.
      expect(nextAfter(['area-2-q0', 'area-3-q0'], seed)).toBe(missed.id);
      // The question just before was from its test area.
      expect(nextAfter(['area-2-q0', 'area-1-q8'], seed)).not.toBe(missed.id);
      // The question before that was about its rule.
      expect(nextAfter(['area-1-q1', 'area-3-q0'], seed)).not.toBe(missed.id);
    }
  });

  it('gives way when no other question is left', () => {
    // Only one rule in one area: the same rule comes again, but not the same question.
    const one = bank((area) => (area === 0 ? 30 : 0), 30);
    const shown = practised(one, 25, 8);
    expect(new Set(shown.slice(0, 20).map(({ id }) => id)).size).toBe(20);
  });

  it('orders all the questions of an exam, each once, with the areas spread and the rules apart', () => {
    const questions = bank(() => 14, 2);
    for (const seed of [1, 2, 3]) {
      const order = inMixedOrder(questions, seededRandom(seed));
      expect(order).toHaveLength(70);
      expect(new Set(order)).toEqual(new Set(questions));
      expect(sameArea(order)).toEqual([]);
      // Each fifth of the exam has every test area.
      for (let part = 0; part < 5; part += 1) {
        expect(Math.min(...inAreas(order.slice(part * 14, (part + 1) * 14)))).toBeGreaterThan(0);
      }
    }
    expect(inMixedOrder(questions, seededRandom(1))).not.toEqual(
      inMixedOrder(questions, seededRandom(2)),
    );
  });

  it('begins with another rule and another test area than the questions just before', () => {
    const questions = bank(() => 4, 2);
    const [just] = questions;
    if (just === undefined) throw new Error('The bank is empty.');
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const [first] = inMixedOrder(questions, seededRandom(seed), [just]);
      expect(first?.testArea).not.toBe(just.testArea);
    }
  });
});

describe('TC-APP-248 the order of the answer options (SWR-APP-298)', () => {
  const options = (count: number) =>
    Array.from({ length: count }, (_, index) => ({
      id: `o${String(index)}`,
      correct: index === 0,
    }));
  const placeOf = (question: string, count: number, turn: number) =>
    optionsInTurn(question, options(count), turn).findIndex((option) => option.correct);

  it('has all the options, and moves the right one each time that the question comes up', () => {
    for (const count of [2, 3, 4, 5]) {
      for (let question = 0; question < 50; question += 1) {
        const id = `q${String(question)}`;
        for (let turn = 0; turn < 6; turn += 1) {
          const shown = optionsInTurn(id, options(count), turn);
          expect(shown.map((option) => option.id).toSorted()).toEqual(
            options(count).map((option) => option.id),
          );
          expect(placeOf(id, count, turn + 1)).not.toBe(placeOf(id, count, turn));
        }
      }
    }
  });

  it('keeps the order within a turn, so that it holds when the answer shows and in the review', () => {
    expect(optionsInTurn('q1', options(4), 2)).toEqual(optionsInTurn('q1', options(4), 2));
  });

  it('has the right option as often at each place', () => {
    const places = [0, 0, 0, 0];
    for (let question = 0; question < 1000; question += 1) {
      const place = placeOf(`se-b-q-${String(question)}`, 4, 0);
      places[place] = (places[place] ?? 0) + 1;
    }
    for (const count of places) expect(Math.abs(count - 250)).toBeLessThan(50);
  });

  it('orders the wrong options anew too', () => {
    const wrongOf = (turn: number) =>
      optionsInTurn('q1', options(5), turn)
        .filter((option) => !option.correct)
        .map((option) => option.id)
        .join(' ');
    expect(new Set([0, 1, 2, 3, 4, 5].map(wrongOf)).size).toBeGreaterThan(3);
  });

  it('leaves a question without options as it is', () => {
    expect(optionsInTurn('q1', [], 0)).toEqual([]);
  });
});
