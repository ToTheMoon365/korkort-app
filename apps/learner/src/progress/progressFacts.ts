// What Framsteg (S16) reads from the device, again each time it comes into
// view: where the learner stands, as Home says it, the chance to pass, the
// likely score over time, and the test areas with what the button starts, as
// Övning says them. The rules are in progressPage.ts.
import {
  estimateLikelyScore,
  examShortfalls,
  isProvklar,
  mistakes,
  readinessData,
  type AnswerEvent,
} from '@teoriproffs/core';
import {
  answerEvents,
  publishedQuestions,
  submittedExamIds,
  type Database,
  type InstalledRelease,
  type StoredQuestion,
} from '@teoriproffs/local-store';

import type { Access } from '../access/access';
import type { Offer } from '../access/offer';
import { readMomentsBehind, type MissedMoment } from '../book/momentsBehind';
import { dateOf } from '../dates';
import { examsOf } from '../exam/exams';
import { answersTowards, likelyScoreFrom, standingOf, type Standing } from '../home/home';
import type { LearnerAnswers } from '../newLearner/answers';
import { dayOfNumber, planOfToday } from '../plan/planFacts';
import { countAnswered, practiceQuestionsOf } from '../practice/offeredQuestions';
import { practicePageOf, type PracticePage } from '../practice/practicePage';

import {
  chanceOf,
  developmentOf,
  missingIn,
  statusOf,
  type Chance,
  type Development,
  type Status,
} from './progressPage';

/** A test area on Framsteg (SWR-APP-032, SWR-APP-034). */
export interface ProgressArea {
  id: string;
  /** The published questions of the area, how many of them have an answer, and the answers to them in all. */
  questions: number;
  answered: number;
  answers: number;
  /** The expected share of right answers, from 0 to 1, from the 20th answer on. */
  share: number | undefined;
  /** How many percentage points the share has changed by, or undefined on the first day. */
  change: number | undefined;
  /** The answers that the area lacks while the chance to pass does not show, or 0. */
  missing: number;
  /** In the free version, how many of the area's free questions have a right latest answer, and whether any has one. */
  free: { right: number; of: number; begun: boolean } | undefined;
}

export interface ProgressFacts {
  /** Where the learner stands, as the head of Home says it (SWR-APP-175). */
  standing: Standing;
  /** Against the pass mark, with a likely score (SWR-APP-287). */
  status: Status | undefined;
  /** The chance to pass, once the learner has the answers that it needs (SWR-APP-033, SWR-APP-286). */
  chance: Chance | undefined;
  /** The answers that count towards the likely score, and how many more the chance needs. */
  answers: number;
  needed: number;
  /** The likely score over time (SWR-APP-288). */
  development: Development | undefined;
  /** The test areas in the order of Övning, the weakest first with a likely score. */
  areas: ProgressArea[];
  /** What the button starts, as on Övning (SWR-APP-291), and whether there is a question to practise. */
  practice: PracticePage;
  offered: number;
  /** The pass mark's share of the scored questions, from 0 to 1. */
  pass: number;
}

/** Everything that Framsteg shows. */
export function readProgress(
  db: Database,
  release: InstalledRelease,
  offer: Offer,
  learner: LearnerAnswers,
  now = Date.now(),
): ProgressFacts {
  const packageId = release.package;
  const { examFormat: format, freeTier, testAreas } = release.definition;
  const questions = publishedQuestions(db, packageId);
  const events = answerEvents(db, packageId);
  const examSessionIds = submittedExamIds(db, packageId);
  const request = { questions, events, examSessionIds, format, now };
  const data = readinessData(request);
  const { needed } = data;
  const answers = answersTowards(data, offer === 'free tier');
  // The likely score stands for an exam that the package can assemble (SWR-APP-174).
  const likely =
    answers >= likelyScoreFrom && examShortfalls(questions, format).length === 0
      ? estimateLikelyScore(request)
      : undefined;
  const standing = standingOf(
    answers,
    likely === undefined ? undefined : () => likely,
    format,
    offer === 'free tier',
  );
  const provklar = likely !== undefined && isProvklar(needed, likely.probability);
  // Din plan keeps the day since when the learner is provklar (D-168).
  const since = provklar
    ? planOfToday(db, release, learner, new Date(now), offer)?.provklarSince
    : undefined;
  const development =
    likely === undefined
      ? undefined
      : developmentOf({ ...request, likely, exams: examsOf(db, packageId, false) });

  const offered = practiceQuestionsOf(db, packageId, offer);
  const pass = format.passMark / format.scored;
  const practice = practicePageOf({
    testAreas: testAreas.map((area) => area.id),
    offered,
    answers,
    freeAnswered: offer === 'free tier' ? countAnswered(offered, events) : undefined,
    estimate: likely?.areas,
    pass,
  });
  const free = new Set(
    standing.kind === 'premium' && freeTier !== undefined
      ? [...freeTier.practiceQuestions, ...freeTier.examQuestions]
      : [],
  );
  return {
    standing,
    status:
      standing.kind === 'score'
        ? statusOf(
            standing.expected,
            standing.passMark,
            provklar
              ? since === undefined
                ? dateOf(new Date(now))
                : dayOfNumber(since)
              : undefined,
          )
        : undefined,
    chance: likely === undefined || needed > 0 ? undefined : chanceOf(likely.probability),
    answers,
    needed,
    development,
    areas: practice.areas.map(({ id, share }): ProgressArea => {
      const inArea = questions.filter((question) => question.testArea === id);
      const answersHere = data.answersPerArea[id] ?? 0;
      return {
        id,
        questions: inArea.length,
        answered: data.answeredPerArea[id] ?? 0,
        answers: answersHere,
        share,
        change: share === undefined ? undefined : development?.change?.areas.get(id),
        missing: share === undefined || needed === 0 ? 0 : missingIn(answersHere),
        free:
          standing.kind === 'premium'
            ? freeAnswersOf(
                inArea.filter((question) => free.has(question.id)),
                events,
              )
            : undefined,
      };
    }),
    practice,
    offered: offered.length,
    pass,
  };
}

/** How many of the free questions have a right latest answer (SWR-APP-293). */
function freeAnswersOf(
  questions: readonly StoredQuestion[],
  events: readonly AnswerEvent[],
): { right: number; of: number; begun: boolean } {
  const ids = questions.map((question) => question.id);
  const answered = countAnswered(questions, events);
  return {
    right: answered - mistakes(events, ids).length,
    of: ids.length,
    begun: answered > 0,
  };
}

/** What the sheet of a test area (S48) says about its mistakes (SWR-APP-290). */
export interface AreaMistakes {
  /** The questions of the area whose latest answer was wrong. */
  count: number;
  /** The moments with the most of them, at most three. */
  moments: MissedMoment[];
}

/** How many moments the sheet of a test area shows, which are enough to begin with. */
const mostMoments = 3;

export function readAreaMistakes(
  db: Database,
  release: InstalledRelease,
  access: Access,
  testArea: string,
): AreaMistakes {
  const packageId = release.package;
  const { testAreas } = release.definition;
  const inArea = publishedQuestions(db, packageId, testArea);
  const wrong = new Set(
    mistakes(
      answerEvents(db, packageId),
      inArea.map((question) => question.id),
    ),
  );
  const missed = inArea.filter((question) => wrong.has(question.id));
  return {
    count: missed.length,
    moments: readMomentsBehind(db, packageId, testAreas, access, missed).slice(0, mostMoments),
  };
}
