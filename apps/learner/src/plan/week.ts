// Din vecka (C39, SWR-APP-198 to SWR-APP-200): the study time of 7 days by
// the part of the app where the learner studied (SWR-APP-197), today last,
// and how its chart stands, as weekCard in plan.js draws it: a bar of minutes
// for each day made of its parts, the lines of every 30 minutes and the daily
// goal. A week without study keeps a low chart.
import { minutesByPart, type StudyPart } from '@teoriproffs/core';
import { studyMinutesByDay, studyTimeByDay, type Database } from '@teoriproffs/local-store';

import { dayNumber, dayOfNumber } from './planFacts';

/** The days of Din vecka. */
const weekDays = 7;

/**
 * The parts of the study time from the foot of a bar to its top, in the
 * order of the doors of Home (D-163).
 */
export const stackedParts = [
  'theory',
  'signs',
  'practice',
  'exam',
  'simulator',
] as const satisfies readonly StudyPart[];

export interface WeekDay {
  day: number;
  /** The minutes of each part, not rounded. */
  parts: Record<StudyPart, number>;
  /** The minutes of the day, not rounded. */
  total: number;
}

export interface Week {
  /** The first and the last of the 7 days. */
  from: number;
  to: number;
  days: WeekDay[];
  /** The whole minutes of each part that has some in the 7 days, the most first (SWR-APP-199). */
  byPart: { part: StudyPart; minutes: number }[];
  /** The whole minutes of the 7 days: those of the parts together, as the list under the bars gives them. */
  total: number;
  /** The minutes of a day in the 7 days, rounded. */
  mean: number;
  /** Whether Din vecka steps back: the 7 days begin after the first day of study (SWR-APP-200). */
  back: boolean;
  /** Whether it steps forward: the 7 days end before today. */
  forward: boolean;
}

/**
 * The 7 days of Din vecka that end `weeksBack` times 7 days before today,
 * from the study time on the device (SWR-APP-198, SWR-APP-200).
 */
export function weekOf(db: Database, packageId: string, today: number, weeksBack: number): Week {
  const to = today - weeksBack * weekDays;
  const from = to - (weekDays - 1);
  const times = studyTimeByDay(db, packageId, dayOfNumber(from), dayOfNumber(to));
  const days = Array.from({ length: weekDays }, (_, index) => {
    const day = from + index;
    const text = dayOfNumber(day);
    return { day, ...minutesByPart(times.filter((time) => time.day === text)) };
  });
  const byPart = mostFirst(
    stackedParts.map((part) => ({
      part,
      minutes: days.reduce((sum, day) => sum + day.parts[part], 0),
    })),
  );
  const total = byPart.reduce((sum, entry) => sum + entry.minutes, 0);
  const first = firstStudyDay(db, packageId);
  return {
    from,
    to,
    days,
    byPart,
    total,
    mean: Math.round(total / weekDays),
    back: first !== undefined && from > first,
    forward: to < today,
  };
}

/** The parts with whole minutes, the most first, and in the order of the bars when they tie. */
export function mostFirst(
  parts: readonly { part: StudyPart; minutes: number }[],
): { part: StudyPart; minutes: number }[] {
  return parts
    .map(({ part, minutes }) => ({ part, minutes: Math.round(minutes) }))
    .filter((entry) => entry.minutes > 0)
    .sort((a, b) => b.minutes - a.minutes);
}

/** The first day on which the learner studied, back to whose 7 days Din vecka steps (SWR-APP-200). */
function firstStudyDay(db: Database, packageId: string): number | undefined {
  for (const [day, minutes] of studyMinutesByDay(db, packageId)) {
    if (minutes > 0) return dayNumber(day);
  }
  return undefined;
}

/** How the chart of Din vecka stands, in dp before the screen grows it (D-136). */
export interface WeekChart {
  /** The height of the chart, low for a week without study. */
  height: number;
  /** The dp of a minute. */
  scale: number;
  /** The minutes of the lines across the chart, every 30 up to its top, and none in a week without study. */
  lines: number[];
  /** The height of each part in each day's bar, from its foot, and 0 for a part without study. */
  bars: Record<StudyPart, number>[];
}

/** The chart's sizes in dp: its height with study and without, and the room over the highest bar. */
const chartHeight = { studied: 150, low: 56, room: 26 };
/** The minutes between two lines across the chart. */
const lineMinutes = 30;
/** The least height of a bar and of a part in it, so that a few minutes still show. */
const least = { bar: 8, part: 3 };

/**
 * The chart of a week (C39): the highest bar or the goal under the top line
 * with room to spare, the bars of minutes made of their parts, and a low
 * chart without lines for a week without study.
 */
export function chartOf(week: Week, goal: number | undefined): WeekChart {
  const studied = week.total > 0;
  const height = studied ? chartHeight.studied : chartHeight.low;
  const peak = Math.max(goal ?? 0, ...week.days.map((day) => day.total));
  const top = Math.max(lineMinutes, Math.ceil((peak * 1.12) / lineMinutes) * lineMinutes);
  const scale = (height - chartHeight.room) / top;
  const lines = studied
    ? Array.from({ length: top / lineMinutes }, (_, index) => (index + 1) * lineMinutes)
    : [];
  return { height, scale, lines, bars: week.days.map((day) => barOf(day, scale)) };
}

/** The heights of a day's parts in its bar, each at least 3 dp, which together make the bar. */
function barOf(day: WeekDay, scale: number): Record<StudyPart, number> {
  const heights: Record<StudyPart, number> = {
    theory: 0,
    signs: 0,
    practice: 0,
    exam: 0,
    simulator: 0,
  };
  const shown = stackedParts.filter((part) => Math.round(day.parts[part]) > 0);
  const minutes = shown.reduce((sum, part) => sum + day.parts[part], 0);
  if (Math.round(day.total) === 0 || minutes === 0) return heights;
  const bar = Math.max(least.bar, day.total * scale);
  for (const part of shown) {
    heights[part] = Math.max(least.part, (day.parts[part] / minutes) * bar);
  }
  // A part raised to its least height takes the room from the largest part.
  const over = shown.reduce((sum, part) => sum + heights[part], 0) - bar;
  const largest = shown.reduce((most, part) => (heights[part] > heights[most] ? part : most));
  heights[largest] = Math.max(least.part, heights[largest] - Math.max(0, over));
  return heights;
}

/** A bar's height: its parts together. */
export function barHeight(bar: Record<StudyPart, number>): number {
  return stackedParts.reduce((sum, part) => sum + bar[part], 0);
}
