import { describe, expect, it } from '@jest/globals';
import type { NewStudyTime } from '@teoriproffs/local-store';

import { createStudyClock, spansByDay, type ShownActivity } from './studyClock';

const minute = 60_000;
/** 9:00 on 10 March 2027 on the device. */
const nine = new Date(2027, 2, 10, 9).getTime();

/** A study clock whose time the test sets, in minutes after nine, and the spans that it keeps. */
function testClock() {
  let now = nine;
  const kept: NewStudyTime[] = [];
  const clock = createStudyClock(
    (time) => kept.push(time),
    () => now,
  );
  return {
    clock,
    kept,
    at: (minutes: number) => {
      now = nine + minutes * minute;
    },
    /** The minutes kept for the activity. */
    minutesOf: (id: string) =>
      kept
        .filter((time) => time.activityId === id)
        .reduce((sum, time) => sum + time.to - time.from, 0) / minute,
  };
}

function activity(id: string, kind: ShownActivity['activity'], questions?: number): ShownActivity {
  return {
    package: 'test',
    activity: kind,
    id,
    ...(questions === undefined ? {} : { questions }),
  };
}

describe('the study clock of the app (SWR-APP-173)', () => {
  it('TC-APP-218 keeps the time from now on in the study of the account that has signed in', () => {
    const { clock, at, kept, minutesOf } = testClock();
    clock.show(activity('lesson-1', 'lesson'));
    at(2);
    clock.hide('lesson-1');

    const others: NewStudyTime[] = [];
    clock.keepWith((time) => others.push(time));
    clock.show(activity('lesson-2', 'lesson'));
    at(3);
    clock.hide('lesson-2');

    expect(minutesOf('lesson-1')).toBe(2);
    expect(kept.map(({ activityId }) => activityId)).toEqual(['lesson-1']);
    expect(others.map(({ activityId }) => activityId)).toEqual(['lesson-2']);
  });

  it('TC-APP-136 counts a lesson, a practice left alone, the background and a check as the core does', () => {
    const { clock, at, minutesOf, kept } = testClock();
    clock.show(activity('lesson-1', 'lesson'));
    for (const minutes of [1, 2, 3, 4]) {
      at(minutes);
      clock.touch();
    }
    at(5);
    // The next screen can show before the one before it hides.
    clock.show(activity('practice-1', 'practice'));
    clock.hide('lesson-1');
    at(15);
    clock.setForeground(false);
    at(20);
    clock.setForeground(true);
    clock.show(activity('check-1', 'check'));
    clock.hide('practice-1');
    at(21);
    clock.touch();
    at(22);
    clock.hide('check-1');

    expect(minutesOf('lesson-1')).toBe(5);
    expect(minutesOf('practice-1')).toBe(3);
    expect(minutesOf('check-1')).toBe(2);
    expect(kept.every((time) => time.day === '2027-03-10' && time.package === 'test')).toBe(true);
    expect(new Set(kept.map((time) => time.activity))).toEqual(
      new Set(['lesson', 'practice', 'check']),
    );
  });

  it('counts nothing while the app is in the background, also for a screen that shows then', () => {
    const { clock, at, kept } = testClock();
    clock.setForeground(false);
    clock.show(activity('signs-1', 'signs'));
    at(2);
    clock.touch();
    expect(kept).toEqual([]);

    clock.setForeground(true);
    at(3);
    clock.hide('signs-1');
    expect(kept).toEqual([
      expect.objectContaining({
        activityId: 'signs-1',
        from: nine + 2 * minute,
        to: nine + 3 * minute,
      }),
    ]);
  });

  it('keeps the latest count of questions of the activity shown', () => {
    const { clock, at, kept } = testClock();
    clock.show(activity('practice-1', 'practice', 0));
    at(1);
    clock.update(activity('practice-1', 'practice', 3));
    // Another activity's count changes nothing.
    clock.update(activity('practice-2', 'practice', 9));
    clock.touch();

    expect(kept).toEqual([expect.objectContaining({ activityId: 'practice-1', questions: 3 })]);
  });
});

describe('a span over midnight', () => {
  it('counts on each day the part that fell on it', () => {
    const late = new Date(2027, 2, 10, 23, 58).getTime();
    const midnight = new Date(2027, 2, 11).getTime();

    expect(spansByDay(late, late + 4 * minute)).toEqual([
      { day: '2027-03-10', from: late, to: midnight },
      { day: '2027-03-11', from: midnight, to: late + 4 * minute },
    ]);
    expect(spansByDay(late, late)).toEqual([]);
  });
});
