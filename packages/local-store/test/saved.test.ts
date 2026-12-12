// The learner's saved questions (SWR-APP-006, SWR-APP-007).
import { describe, expect, it } from 'vitest';

import { isSaved, migrate, savedQuestionIds, schemaVersion, toggleSaved } from '../src/index.ts';

import { memoryDatabase } from './sqlite.ts';

function newStore() {
  const db = memoryDatabase();
  migrate(db);
  return db;
}

const start = Date.UTC(2026, 11, 12, 9);

describe('saved questions', () => {
  it('saves a question with one action and removes it with the next', () => {
    const db = newStore();

    expect(isSaved(db, 'test', 'test-q-1-01')).toBe(false);
    expect(toggleSaved(db, 'test', 'test-q-1-01', start)).toBe(true);
    expect(isSaved(db, 'test', 'test-q-1-01')).toBe(true);
    expect(toggleSaved(db, 'test', 'test-q-1-01', start + 1000)).toBe(false);
    expect(isSaved(db, 'test', 'test-q-1-01')).toBe(false);
  });

  it('lists the saved questions of one package in the order in which they were saved', () => {
    const db = newStore();
    toggleSaved(db, 'test', 'test-q-2-05', start);
    toggleSaved(db, 'test', 'test-q-1-01', start + 1000);
    toggleSaved(db, 'other', 'other-q-1', start + 2000);
    toggleSaved(db, 'test', 'test-q-3-10', start + 3000);
    toggleSaved(db, 'test', 'test-q-1-01', start + 4000);

    expect(savedQuestionIds(db, 'test')).toEqual(['test-q-2-05', 'test-q-3-10']);
    expect(savedQuestionIds(db, 'other')).toEqual(['other-q-1']);
    expect(savedQuestionIds(db, 'none')).toEqual([]);
  });

  it('keeps the saved list when the store is opened again', () => {
    const db = newStore();
    toggleSaved(db, 'test', 'test-q-1-01', start);

    migrate(db);

    expect(db.getAllSync('PRAGMA user_version', [])).toEqual([{ user_version: schemaVersion }]);
    expect(savedQuestionIds(db, 'test')).toEqual(['test-q-1-01']);
  });
});
