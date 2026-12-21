// The study time that the plan follower of Din plan counts (D-155, D-165):
// the time in which the learner really studies, and the part of the app that
// it belongs to.

/** What the learner does while the study time runs (SWR-APP-173). */
export type StudyActivity =
  | 'lesson'
  | 'check'
  | 'practice'
  | 'warm-up'
  | 'mistakes'
  | 'saved'
  | 'signs'
  | 'exam'
  | 'review'
  | 'situation';

/**
 * The part of the app that an activity belongs to, wherever the learner
 * started it (SWR-APP-197): Teorikunskap, Övning, Vägmärken, Prov and
 * Simulator. Din plan has no time of its own.
 */
export type StudyPart = 'theory' | 'practice' | 'signs' | 'exam' | 'simulator';

export const partOfActivity: Readonly<Record<StudyActivity, StudyPart>> = {
  lesson: 'theory',
  check: 'theory',
  practice: 'practice',
  'warm-up': 'practice',
  mistakes: 'practice',
  saved: 'practice',
  signs: 'signs',
  exam: 'exam',
  review: 'exam',
  situation: 'simulator',
};

/** After this long without a touch, the study time stops until the next touch (SWR-APP-173). */
export const idleLimitMs = 3 * 60 * 1000;

/**
 * What the app tells the study clock: an activity came to the foreground, the
 * learner touched the screen, or the activity left the foreground because it
 * ended, another screen opened or the app went to the background.
 */
export type StudySignal =
  | { kind: 'show'; at: number; activity: StudyActivity }
  | { kind: 'touch'; at: number }
  | { kind: 'hide'; at: number };

/** A stretch of counted study time, in milliseconds since 1970-01-01 UTC. */
export interface StudySpan {
  activity: StudyActivity;
  from: number;
  to: number;
}

/** Where the study clock stands between two signals. */
export interface StudyClockState {
  /** The activity in the foreground, if any. */
  activity: StudyActivity | undefined;
  /** The time of its showing or of the latest touch. */
  lastActive: number;
  /** The time of the latest signal. */
  previous: number;
}

/** The clock before any signal: nothing is shown. */
export const stoppedStudyClock: StudyClockState = {
  activity: undefined,
  lastActive: 0,
  previous: 0,
};

/**
 * Takes one signal (SWR-APP-173): the study time since the signal before, if
 * an activity was shown and the learner was active, and the clock after the
 * signal. The time counts up to 3 minutes after the showing or the latest
 * touch, so that a phone left on the table does not count, and it counts
 * again from the next touch. The app gives the signals as they come, and
 * keeps each span at once.
 */
export function advanceStudyClock(
  state: StudyClockState,
  signal: StudySignal,
): { state: StudyClockState; span: StudySpan | undefined } {
  let span: StudySpan | undefined;
  if (state.activity !== undefined) {
    const to = Math.min(signal.at, state.lastActive + idleLimitMs);
    if (to > state.previous) span = { activity: state.activity, from: state.previous, to };
  }
  const next: StudyClockState =
    signal.kind === 'show'
      ? { activity: signal.activity, lastActive: signal.at, previous: signal.at }
      : signal.kind === 'touch'
        ? { ...state, lastActive: signal.at, previous: signal.at }
        : { activity: undefined, lastActive: state.lastActive, previous: signal.at };
  return { state: next, span };
}

/**
 * The study time in the signals (SWR-APP-173), as `advanceStudyClock` counts
 * it. A signal before the first showing, and a touch while no activity is
 * shown, count for nothing. The signals must come in time order.
 */
export function studySpans(signals: readonly StudySignal[]): StudySpan[] {
  const spans: StudySpan[] = [];
  let state = stoppedStudyClock;
  for (const signal of signals) {
    const step = advanceStudyClock(state, signal);
    if (step.span !== undefined) spans.push(step.span);
    state = step.state;
  }
  return spans;
}

/** The minutes of each part in a day, and of the day (SWR-APP-197). */
export interface PartMinutes {
  parts: Record<StudyPart, number>;
  total: number;
}

/**
 * Sums the minutes of the activities by part (SWR-APP-197), such as those of
 * one day.
 */
export function minutesByPart(
  activities: readonly { activity: StudyActivity; minutes: number }[],
): PartMinutes {
  const parts: Record<StudyPart, number> = {
    theory: 0,
    practice: 0,
    signs: 0,
    exam: 0,
    simulator: 0,
  };
  let total = 0;
  for (const { activity, minutes } of activities) {
    const part = partOfActivity[activity];
    parts[part] += minutes;
    total += minutes;
  }
  return { parts, total };
}
