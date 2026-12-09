import type { Database } from './database.ts';

/**
 * The schema of the store, one step per version. SQLite's `user_version`
 * records how many steps a device has run, and each step runs once, in a
 * transaction. A released step never changes: a change to the schema is a
 * new step at the end.
 */
const steps: readonly string[] = [
  // 1: the installed content release of each package with its items, and the answer events (WP-006).
  `
  CREATE TABLE releases (
    package TEXT NOT NULL PRIMARY KEY,
    format INTEGER NOT NULL,
    number INTEGER NOT NULL,
    built_at TEXT NOT NULL,
    installed_at TEXT NOT NULL,
    definition TEXT NOT NULL,
    provisions TEXT NOT NULL
  ) STRICT;

  CREATE TABLE questions (
    package TEXT NOT NULL REFERENCES releases (package) ON DELETE CASCADE,
    id TEXT NOT NULL,
    version INTEGER NOT NULL,
    test_area TEXT NOT NULL,
    content TEXT NOT NULL,
    PRIMARY KEY (package, id)
  ) STRICT;

  CREATE TABLE road_signs (
    package TEXT NOT NULL REFERENCES releases (package) ON DELETE CASCADE,
    id TEXT NOT NULL,
    version INTEGER NOT NULL,
    content TEXT NOT NULL,
    PRIMARY KEY (package, id)
  ) STRICT;

  CREATE TABLE theory_sections (
    package TEXT NOT NULL REFERENCES releases (package) ON DELETE CASCADE,
    id TEXT NOT NULL,
    version INTEGER NOT NULL,
    test_area TEXT NOT NULL,
    content TEXT NOT NULL,
    PRIMARY KEY (package, id)
  ) STRICT;

  CREATE TABLE answer_events (
    id TEXT NOT NULL PRIMARY KEY,
    package TEXT NOT NULL,
    question_id TEXT NOT NULL,
    question_version INTEGER NOT NULL,
    release INTEGER NOT NULL,
    answer TEXT NOT NULL,
    correct INTEGER NOT NULL CHECK (correct IN (0, 1)),
    session_id TEXT NOT NULL,
    answered_at INTEGER NOT NULL
  ) STRICT;

  CREATE INDEX answer_events_by_package ON answer_events (package, answered_at);

  CREATE TRIGGER answer_events_cannot_change BEFORE UPDATE ON answer_events
  BEGIN
    SELECT RAISE(ABORT, 'An answer event cannot change.');
  END;

  CREATE TRIGGER answer_events_cannot_be_deleted BEFORE DELETE ON answer_events
  BEGIN
    SELECT RAISE(ABORT, 'An answer event cannot be deleted.');
  END;
  `,
];

/** The schema version that this code expects. */
export const schemaVersion = steps.length;

/**
 * Brings the store up to the current schema version. Run it before any other
 * use of the store, each time the app opens the database.
 */
export function migrate(db: Database): void {
  db.execSync('PRAGMA foreign_keys = ON');
  const [row] = db.getAllSync<{ user_version: number }>('PRAGMA user_version', []);
  const current = row?.user_version ?? 0;
  if (current > steps.length) {
    throw new Error(
      `The store has schema version ${String(current)}, which is newer than this app's version ${String(steps.length)}.`,
    );
  }
  steps.slice(current).forEach((step, index) => {
    db.withTransactionSync(() => {
      db.execSync(step);
      db.execSync(`PRAGMA user_version = ${String(current + index + 1)}`);
    });
  });
}
