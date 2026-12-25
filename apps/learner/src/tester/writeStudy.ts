// Writes the study of a learner who is made up into a new store (S50,
// SWR-APP-339): in one transaction and one statement for each table, so that
// a jump takes a moment also with a thousand answers. The answers count as
// sent, since the test server keeps none. No release contains this file.
import type { Database } from '@teoriproffs/local-store';

import type { MadeUpStudy, StudyContent } from './madeUpStudy';

type Value = string | number;

/** Writes what the learner has done in the package of the content. */
export function writeStudy(
  db: Database,
  { package: packageId, release }: StudyContent,
  study: MadeUpStudy,
): void {
  /** Inserts the rows, whose values stand in the order of the columns. */
  function insert(table: string, columns: readonly string[], rows: readonly Value[][]) {
    const values = columns.map((_, index) => `value ->> ${String(index)}`).join(', ');
    db.runSync(`INSERT INTO ${table} (${columns.join(', ')}) SELECT ${values} FROM json_each(?)`, [
      JSON.stringify(rows),
    ]);
  }

  db.withTransactionSync(() => {
    insert(
      'answer_events',
      [
        'id',
        'package',
        'question_id',
        'question_version',
        'release',
        'answer',
        'correct',
        'session_id',
        'answered_at',
      ],
      study.answers.map((one) => [
        one.id,
        one.package,
        one.questionId,
        one.questionVersion,
        one.release,
        one.answer,
        Number(one.correct),
        one.sessionId,
        one.answeredAt,
      ]),
    );
    db.runSync(
      "INSERT INTO synced_events (id, origin) SELECT id, 'this device' FROM answer_events WHERE package = ?",
      [packageId],
    );
    insert(
      'check_answers',
      [
        'id',
        'package',
        'moment',
        'lesson',
        'lesson_version',
        'release',
        'question',
        'answer',
        'correct',
        'check_id',
        'check_size',
        'answered_at',
      ],
      study.checks.map((one) => [
        one.id,
        one.package,
        one.moment,
        one.lesson,
        one.lessonVersion,
        one.release,
        one.question,
        one.answer,
        Number(one.correct),
        one.checkId,
        one.checkSize,
        one.answeredAt,
      ]),
    );
    insert(
      'sign_answers',
      [
        'id',
        'package',
        'sign',
        'sign_version',
        'release',
        'direction',
        'chosen',
        'round_id',
        'answered_at',
      ],
      study.signs.map((one) => [
        one.id,
        one.package,
        one.signId,
        one.signVersion,
        one.release,
        one.direction,
        one.chosenId,
        one.roundId,
        one.answeredAt,
      ]),
    );
    insert(
      'exams',
      [
        'id',
        'package',
        'release',
        'questions',
        'scored',
        'pass_mark',
        'time_limit_minutes',
        'started_at',
        'submitted_at',
      ],
      study.exams.map((one) => [
        one.id,
        packageId,
        release,
        JSON.stringify(one.questions),
        JSON.stringify(one.scoredIds),
        one.passMark,
        one.timeLimitMinutes,
        one.startedAt,
        one.submittedAt,
      ]),
    );
    insert(
      'study_time',
      ['package', 'activity_id', 'day', 'activity', 'started_at', 'ms', 'questions'],
      study.time.map((one) => [
        packageId,
        one.activityId,
        one.day,
        one.activity,
        one.startedAt,
        one.ms,
        one.questions,
      ]),
    );
    insert(
      'saved_questions',
      ['package', 'question_id', 'saved_at'],
      study.saved.map((one) => [packageId, one.questionId, one.savedAt]),
    );
  });
}
