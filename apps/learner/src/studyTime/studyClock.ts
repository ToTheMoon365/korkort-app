import {
  advanceStudyClock,
  stoppedStudyClock,
  type StudyActivity,
  type StudySignal,
} from '@teoriproffs/core';
import type { NewStudyTime } from '@teoriproffs/local-store';

import { dateOf } from '../dates';

/** An activity that a study screen shows in the foreground (SWR-APP-173). */
export interface ShownActivity {
  package: string;
  activity: StudyActivity;
  /** The ID of the activity: the spans of one ID add up. */
  id: string;
  /** The questions that the learner has answered in it so far, for a practice or an exam. */
  questions?: number;
}

/**
 * The study clock of the app (SWR-APP-173). The study screens tell it when
 * their activity shows and hides, the root of the app tells it of each
 * touch, and the app tells it when it leaves the foreground and comes back.
 * Each span of study time goes to `keep` as it ends, split at midnight.
 */
export interface StudyClock {
  show(activity: ShownActivity): void;
  /** Gives the activity shown its latest count of questions. */
  update(activity: ShownActivity): void;
  /** Hides the activity, if it is the one shown. */
  hide(id: string): void;
  touch(): void;
  /** The app left the foreground (`false`) or came back (`true`). */
  setForeground(foreground: boolean): void;
  /** Gives each span from now on to another keeper, as when another account's study shows (D-192). */
  keepWith(keep: (time: NewStudyTime) => void): void;
}

export function createStudyClock(
  keep: (time: NewStudyTime) => void,
  now: () => number = Date.now,
): StudyClock {
  let state = stoppedStudyClock;
  let shown: ShownActivity | undefined;
  let foreground = true;
  let keepSpan = keep;

  function signal(next: StudySignal) {
    const counted = shown;
    const step = advanceStudyClock(state, next);
    state = step.state;
    if (step.span === undefined || counted === undefined) return;
    for (const part of spansByDay(step.span.from, step.span.to)) {
      keepSpan({
        package: counted.package,
        activityId: counted.id,
        activity: counted.activity,
        ...part,
        ...(counted.questions === undefined ? {} : { questions: counted.questions }),
      });
    }
  }

  return {
    show(activity) {
      if (foreground) signal({ kind: 'show', at: now(), activity: activity.activity });
      shown = activity;
    },
    update(activity) {
      if (shown?.id === activity.id && shown.package === activity.package) shown = activity;
    },
    hide(id) {
      if (shown?.id !== id) return;
      signal({ kind: 'hide', at: now() });
      shown = undefined;
    },
    touch() {
      if (foreground) signal({ kind: 'touch', at: now() });
    },
    setForeground(next) {
      if (next === foreground) return;
      foreground = next;
      if (shown === undefined) return;
      signal(
        next ? { kind: 'show', at: now(), activity: shown.activity } : { kind: 'hide', at: now() },
      );
    },
    keepWith(next) {
      keepSpan = next;
    },
  };
}

/** A span of time split at each midnight on the device, with the day of each part. */
export function spansByDay(from: number, to: number): { day: string; from: number; to: number }[] {
  const parts: { day: string; from: number; to: number }[] = [];
  let start = from;
  while (start < to) {
    const date = new Date(start);
    const midnight = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1).getTime();
    const end = Math.min(to, midnight);
    parts.push({ day: dateOf(date), from: start, to: end });
    start = end;
  }
  return parts;
}
