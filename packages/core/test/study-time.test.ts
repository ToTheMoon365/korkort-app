import { describe, expect, it } from 'vitest';

import {
  advanceStudyClock,
  minutesByPart,
  stoppedStudyClock,
  studySpans,
  type StudyActivity,
  type StudySignal,
  type StudySpan,
} from '../src/index.ts';

const minute = 60 * 1000;

/** The activity shown from `from` for `minutes`, with a touch every minute, then hidden. */
function shown(activity: StudyActivity, from: number, minutes: number): StudySignal[] {
  return [
    { kind: 'show', at: from * minute, activity },
    ...Array.from({ length: minutes - 1 }, (_, index): StudySignal => ({
      kind: 'touch',
      at: (from + index + 1) * minute,
    })),
    { kind: 'hide', at: (from + minutes) * minute },
  ];
}

/** The minutes of each activity in the signals. */
function minutesOf(
  signals: readonly StudySignal[],
): { activity: StudyActivity; minutes: number }[] {
  return studySpans(signals).map((span) => ({
    activity: span.activity,
    minutes: (span.to - span.from) / minute,
  }));
}

describe('the study time (SWR-APP-173)', () => {
  it('TC-APP-136 counts the foreground and stops 3 minutes after the latest touch', () => {
    const signals: StudySignal[] = [
      ...shown('lesson', 0, 5),
      { kind: 'show', at: 5 * minute, activity: 'practice' },
      { kind: 'hide', at: 15 * minute },
      { kind: 'touch', at: 17 * minute },
      ...shown('check', 20, 2),
    ];
    const counted = minutesByPart(minutesOf(signals));
    expect(counted.total).toBe(10);
    expect(counted.parts).toEqual({ theory: 7, practice: 3, signs: 0, exam: 0, simulator: 0 });
  });

  it('TC-APP-136 counts again from the next touch after a pause', () => {
    const signals: StudySignal[] = [
      { kind: 'show', at: 0, activity: 'lesson' },
      { kind: 'touch', at: 10 * minute },
      { kind: 'hide', at: 12 * minute },
    ];
    expect(minutesByPart(minutesOf(signals)).total).toBe(5);
  });
});

describe('the study time by part (SWR-APP-197)', () => {
  it('TC-APP-156 sums a day by the part of each activity, wherever it started', () => {
    const day: [StudyActivity, number][] = [
      ['lesson', 6],
      ['check', 2],
      ['practice', 5],
      ['warm-up', 4],
      ['mistakes', 3],
      ['signs', 4],
      ['exam', 41],
      ['review', 5],
      ['situation', 1],
    ];
    let at = 0;
    const signals = day.flatMap(([activity, minutes]) => {
      const part = shown(activity, at, minutes);
      at += minutes;
      return part;
    });
    const counted = minutesByPart(minutesOf(signals));
    expect(counted.parts).toEqual({ theory: 8, practice: 12, signs: 4, exam: 46, simulator: 1 });
    expect(counted.total).toBe(71);
  });
});

describe('the study clock, one signal at a time (SWR-APP-173)', () => {
  it('TC-APP-136 gives each span as its signal comes, as the spans of all signals', () => {
    const signals: StudySignal[] = [
      ...shown('lesson', 0, 5),
      { kind: 'show', at: 5 * minute, activity: 'practice' },
      { kind: 'hide', at: 15 * minute },
      { kind: 'touch', at: 17 * minute },
      ...shown('check', 20, 2),
    ];
    let state = stoppedStudyClock;
    const spans: StudySpan[] = [];
    for (const signal of signals) {
      const step = advanceStudyClock(state, signal);
      if (step.span !== undefined) spans.push(step.span);
      state = step.state;
    }
    expect(spans).toEqual(studySpans(signals));
    expect(spans.at(-1)).toEqual({ activity: 'check', from: 21 * minute, to: 22 * minute });
    expect(state.activity).toBeUndefined();
  });
});
