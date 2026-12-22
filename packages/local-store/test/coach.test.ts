// The coach's history on the device (SWR-APP-233).
import { describe, expect, it } from 'vitest';

import { coachConversations, coachExchanges, migrate, saveCoachExchange } from '../src/index.ts';

import { memoryDatabase } from './sqlite.ts';

function newStore() {
  const db = memoryDatabase();
  migrate(db);
  return db;
}

const morning = Date.UTC(2026, 11, 22, 9);

describe('the coach history', () => {
  it("keeps each answered question of a practice question, oldest first, with the answer's sources", () => {
    const db = newStore();
    saveCoachExchange(db, 'test', 'test-q-2-01', {
      question: 'Och sedan?',
      answer: 'Sedan gäller högerregeln.',
      sources: ['trf-3-18'],
      preview: false,
      askedAt: morning + 60_000,
    });
    saveCoachExchange(db, 'test', 'test-q-2-01', {
      question: 'Varför?',
      answer: 'Jag är inte igång än.',
      sources: [],
      preview: true,
      askedAt: morning,
    });
    saveCoachExchange(db, 'test', 'test-q-2-02', {
      question: 'En annan fråga?',
      answer: 'Ett annat svar.',
      sources: [],
      preview: false,
      askedAt: morning,
    });

    expect(coachExchanges(db, 'test', 'test-q-2-01')).toEqual([
      {
        question: 'Varför?',
        answer: 'Jag är inte igång än.',
        sources: [],
        preview: true,
        askedAt: morning,
      },
      {
        question: 'Och sedan?',
        answer: 'Sedan gäller högerregeln.',
        sources: ['trf-3-18'],
        preview: false,
        askedAt: morning + 60_000,
      },
    ]);
    expect(coachExchanges(db, 'other', 'test-q-2-01')).toEqual([]);
  });
});

describe('the coach conversations', () => {
  it('groups the exchanges of a package by practice question, the latest conversation first (SWR-APP-235)', () => {
    const db = newStore();
    const exchange = (question: string, askedAt: number) => ({
      question,
      answer: `Svar på ${question}`,
      sources: [],
      preview: false,
      askedAt,
    });
    saveCoachExchange(db, 'test', 'test-q-1-01', exchange('Först?', morning));
    saveCoachExchange(db, 'test', 'test-q-2-01', exchange('Sedan?', morning + 60_000));
    saveCoachExchange(db, 'test', 'test-q-1-01', exchange('Sist?', morning + 120_000));
    saveCoachExchange(db, 'other', 'test-q-3-01', exchange('Annat paket?', morning));
    expect(
      coachConversations(db, 'test').map(({ questionId, exchanges }) => ({
        questionId,
        questions: exchanges.map((one) => one.question),
      })),
    ).toEqual([
      { questionId: 'test-q-1-01', questions: ['Först?', 'Sist?'] },
      { questionId: 'test-q-2-01', questions: ['Sedan?'] },
    ]);
    expect(coachConversations(db, 'none')).toEqual([]);
  });
});
