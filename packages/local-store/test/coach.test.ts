// The coach's history on the device (SWR-APP-233).
import { describe, expect, it } from 'vitest';

import { coachExchanges, migrate, saveCoachExchange } from '../src/index.ts';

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
