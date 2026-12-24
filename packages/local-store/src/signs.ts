import type { SignAnswer, SignDirection } from '@teoriproffs/core';

import { installedRelease } from './content.ts';
import type { Database } from './database.ts';
import { uuidV7 } from './ids.ts';

/**
 * An answer about a road sign, as the store keeps it: an event that never
 * changes, apart from the answer events of the questions, so that the
 * estimates never count it (SWR-APP-276).
 */
export interface StoredSignAnswer extends SignAnswer {
  /** A UUID version 7, made on the device. */
  id: string;
  package: string;
  /** The version of the sign that the learner answered. */
  signVersion: number;
  /** The number of the content release that held that version. */
  release: number;
}

/** What the app knows when the learner answers a question about a road sign. */
export interface NewSignAnswer {
  package: string;
  signId: string;
  direction: SignDirection;
  /** The sign that the learner chose. */
  chosenId: string;
  /** The round of practice, the same for each answer of one round. */
  roundId: string;
  /** Whether the learner answered without being signed in to an account. False when left out. */
  withoutAccount?: boolean;
}

interface SignAnswerRow {
  id: string;
  package: string;
  sign: string;
  sign_version: number;
  release: number;
  direction: SignDirection;
  chosen: string;
  round_id: string;
  answered_at: number;
}

/**
 * Stores the learner's answer about a road sign as an event and returns it
 * (SWR-APP-276). The app shows the feedback from the returned event, so the
 * event is stored before the feedback appears. The answer is right when the
 * chosen sign is the one asked about.
 */
export function recordSignAnswer(
  db: Database,
  answer: NewSignAnswer,
  at: { now: number; random: Uint8Array },
): StoredSignAnswer {
  const release = installedRelease(db, answer.package);
  const signVersion = versionOf(db, answer.package, answer.signId);
  if (release === undefined || signVersion === undefined) {
    throw new Error(
      `The package ${answer.package} on the device has no road sign ${answer.signId}.`,
    );
  }
  if (versionOf(db, answer.package, answer.chosenId) === undefined) {
    throw new Error(
      `The package ${answer.package} on the device has no road sign ${answer.chosenId} to choose.`,
    );
  }
  const answeredAt = Math.max(at.now, latestSignAnswerTime(db) + 1);
  const event: StoredSignAnswer = {
    id: uuidV7(answeredAt, at.random),
    package: answer.package,
    signId: answer.signId,
    signVersion,
    release: release.number,
    direction: answer.direction,
    chosenId: answer.chosenId,
    roundId: answer.roundId,
    answeredAt,
  };
  db.runSync(
    `INSERT INTO sign_answers
      (id, package, sign, sign_version, release, direction, chosen, round_id, answered_at,
       without_account)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      event.id,
      event.package,
      event.signId,
      event.signVersion,
      event.release,
      event.direction,
      event.chosenId,
      event.roundId,
      event.answeredAt,
      answer.withoutAccount === true ? 1 : 0,
    ],
  );
  return event;
}

/** The learner's answers about the road signs of the package, in the order they were given. */
export function signAnswers(db: Database, packageId: string): StoredSignAnswer[] {
  return db
    .getAllSync<SignAnswerRow>(
      'SELECT * FROM sign_answers WHERE package = ? ORDER BY answered_at',
      [packageId],
    )
    .map((row) => ({
      id: row.id,
      package: row.package,
      signId: row.sign,
      signVersion: row.sign_version,
      release: row.release,
      direction: row.direction,
      chosenId: row.chosen,
      roundId: row.round_id,
      answeredAt: row.answered_at,
    }));
}

/** The version of a road sign in the package's release on the device. */
function versionOf(db: Database, packageId: string, signId: string): number | undefined {
  return db.getAllSync<{ version: number }>(
    'SELECT version FROM road_signs WHERE package = ? AND id = ?',
    [packageId, signId],
  )[0]?.version;
}

/** The time of the latest answer about a road sign on the device, or -1 when there is none. */
function latestSignAnswerTime(db: Database): number {
  const [row] = db.getAllSync<{ latest: number | null }>(
    'SELECT MAX(answered_at) AS latest FROM sign_answers',
    [],
  );
  return row?.latest ?? -1;
}
