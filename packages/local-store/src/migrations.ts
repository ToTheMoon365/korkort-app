import type { Database } from './database.ts';

/**
 * The schema of the store, one step per version. SQLite's `user_version`
 * records how many steps a device has run, and each step runs once, in a
 * transaction. A released step never changes: a change to the schema is a
 * new step at the end.
 */
export const steps: readonly string[] = [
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
  // 2: the exam simulations, with the answers of the exam in progress (WP-008).
  // A partial index allows one exam in progress on the device. The answers of
  // an exam become answer events when it is submitted, with the exam's ID as
  // their session, so the index on the session finds them.
  `
  CREATE TABLE exams (
    id TEXT NOT NULL PRIMARY KEY,
    package TEXT NOT NULL,
    release INTEGER NOT NULL,
    questions TEXT NOT NULL,
    scored TEXT NOT NULL,
    pass_mark INTEGER NOT NULL,
    time_limit_minutes INTEGER NOT NULL,
    started_at INTEGER NOT NULL,
    submitted_at INTEGER
  ) STRICT;

  CREATE UNIQUE INDEX exams_one_in_progress ON exams ((submitted_at IS NULL))
    WHERE submitted_at IS NULL;

  CREATE TABLE exam_answers (
    exam_id TEXT NOT NULL REFERENCES exams (id) ON DELETE CASCADE,
    question_id TEXT NOT NULL,
    answer TEXT NOT NULL,
    answered_at INTEGER NOT NULL,
    PRIMARY KEY (exam_id, question_id)
  ) STRICT;

  CREATE INDEX answer_events_by_session ON answer_events (session_id);
  `,
  // 3: the questions that the learner saved, per package (WP-037).
  `
  CREATE TABLE saved_questions (
    package TEXT NOT NULL,
    question_id TEXT NOT NULL,
    saved_at INTEGER NOT NULL,
    PRIMARY KEY (package, question_id)
  ) STRICT;
  `,
  // 4: the reports that wait on the device until the API has them: error
  // reports and official results (WP-024).
  `
  CREATE TABLE outbox (
    id TEXT NOT NULL PRIMARY KEY,
    kind TEXT NOT NULL,
    report TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    state TEXT NOT NULL DEFAULT 'waiting',
    settled_at INTEGER
  ) STRICT;

  CREATE INDEX outbox_waiting ON outbox (created_at) WHERE state = 'waiting';
  `,
  // 5: the sync with the API (WP-026). The answer events that the API has,
  // with whether they came from this device or another one, the last
  // change that the device has from the API, and the entitlements of the
  // last sync. The answer events themselves never change.
  `
  CREATE TABLE synced_events (
    id TEXT NOT NULL PRIMARY KEY,
    origin TEXT NOT NULL CHECK (origin IN ('this device', 'other device'))
  ) STRICT;

  CREATE TABLE sync_state (
    id INTEGER NOT NULL PRIMARY KEY CHECK (id = 1),
    cursor INTEGER NOT NULL
  ) STRICT;

  CREATE TABLE entitlements (
    package TEXT NOT NULL PRIMARY KEY,
    ends_on TEXT NOT NULL
  ) STRICT;
  `,
  // 6: the surveys that the syncs gave and what became of each, and when the
  // app was last in use, for the question after a break (WP-035). A report
  // leaves the outbox once the API took or refused it, so the reports that
  // earlier versions kept after sending them go.
  `
  DELETE FROM outbox WHERE state <> 'waiting';

  CREATE TABLE surveys (
    id TEXT NOT NULL PRIMARY KEY,
    ends_on TEXT NOT NULL,
    questions TEXT NOT NULL,
    state TEXT NOT NULL DEFAULT 'waiting'
      CHECK (state IN ('waiting', 'shown', 'answered', 'dismissed')),
    received_at INTEGER NOT NULL
  ) STRICT;

  CREATE TABLE app_use (
    id INTEGER NOT NULL PRIMARY KEY CHECK (id = 1),
    last_used_at INTEGER NOT NULL
  ) STRICT;
  `,
  // 7: what a learner does without an account (WP-087). An answer given
  // before the sign-in is marked, so that the API adds it to the account only
  // when its question is in the free tier (SWR-APP-097, SWR-API-105). An exam
  // keeps the mark from its start for the answers that its submission
  // stores, and whether it is the free exam of the package's free tier
  // (SWR-APP-096). The answer events that the API refused stay on the device
  // and are never sent again.
  `
  ALTER TABLE answer_events ADD COLUMN without_account INTEGER NOT NULL DEFAULT 0
    CHECK (without_account IN (0, 1));

  ALTER TABLE exams ADD COLUMN without_account INTEGER NOT NULL DEFAULT 0
    CHECK (without_account IN (0, 1));

  ALTER TABLE exams ADD COLUMN free INTEGER NOT NULL DEFAULT 0 CHECK (free IN (0, 1));

  CREATE TABLE refused_events (
    id TEXT NOT NULL PRIMARY KEY
  ) STRICT;
  `,
  // 8: the moments and lessons of the release, and the answers of the
  // checks (WP-132). Each answer of a check is an event that never changes,
  // marked as a check answer by its own table, so that the estimates and the
  // answer events of the questions never hold it (SWR-APP-178, SWR-APP-179).
  // It records the size of its check, so that only a whole check sets the
  // moment's state (SWR-APP-163). The release on the device is marked as
  // stored in no format, so that the next start installs it again with its
  // moments and lessons.
  `
  CREATE TABLE moments (
    package TEXT NOT NULL REFERENCES releases (package) ON DELETE CASCADE,
    id TEXT NOT NULL,
    version INTEGER NOT NULL,
    test_area TEXT NOT NULL,
    content TEXT NOT NULL,
    PRIMARY KEY (package, id)
  ) STRICT;

  CREATE TABLE lessons (
    package TEXT NOT NULL REFERENCES releases (package) ON DELETE CASCADE,
    id TEXT NOT NULL,
    version INTEGER NOT NULL,
    moment TEXT NOT NULL,
    content TEXT NOT NULL,
    PRIMARY KEY (package, id)
  ) STRICT;

  CREATE TABLE check_answers (
    id TEXT NOT NULL PRIMARY KEY,
    package TEXT NOT NULL,
    moment TEXT NOT NULL,
    lesson TEXT NOT NULL,
    lesson_version INTEGER NOT NULL,
    release INTEGER NOT NULL,
    question TEXT NOT NULL,
    answer TEXT NOT NULL,
    correct INTEGER NOT NULL CHECK (correct IN (0, 1)),
    check_id TEXT NOT NULL,
    check_size INTEGER NOT NULL CHECK (check_size > 0),
    answered_at INTEGER NOT NULL,
    without_account INTEGER NOT NULL DEFAULT 0 CHECK (without_account IN (0, 1))
  ) STRICT;

  CREATE INDEX check_answers_by_moment ON check_answers (package, moment, answered_at);

  CREATE TRIGGER check_answers_cannot_change BEFORE UPDATE ON check_answers
  BEGIN
    SELECT RAISE(ABORT, 'A check answer cannot change.');
  END;

  CREATE TRIGGER check_answers_cannot_be_deleted BEFORE DELETE ON check_answers
  BEGIN
    SELECT RAISE(ABORT, 'A check answer cannot be deleted.');
  END;

  UPDATE releases SET format = 0;
  `,
  // 9: the study time of each activity on each day (WP-140), for the plan
  // and Din vecka (SWR-APP-173, SWR-APP-197). It stays on the device in the
  // pilot. An activity is one practice session, exam, check, lesson, road
  // sign practice, review or traffic situation, and its time on a day is one
  // row, so that an activity over midnight counts on both days.
  `
  CREATE TABLE study_time (
    package TEXT NOT NULL,
    activity_id TEXT NOT NULL,
    day TEXT NOT NULL,
    activity TEXT NOT NULL,
    started_at INTEGER NOT NULL,
    ms INTEGER NOT NULL CHECK (ms >= 0),
    questions INTEGER NOT NULL DEFAULT 0 CHECK (questions >= 0),
    PRIMARY KEY (package, activity_id, day)
  ) STRICT;

  CREATE INDEX study_time_by_day ON study_time (package, day);
  `,
  // 10: the coach's history on the device (WP-149, D-179): each answered
  // coach question with the coach's answer and the provisions that it cites,
  // so that the coach shows them when it opens for the practice question
  // again (SWR-APP-233). It stays on the device in the pilot.
  `
  CREATE TABLE coach_exchanges (
    id INTEGER PRIMARY KEY,
    package TEXT NOT NULL,
    question_id TEXT NOT NULL,
    asked_at INTEGER NOT NULL,
    question TEXT NOT NULL,
    answer TEXT NOT NULL,
    sources TEXT NOT NULL,
    preview INTEGER NOT NULL
  ) STRICT;

  CREATE INDEX coach_exchanges_by_question ON coach_exchanges (package, question_id, asked_at);
  `,
  // 11: the questions that the learner marked in the exam in progress, to see
  // them again before the submission (WP-126, D-184, SWR-APP-247). The marks
  // go with the submission, as the answers in progress do.
  `
  CREATE TABLE exam_marks (
    exam_id TEXT NOT NULL REFERENCES exams (id) ON DELETE CASCADE,
    question_id TEXT NOT NULL,
    PRIMARY KEY (exam_id, question_id)
  ) STRICT;
  `,
  // 12: the answers about road signs (WP-075, D-189, SWR-APP-276): events that
  // never change, apart from the answer events of the questions. What the
  // learner knows of each sign follows from them (SWR-APP-270). They stay on
  // the device in the pilot.
  `
  CREATE TABLE sign_answers (
    id TEXT NOT NULL PRIMARY KEY,
    package TEXT NOT NULL,
    sign TEXT NOT NULL,
    sign_version INTEGER NOT NULL,
    release INTEGER NOT NULL,
    direction TEXT NOT NULL CHECK (direction IN ('sign-to-name', 'name-to-sign')),
    chosen TEXT NOT NULL,
    round_id TEXT NOT NULL,
    answered_at INTEGER NOT NULL,
    without_account INTEGER NOT NULL DEFAULT 0 CHECK (without_account IN (0, 1))
  ) STRICT;

  CREATE INDEX sign_answers_by_time ON sign_answers (package, answered_at);

  CREATE TRIGGER sign_answers_cannot_change BEFORE UPDATE ON sign_answers
  BEGIN
    SELECT RAISE(ABORT, 'An answer about a road sign cannot change.');
  END;

  CREATE TRIGGER sign_answers_cannot_be_deleted BEFORE DELETE ON sign_answers
  BEGIN
    SELECT RAISE(ABORT, 'An answer about a road sign cannot be deleted.');
  END;
  `,
  // 13: the purchases of the account, for their receipts without a connection
  // (WP-167, D-207, SWR-APP-332), which every sync replaces; and the access
  // that has gone since the device had it, so that the settings can say when
  // it ended (SWR-APP-348).
  `
  CREATE TABLE purchases (
    id TEXT NOT NULL PRIMARY KEY,
    number TEXT NOT NULL,
    sold_by TEXT NOT NULL,
    packages TEXT NOT NULL,
    months INTEGER NOT NULL,
    ends_on TEXT,
    amount INTEGER NOT NULL,
    vat INTEGER NOT NULL,
    currency TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('paid', 'waiting')),
    ordered_at INTEGER NOT NULL,
    paid_at INTEGER,
    refunded_at INTEGER,
    test INTEGER NOT NULL CHECK (test IN (0, 1))
  ) STRICT;

  CREATE TABLE ended_access (
    package TEXT NOT NULL PRIMARY KEY,
    ends_on TEXT NOT NULL,
    gone_at INTEGER NOT NULL
  ) STRICT;
  `,
  // 14: the traffic situations of a release (WP-102, SWR-CMS-073).
  `
  CREATE TABLE situations (
    package TEXT NOT NULL REFERENCES releases (package) ON DELETE CASCADE,
    id TEXT NOT NULL,
    version INTEGER NOT NULL,
    content TEXT NOT NULL,
    PRIMARY KEY (package, id)
  ) STRICT;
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
