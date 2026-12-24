// The chart of Din vecka (C39, SWR-APP-198): its top, its lines, and the
// bars of the days made of their parts.
import type { StudyPart } from '@teoriproffs/core';
import { describe, expect, it } from '@jest/globals';

import { barHeight, chartOf, mostFirst, type Week, type WeekDay } from './week';

const none: Record<StudyPart, number> = {
  theory: 0,
  practice: 0,
  signs: 0,
  exam: 0,
  simulator: 0,
};

function day(at: number, parts: Partial<Record<StudyPart, number>> = {}): WeekDay {
  const all = { ...none, ...parts };
  return { day: at, parts: all, total: Object.values(all).reduce((sum, value) => sum + value, 0) };
}

/** A week of the 7 days from day 100, with its parts' minutes in words. */
function weekOf(days: WeekDay[]): Week {
  const byPart = mostFirst(
    (Object.keys(none) as StudyPart[]).map((part) => ({
      part,
      minutes: days.reduce((sum, each) => sum + each.parts[part], 0),
    })),
  );
  const total = byPart.reduce((sum, entry) => sum + entry.minutes, 0);
  return {
    from: 100,
    to: 106,
    days,
    byPart,
    total,
    mean: Math.round(total / 7),
    back: false,
    forward: false,
  };
}

// The study time of TC-APP-156 today, and 20 minutes of Teorikunskap two days ago.
const today = day(106, { theory: 8, practice: 12, signs: 4, exam: 46, simulator: 1 });
const week = weekOf([
  day(100),
  day(101),
  day(102),
  day(103),
  day(104, { theory: 20 }),
  day(105),
  today,
]);

describe('the chart of Din vecka (SWR-APP-198)', () => {
  it('TC-APP-157 draws the lines up to the highest bar with room over it, and the bars of the days by part', () => {
    const chart = chartOf(week, 30);

    expect(chart.height).toBe(150);
    expect(chart.lines).toEqual([30, 60, 90]);
    expect(chart.scale).toBeCloseTo(124 / 90);
    // Today's 71 minutes make a bar of 98 dp, in which the minute of Simulator keeps 3 dp.
    const bar = chart.bars[6] ?? none;
    expect(barHeight(bar)).toBeCloseTo(71 * (124 / 90));
    expect(bar.simulator).toBe(3);
    expect(bar.exam).toBeGreaterThan(bar.practice);
    expect(bar.practice).toBeGreaterThan(bar.theory);
    expect(bar.theory).toBeGreaterThan(bar.signs);
    expect(chart.bars[4]).toEqual({ ...none, theory: 20 * (124 / 90) });
    expect(chart.bars[0]).toEqual(none);
  });

  it('TC-APP-157 puts the words of the parts in the order of their minutes, the most first', () => {
    expect(week.byPart).toEqual([
      { part: 'exam', minutes: 46 },
      { part: 'theory', minutes: 28 },
      { part: 'practice', minutes: 12 },
      { part: 'signs', minutes: 4 },
      { part: 'simulator', minutes: 1 },
    ]);
    expect(week.total).toBe(91);
    expect(week.mean).toBe(13);
  });

  it('keeps the goal under the top line when it is higher than the bars', () => {
    const chart = chartOf(weekOf([...week.days.slice(0, 6), day(106, { practice: 10 })]), 60);

    expect(chart.lines).toEqual([30, 60, 90]);
  });

  it('gives a day of a few minutes a bar of 8 dp, and keeps a week without study low and without lines', () => {
    expect(
      barHeight(
        chartOf(weekOf([...week.days.slice(0, 6), day(106, { theory: 1 })]), 15).bars[6] ?? none,
      ),
    ).toBe(8);

    const empty = chartOf(weekOf([100, 101, 102, 103, 104, 105, 106].map((at) => day(at))), 15);
    expect(empty.height).toBe(56);
    expect(empty.lines).toEqual([]);
    expect(empty.scale).toBe(1);
  });
});
