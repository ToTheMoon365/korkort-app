// Where everything on the curve of Din utveckling stands (C59, SWR-APP-288),
// from the scores and the size of the chart, as curveChart in progress.js in
// docs/06-ux/mockups/src/home places it. The places count from the start side
// and from the top of the chart, in dp.
import type { CurvePoint } from './progressPage';

type Place = readonly [x: number, y: number];

export interface CurveInput {
  /** The likely scores in the order of time, with one point on the first day. */
  points: readonly CurvePoint[];
  exams: readonly CurvePoint[];
  passMark: number;
  /** The most points of an exam. */
  scored: number;
  width: number;
  height: number;
  /** How much the page grows (D-136). */
  fit: number;
  /** Whether time runs from right to left, for the lines, which do not turn by themselves. */
  mirrored: boolean;
}

/** A score that is written by its dot. */
interface Score {
  /** Whether it stands over its dot, and not under it. */
  over: boolean;
  /** Its foot when it stands over the dot, and its top when it stands under it. */
  at: number;
}

export interface Curve {
  /** The line through the points, and the area under it, or undefined with one point. */
  line: string | undefined;
  area: string | undefined;
  /** The lower edge of the green field. */
  pass: number;
  /** Whether the words of the field stand at its foot, because the curve runs at its top. */
  passAtFoot: boolean;
  first: Place;
  last: Place;
  exams: Place[];
  firstScore: Score;
  lastScore: Score;
}

/** The measures of the chart in dp at a fit of 1. */
const measures = {
  /** The room for the first dot and the last one at the sides. */
  start: 7,
  end: 9,
  /** The first and the last score: how far they stand from the middle of the dot, their height, and their reach to the sides of it. */
  firstScore: { gap: 8, tall: 16, before: 4, after: 14 },
  lastScore: { gap: 10, tall: 20, before: 13, after: 10 },
  /** How far a score keeps from the line, and from the middle of an exam. */
  line: 2,
  exam: 6,
  /** How far a score may reach over the top of the chart, and under its foot. */
  outside: 6,
  /** The room of the words of the green field: their height, and how far they reach. */
  words: 26,
  wordsReach: 122,
  /** How close the heights of the line are read. */
  sample: 2,
} as const;

/** The scores that the chart leaves free under the lowest one and over the highest, on an exam of 65 points. */
const under = 6;
const over = 1;
const drawnFor = 65;

export function curveOf(input: CurveInput): Curve {
  const { points, exams, passMark, scored, width, height, fit, mirrored } = input;
  const step = scored / drawnFor;
  const lowest =
    Math.min(passMark, ...points.map(({ score }) => score), ...exams.map(({ score }) => score)) -
    under * step;
  const highest = scored - over * step;
  const from = measures.start * fit;
  const to = width - measures.end * fit;
  const x = (place: number) => from + place * (to - from);
  const y = (score: number) => height - ((score - lowest) / (highest - lowest)) * height;
  const placeOf = ({ place, score }: CurvePoint): Place => [x(place), y(score)];

  const places = points.map(placeOf);
  const rings = exams.map(placeOf);
  const first = places[0] ?? [from, height];
  const last = places.at(-1) ?? first;
  const pass = y(passMark);
  const stretches = stretchesOf(places);
  const line = pathOf(stretches, mirrored ? width : undefined);
  const side = (at: number) => (mirrored ? width - at : at);
  const near: Surroundings = { stretches, rings, pass, height, fit };
  const firstScore = scoreBy(first, measures.firstScore, near);
  return {
    line,
    area:
      line === undefined
        ? undefined
        : `${line}L${f(side(last[0]))} ${f(height)}L${f(side(first[0]))} ${f(height)}Z`,
    pass,
    passAtFoot: atFoot(firstScore, near),
    first,
    last,
    exams: rings,
    firstScore,
    lastScore: scoreBy(last, measures.lastScore, near),
  };
}

/** What the words on the chart must keep clear of. */
interface Surroundings {
  stretches: readonly Stretch[];
  rings: readonly Place[];
  pass: number;
  height: number;
  fit: number;
}

/**
 * Where the score of a dot is written: over it or under it, as close as the
 * line leaves room, and on the side where no exam lies and the edge of the
 * green field does not cross it. Over the dot when both sides are as good.
 */
function scoreBy(
  [x, y]: Place,
  size: { gap: number; tall: number; before: number; after: number },
  { stretches, rings, pass, height, fit }: Surroundings,
): Score {
  const from = x - size.before * fit;
  const to = x + size.after * fit;
  const gap = size.gap * fit;
  const tall = size.tall * fit;
  const exam = measures.exam * fit;
  const outside = measures.outside * fit;
  const line = heightsOf(stretches, from, to, fit);
  const sideOf = (above: boolean): Score & { cost: number } => {
    const at = above
      ? Math.min(y - gap, ...line.map((height) => height - measures.line * fit))
      : Math.max(y + gap, ...line.map((height) => height + measures.line * fit));
    const top = above ? at - tall : at;
    const foot = top + tall;
    const inside = top > -outside && foot < height + outside;
    const free = !rings.some(
      ([ringX, ringY]) =>
        ringX > from - exam && ringX < to + exam && ringY > top - exam && ringY < foot + exam,
    );
    return {
      over: above,
      at,
      // The way from the dot counts as it is, the edge of the field as 12 dp of it, and no room as far more.
      cost:
        (Math.abs(at - y) - gap) / fit +
        (pass > top && pass < foot ? 12 : 0) +
        (inside && free ? 0 : 1000) +
        (above ? 0 : 1),
    };
  };
  const [above, below] = [sideOf(true), sideOf(false)];
  const { over: isOver, at } = above.cost <= below.cost ? above : below;
  return { over: isOver, at };
}

/** Whether the words of the green field stand at its foot: when something runs where they stand, and the foot is free. */
function atFoot(first: Score, { stretches, rings, pass, fit }: Surroundings): boolean {
  const reach = measures.wordsReach * fit;
  const words = measures.words * fit;
  const apart = 4 * fit;
  const near = [
    ...heightsOf(stretches, 0, reach, fit),
    ...rings.filter(([x]) => x < reach).map(([, y]) => y),
    // The first score stands within the words' reach too.
    ...(stretches.length === 0
      ? []
      : [first.at, first.at + (first.over ? -1 : 1) * measures.firstScore.tall * fit]),
  ];
  const top = near.some((y) => y < words + apart);
  const foot = near.some((y) => y > pass - words - apart && y < pass + apart);
  return top && !foot;
}

/** The line between two points, as a curve with its two handles a third of the way in. */
interface Stretch {
  from: Place;
  first: Place;
  second: Place;
  to: Place;
}

/**
 * A soft line through every place, which never swings past them: each stretch
 * takes its slope from its neighbours, and none where they turn.
 */
function stretchesOf(places: readonly Place[]): Stretch[] {
  const steps = places.slice(1).map(([x, y], index) => {
    const [fromX, fromY] = places[index] ?? [x, y];
    return (y - fromY) / (x - fromX);
  });
  const slopes = places.map((_, index) => {
    const before = steps[index - 1];
    const after = steps[index];
    if (before === undefined) return after ?? 0;
    if (after === undefined) return before;
    return before * after <= 0 ? 0 : (2 * before * after) / (before + after);
  });
  return places.slice(1).map((to, index) => {
    const from = places[index] ?? to;
    const third = (to[0] - from[0]) / 3;
    return {
      from,
      first: [from[0] + third, from[1] + (slopes[index] ?? 0) * third],
      second: [to[0] - third, to[1] - (slopes[index + 1] ?? 0) * third],
      to,
    };
  });
}

/** The heights of the line from `from` to `to` along the chart, which are none beside it. */
function heightsOf(stretches: readonly Stretch[], from: number, to: number, fit: number): number[] {
  return stretches.flatMap(({ from: start, first, second, to: end }) => {
    const least = Math.max(from, start[0]);
    const most = Math.min(to, end[0]);
    if (least > most) return [];
    const samples = Math.ceil((most - least) / (measures.sample * fit)) + 1;
    return Array.from({ length: samples }, (_, index) => {
      const x = samples === 1 ? least : least + ((most - least) * index) / (samples - 1);
      // The handles stand a third of the way in, so the curve goes along the chart as fast as its parameter.
      const t = (x - start[0]) / (end[0] - start[0]);
      const u = 1 - t;
      return (
        u ** 3 * start[1] + 3 * u ** 2 * t * first[1] + 3 * u * t ** 2 * second[1] + t ** 3 * end[1]
      );
    });
  });
}

/**
 * The line as a path.
 *
 * @param mirror The width of the chart when time runs from right to left.
 */
function pathOf(stretches: readonly Stretch[], mirror: number | undefined): string | undefined {
  const [start] = stretches;
  if (start === undefined) return undefined;
  const at = ([x, y]: Place) => `${f(mirror === undefined ? x : mirror - x)} ${f(y)}`;
  return `M${at(start.from)}${stretches
    .map(({ first, second, to }) => `C${at(first)} ${at(second)} ${at(to)}`)
    .join('')}`;
}

/** A number for a path, with two decimals at most. */
function f(value: number): string {
  return String(Math.round(value * 100) / 100);
}
