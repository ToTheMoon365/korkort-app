// What Framsteg (S16) shows, from what the app knows (D-199, D-200): how far
// the likely score is from the pass mark, the chance to pass as times of ten,
// the likely score over time and how it goes in each test area. The screen
// holds no rules of its own, so the unit tests check these.
import {
  likelyScoresAt,
  planRules,
  readinessMinimumPerArea,
  type AnswerEvent,
  type ExamFormat,
  type ExamQuestion,
  type LikelyScore,
} from '@teoriproffs/core';

import { dateOf, localDay } from '../dates';
import { likelyScoreFrom } from '../home/home';
import { dayNumber, dayOfNumber } from '../plan/planFacts';

/** The minutes that a question takes, as the plan counts them until it knows the learner's own time. */
export function minutesFor(questions: number): number {
  return Math.ceil(questions * planRules.questionMinutes);
}

/** Where the likely score is against the pass mark (SWR-APP-287). */
export type Status =
  /** The right answers that are left up to the pass mark. */
  | { kind: 'left'; count: number }
  /** The right answers over the pass mark, which is 0 on the mark itself. */
  | { kind: 'over'; count: number }
  /** Since which day, such as 2026-12-27, the learner is provklar. */
  | { kind: 'provklar'; since: string };

export function statusOf(
  expected: number,
  passMark: number,
  provklarSince: string | undefined,
): Status {
  if (provklarSince !== undefined) return { kind: 'provklar', since: provklarSince };
  return expected < passMark
    ? { kind: 'left', count: passMark - expected }
    : { kind: 'over', count: expected - passMark };
}

/** How many times of ten the learner would pass an exam today (SWR-APP-286). */
export interface Chance {
  /** Whether the words say less than `times`, `times` or more than `times`. */
  words: 'less' | 'times' | 'more';
  times: number;
  /** The green parts of the ten. The tenth never fills, because nobody can promise it. */
  parts: number;
}

/**
 * The chance to pass in times of ten. Under the 0.9 of provklar (SWR-APP-171)
 * the words stop at eight, so that nine times always means provklar.
 */
export function chanceOf(probability: number): Chance {
  if (probability < 0.05) return { words: 'less', times: 1, parts: 0 };
  if (probability > 0.95) return { words: 'more', times: 9, parts: 9 };
  const times =
    probability >= planRules.provklarReadiness
      ? 9
      : Math.min(8, Math.max(1, Math.round(10 * probability)));
  return { words: 'times', times, parts: times };
}

/** The most points of the curve, which are enough for its shape. */
const mostPoints = 10;
/** How many days back the page compares with, once the curve is as long. */
const window = 30;

/** The day on which the learner had answered 20 questions of the package, as its number, or undefined before it. */
export function firstPictureDay(
  questions: readonly { id: string }[],
  events: readonly AnswerEvent[],
): number | undefined {
  const published = new Set(questions.map((question) => question.id));
  const answered = new Set<string>();
  for (const event of [...events].sort((a, b) => a.answeredAt - b.answeredAt)) {
    if (published.has(event.questionId)) answered.add(event.questionId);
    if (answered.size >= likelyScoreFrom) return dayNumber(dateOf(new Date(event.answeredAt)));
  }
  return undefined;
}

/** The days of the curve's points, counted from its first day to today: at most ten, spread evenly (SWR-APP-288). */
export function pointDays(days: number): number[] {
  if (days <= 0) return [0];
  const points = Math.min(mostPoints, days + 1);
  return Array.from({ length: points }, (_, index) => Math.round((index * days) / (points - 1)));
}

/** The start of the day with the number `day`, in the device's time zone. */
function startOfDay(day: number): number {
  return localDay(dayOfNumber(day)).getTime();
}

/** The end of that day. */
function endOfDay(day: number): number {
  return startOfDay(day + 1) - 1;
}

/** A score on the curve or an exam on it, `place` of the way from the first day to now, from 0 to 1. */
export interface CurvePoint {
  place: number;
  score: number;
}

/** Since when the page counts a change: since a day such as 2026-12-02, or in the last 30 days. */
export type Since = { day: string } | 'window';

/** The likely score over time, and what has changed (SWR-APP-288, SWR-APP-034). */
export interface Development {
  /** The day of the curve's first point, such as 2026-12-02. */
  firstDay: string;
  /** The likely score from the first day to now. One point on the first day itself. */
  points: CurvePoint[];
  /** The learner's exams of the whole format, in the order that they were submitted. */
  exams: CurvePoint[];
  /** What has changed and since when, or undefined on the first day. */
  change:
    | {
        since: Since;
        /** How many more right answers the likely score has, as the page writes both, or fewer when it is negative. */
        score: number;
        /** How many percentage points the expected share of each test area has changed by. */
        areas: ReadonlyMap<string, number>;
      }
    | undefined;
}

interface DevelopmentFacts {
  /** The published questions of the package on the device. */
  questions: readonly ExamQuestion[];
  /** All the learner's answers in the package. */
  events: readonly AnswerEvent[];
  examSessionIds: ReadonlySet<string>;
  format: ExamFormat;
  /** The learner's exams of the whole format. */
  exams: readonly { submittedAt: number; correctScored: number; scored: number }[];
  /** The likely score now, which the head of the page shows. */
  likely: LikelyScore;
  /** The time now, in milliseconds since 1970-01-01 UTC. */
  now: number;
}

/** A share from 0 to 1 as a whole percentage. */
const percentOf = (share: number) => Math.round(100 * share);

/** The likely score over time, or undefined before the learner has answered 20 questions. */
export function developmentOf(facts: DevelopmentFacts): Development | undefined {
  const { questions, events, examSessionIds, format, likely, now } = facts;
  const first = firstPictureDay(questions, events);
  if (first === undefined) return undefined;
  const today = dayNumber(dateOf(new Date(now)));
  const days = Math.max(0, today - first);
  const firstDay = dayOfNumber(first);
  if (days === 0) {
    return {
      firstDay,
      points: [{ place: 0, score: likely.expected }],
      exams: [],
      change: undefined,
    };
  }

  // The score of today is the one of the head, and each earlier one is estimated again.
  const earlier = pointDays(days).slice(0, -1);
  const from = days < window ? 0 : days - window;
  const asked = [...new Set([...earlier, from])];
  const scores = new Map(
    likelyScoresAt(
      { questions, events, examSessionIds, format },
      asked.map((day) => endOfDay(first + day)),
    ).map((score) => [score.at, score]),
  );
  const scoreOf = (day: number) => scores.get(endOfDay(first + day));
  const then = scoreOf(from);
  const shares = new Map(then?.areas.map((area) => [area.testArea, area.expectedShare]));
  return {
    firstDay,
    points: [
      ...earlier.flatMap((day) => {
        const score = scoreOf(day);
        return score === undefined ? [] : [{ place: day / days, score: score.expected }];
      }),
      { place: 1, score: likely.expected },
    ],
    exams: [...facts.exams]
      .sort((a, b) => a.submittedAt - b.submittedAt)
      .map((exam) => ({
        place: placeOf(exam.submittedAt, first, days, now),
        score: (exam.correctScored / exam.scored) * format.scored,
      })),
    change:
      then === undefined
        ? undefined
        : {
            since: days < window ? { day: firstDay } : 'window',
            score: Math.round(likely.expected) - Math.round(then.expected),
            areas: new Map(
              likely.areas.map((area) => [
                area.testArea,
                percentOf(area.expectedShare) - percentOf(shares.get(area.testArea) ?? 0),
              ]),
            ),
          },
  };
}

/**
 * Where a time stands on the curve, from the end of its first day, 0, to now,
 * 1. Every day is as wide, and today ends now, so that the days do not move as
 * the day goes on. What is older than the curve stands at its start.
 */
function placeOf(time: number, first: number, days: number, now: number): number {
  const day = dayNumber(dateOf(new Date(time)));
  const start = startOfDay(day);
  const end = day - first >= days ? now : startOfDay(day + 1);
  const part = end <= start ? 1 : Math.min(1, (time - start) / (end - start));
  return Math.min(1, Math.max(0, (day - first - 1 + part) / days));
}

/** The answers that a test area lacks before the chance to pass can show (SWR-APP-033). */
export function missingIn(answered: number): number {
  return Math.max(0, readinessMinimumPerArea - answered);
}
