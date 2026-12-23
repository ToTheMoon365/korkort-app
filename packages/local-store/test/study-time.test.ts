import { minutesByPart, type StudyActivity } from '@teoriproffs/core';
import { afterEach, describe, expect, it } from 'vitest';

import {
  addStudyTime,
  migrate,
  studiedActivities,
  studyMinutesByDay,
  studyTimeByDay,
  type Database,
} from '../src/index.ts';

import { memoryDatabase } from './sqlite.ts';

const minute = 60_000;
/** 9:00 on 2027-03-10, in milliseconds. */
const nine = Date.UTC(2027, 2, 10, 9);

let db: (Database & { close(): void }) | undefined;

function newStore(): Database {
  db = memoryDatabase();
  migrate(db);
  return db;
}

afterEach(() => {
  db?.close();
  db = undefined;
});

/** Keeps a span of the minutes given, from the minute given after nine. */
function study(
  store: Database,
  activityId: string,
  activity: StudyActivity,
  fromMinute: number,
  minutes: number,
  extra: { day?: string; package?: string; questions?: number } = {},
): void {
  addStudyTime(store, {
    package: extra.package ?? 'test',
    activityId,
    activity,
    day: extra.day ?? '2027-03-10',
    from: nine + fromMinute * minute,
    to: nine + (fromMinute + minutes) * minute,
    ...(extra.questions === undefined ? {} : { questions: extra.questions }),
  });
}

describe('the study time on the device', () => {
  it('TC-APP-156 keeps the study time of a day by activity, so that the core sums it by part', () => {
    const store = newStore();
    const day: [string, StudyActivity, number][] = [
      ['lesson-1', 'lesson', 6],
      ['check-1', 'check', 2],
      ['practice-1', 'practice', 5],
      ['warm-up-1', 'warm-up', 4],
      ['mistakes-1', 'mistakes', 3],
      ['signs-1', 'signs', 4],
      ['exam-1', 'exam', 41],
      ['review-1', 'review', 5],
      ['situation-1', 'situation', 1],
    ];
    let at = 0;
    for (const [id, activity, minutes] of day) {
      study(store, id, activity, at, minutes);
      at += minutes;
    }
    // Neither another day nor another package counts.
    study(store, 'lesson-2', 'lesson', 0, 20, { day: '2027-03-08' });
    study(store, 'practice-2', 'practice', 0, 7, { package: 'other' });

    const times = studyTimeByDay(store, 'test', '2027-03-10', '2027-03-10');

    expect(times.every((time) => time.day === '2027-03-10')).toBe(true);
    expect(minutesByPart(times)).toEqual({
      parts: { theory: 8, practice: 12, signs: 4, exam: 46, simulator: 1 },
      total: 71,
    });
    expect(studyTimeByDay(store, 'test', '2027-03-04', '2027-03-10')[0]).toEqual({
      day: '2027-03-08',
      activity: 'lesson',
      minutes: 20,
    });
  });

  it('adds the spans of one activity, and counts an activity over midnight on both days', () => {
    const store = newStore();
    study(store, 'practice-1', 'practice', 0, 3, { questions: 4 });
    study(store, 'practice-1', 'practice', 10, 2, { questions: 7 });
    study(store, 'practice-1', 'practice', 13, 0.5, { questions: 5 });
    study(store, 'practice-1', 'practice', 60, 4, { day: '2027-03-11', questions: 12 });
    // A span without time is not kept.
    study(store, 'lesson-1', 'lesson', 20, 0);

    expect(studyTimeByDay(store, 'test', '2027-03-10', '2027-03-11')).toEqual([
      { day: '2027-03-10', activity: 'practice', minutes: 5.5 },
      { day: '2027-03-11', activity: 'practice', minutes: 4 },
    ]);
    expect(studyMinutesByDay(store, 'test')).toEqual(
      new Map([
        ['2027-03-10', 5.5],
        ['2027-03-11', 4],
      ]),
    );
    expect(studiedActivities(store, 'test', '2027-03-01')).toEqual([
      {
        activityId: 'practice-1',
        activity: 'practice',
        day: '2027-03-10',
        minutes: 9.5,
        questions: 12,
      },
    ]);
  });

  it('gives the activities that started on the first day asked or later, oldest first', () => {
    const store = newStore();
    study(store, 'lesson-old', 'lesson', 0, 6, { day: '2027-02-20' });
    study(store, 'exam-1', 'exam', 30, 40, { day: '2027-03-09', questions: 70 });
    study(store, 'check-1', 'check', 0, 2, { day: '2027-03-09' });

    expect(
      studiedActivities(store, 'test', '2027-02-25').map(({ activityId }) => activityId),
    ).toEqual(['check-1', 'exam-1']);
    expect(studiedActivities(store, 'other', '2027-02-01')).toEqual([]);
  });
});
