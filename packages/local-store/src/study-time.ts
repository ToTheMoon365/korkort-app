import type { StudyActivity } from '@teoriproffs/core';

import type { Database } from './database.ts';

/**
 * A span of study time that the app keeps as it ends (SWR-APP-173), on the
 * day on which it counted. The app splits a span at midnight, so that each
 * part counts on its own day.
 */
export interface NewStudyTime {
  package: string;
  /**
   * The ID of the activity: the session ID of a practice, the ID of an exam
   * simulation or of a check, or an ID that the app makes when it shows a
   * lesson, a road sign practice, the review of an exam or a traffic
   * situation. The spans of one activity add up.
   */
  activityId: string;
  activity: StudyActivity;
  /** The day on the device, such as 2027-03-31. */
  day: string;
  /** When the span started, in milliseconds since 1970-01-01 UTC. */
  from: number;
  /** When the span ended. */
  to: number;
  /** The questions that the learner has answered in the activity so far, for a practice or an exam. */
  questions?: number;
}

/** The study time of one activity on one day. */
export interface StudyTime {
  day: string;
  activity: StudyActivity;
  minutes: number;
}

/** One activity, with its study time on all days, for the minutes of the plan's steps (SWR-APP-188). */
export interface StudiedActivity {
  activityId: string;
  activity: StudyActivity;
  /** The day on which it started. */
  day: string;
  minutes: number;
  questions: number;
}

const minuteMs = 60_000;

/** Adds a span of study time to its activity on its day (SWR-APP-173, SWR-APP-197). */
export function addStudyTime(db: Database, time: NewStudyTime): void {
  const ms = Math.round(time.to - time.from);
  if (!(ms > 0)) return;
  db.runSync(
    `INSERT INTO study_time (package, activity_id, day, activity, started_at, ms, questions)
     VALUES (?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT (package, activity_id, day) DO UPDATE SET
       ms = ms + excluded.ms,
       started_at = MIN(started_at, excluded.started_at),
       questions = MAX(questions, excluded.questions)`,
    [
      time.package,
      time.activityId,
      time.day,
      time.activity,
      Math.round(time.from),
      ms,
      Math.max(0, Math.round(time.questions ?? 0)),
    ],
  );
}

/**
 * The study time of each activity kind on each day from `from` to `to`, both
 * included, oldest first, for the core to sum by part (SWR-APP-197).
 */
export function studyTimeByDay(
  db: Database,
  packageId: string,
  from: string,
  to: string,
): StudyTime[] {
  return db
    .getAllSync<{ day: string; activity: StudyActivity; ms: number }>(
      `SELECT day, activity, SUM(ms) AS ms FROM study_time
       WHERE package = ? AND day >= ? AND day <= ?
       GROUP BY day, activity ORDER BY day, activity`,
      [packageId, from, to],
    )
    .map((row) => ({ day: row.day, activity: row.activity, minutes: row.ms / minuteMs }));
}

/** The minutes of study on each day on which the learner studied, for the pause (SWR-APP-193). */
export function studyMinutesByDay(db: Database, packageId: string): Map<string, number> {
  const rows = db.getAllSync<{ day: string; ms: number }>(
    'SELECT day, SUM(ms) AS ms FROM study_time WHERE package = ? GROUP BY day ORDER BY day',
    [packageId],
  );
  return new Map(rows.map((row) => [row.day, row.ms / minuteMs]));
}

/**
 * The activities that started on `from` or later, each with its study time
 * on all days, oldest first, for the minutes of the plan's steps
 * (SWR-APP-188).
 */
export function studiedActivities(
  db: Database,
  packageId: string,
  from: string,
): StudiedActivity[] {
  return db
    .getAllSync<{
      activity_id: string;
      activity: StudyActivity;
      day: string;
      ms: number;
      questions: number;
    }>(
      `SELECT activity_id, MIN(activity) AS activity, MIN(day) AS day, SUM(ms) AS ms,
         MAX(questions) AS questions
       FROM study_time WHERE package = ?
       GROUP BY activity_id HAVING MIN(day) >= ?
       ORDER BY MIN(started_at)`,
      [packageId, from],
    )
    .map((row) => ({
      activityId: row.activity_id,
      activity: row.activity,
      day: row.day,
      minutes: row.ms / minuteMs,
      questions: row.questions,
    }));
}
