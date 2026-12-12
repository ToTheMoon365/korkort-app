// The questions that the learner saved, per package (SWR-APP-006): the
// learner saves a question to practise it again later (SWR-APP-007).
import type { Database } from './database.ts';

/** Whether the learner has saved the question. */
export function isSaved(db: Database, packageId: string, questionId: string): boolean {
  const rows = db.getAllSync<{ saved: number }>(
    'SELECT 1 AS saved FROM saved_questions WHERE package = ? AND question_id = ?',
    [packageId, questionId],
  );
  return rows.length > 0;
}

/**
 * Saves the question, or takes it off the saved list when it is on it, with
 * one action (SWR-APP-006). Returns whether the question is saved afterwards.
 *
 * @param now The time of the action, in milliseconds since 1970.
 */
export function toggleSaved(
  db: Database,
  packageId: string,
  questionId: string,
  now: number,
): boolean {
  if (isSaved(db, packageId, questionId)) {
    db.runSync('DELETE FROM saved_questions WHERE package = ? AND question_id = ?', [
      packageId,
      questionId,
    ]);
    return false;
  }
  db.runSync('INSERT INTO saved_questions (package, question_id, saved_at) VALUES (?, ?, ?)', [
    packageId,
    questionId,
    now,
  ]);
  return true;
}

/** The IDs of the package's saved questions, in the order in which they were saved. */
export function savedQuestionIds(db: Database, packageId: string): string[] {
  const rows = db.getAllSync<{ question_id: string }>(
    'SELECT question_id FROM saved_questions WHERE package = ? ORDER BY saved_at, question_id',
    [packageId],
  );
  return rows.map((row) => row.question_id);
}
