// The plan of Din plan (S32) from what the device holds (WP-125): the
// learner's answers, checks, exams and study time, the answers of S31 and
// what the plan kept from earlier today, as the plan's engine needs them
// (`planOfTheDay`, D-167). The engine counts whole days from any fixed day,
// so the app counts the device's local days from 1970-01-01.
import {
  examShortfalls,
  momentState,
  planOfTheDay,
  type MomentState,
  type Plan,
  type PlanLevel,
  type PlanMoment,
} from '@teoriproffs/core';
import {
  answerEvents,
  lastSubmission,
  latestChecks,
  momentsWithLessons,
  ongoingExam,
  publishedMoments,
  publishedQuestions,
  questionOutcomes,
  studiedActivities,
  studyMinutesByDay,
  submittedExamIds,
  type Database,
  type InstalledRelease,
  type StoredMoment,
  type StudiedActivity,
} from '@teoriproffs/local-store';

import type { Offer } from '../access/offer';
import { dateOf, localDay } from '../dates';
import { answersTowards, likelyScoreFrom } from '../home/home';
import { learnerAnswers, type LearnerAnswers } from '../newLearner/answers';
import { countAnswered } from '../practice/offeredQuestions';
import { momentSignCounts } from '../signs/signFacts';

import { freeVersionOf, type FreeVersion } from './freePlan';
import { keepPlan, readKeptPlan } from './keptPlan';

const dayMs = 24 * 60 * 60 * 1000;
/** The days of activities from which the plan takes the learner's own minutes of a step (SWR-APP-188). */
const activityDays = 14;

/** The number of a day such as 2027-03-31: the days since 1970-01-01, in which the plan counts. */
export function dayNumber(day: string): number {
  const [year = 1970, month = 1, date = 1] = day.split('-').map(Number);
  return Math.round(Date.UTC(year, month - 1, date) / dayMs);
}

/** The day such as 2027-03-31 whose number is `day`. */
export function dayOfNumber(day: number): string {
  return new Date(day * dayMs).toISOString().slice(0, 10);
}

/** A step that the learner did today, in the order of the day. */
export type DoneToday =
  /** The check of a moment, with the state that it gave (SWR-APP-190). */
  | { kind: 'check'; moment: string; state: MomentState }
  /**
   * Practice, a warm-up, the practice of mistakes or an exam simulation, with
   * its ID, which is the exam's own for an exam simulation, and its answers.
   */
  | {
      kind: 'activity';
      activity: 'practice' | 'warm-up' | 'mistakes' | 'exam';
      id: string;
      questions: number;
    };

/** Everything that Din plan shows, from the device. */
export interface PlanFacts {
  plan: Plan;
  today: number;
  /** The planned test day, while it has not passed. */
  testDay: number | undefined;
  /** The moments of the plan, those whose lessons the release has, in the plan's order. */
  moments: readonly StoredMoment[];
  /** How many road signs the round after the check of a moment asks about, for each moment about signs (D-189). */
  momentSigns: ReadonlyMap<string, number>;
  /** The state of each moment that the learner has checked (SWR-APP-163). */
  states: ReadonlyMap<string, MomentState>;
  /** What the learner did today, in the order in which the learner began it. */
  doneToday: readonly DoneToday[];
  /** The latest day before today on which the learner studied. */
  lastStudyDay: number | undefined;
  /** The day since when the learner is provklar, while the learner is (D-168). */
  provklarSince: number | undefined;
  /** The answers that count towards the likely score (`answersTowards`). */
  answers: number;
  /** How deep the plan's green is, from 0 to 1, as on Home's door of Din plan. */
  share: number;
  /** The ID of the exam simulation in progress, which the button at the foot continues. */
  examInProgress: string | undefined;
  /** Whether the level that the learner chose in the settings asks for a whole exam (SWR-APP-319). */
  examAsked: boolean;
  /** The day of the latest exam simulation, whose mistakes a step practises. */
  latestExamDay: number | undefined;
  /** The ID of that exam simulation, whose review shows those mistakes (D-170). */
  latestExamId: string | undefined;
  /** The level that the learner gave, which decides whether a moment starts with its lesson (SWR-APP-168). */
  level: PlanLevel;
  /** What the free version has for the plan, or undefined for a learner with the whole package (SWR-APP-266). */
  free: FreeVersion | undefined;
}

/**
 * The plan of today for the learner, from the device, or undefined when the
 * package cannot estimate a likely score because a test area of its exam has
 * no questions. It keeps the day's order and goal, and the day since when the
 * learner is provklar, for the next reading.
 */
export function planOfToday(
  db: Database,
  release: InstalledRelease,
  answers: LearnerAnswers,
  now: Date,
  offer: Offer,
): PlanFacts | undefined {
  const packageId = release.package;
  const format = release.definition.examFormat;
  const questions = publishedQuestions(db, packageId);
  const withQuestions = new Set(questions.map((question) => question.testArea));
  const empty = Object.entries(format.questionsPerTestArea).some(
    ([area, count]) => count > 0 && !withQuestions.has(area),
  );
  if (empty) return undefined;

  const todayText = dateOf(now);
  const today = dayNumber(todayText);
  const planned = answers.test === '' ? undefined : dayNumber(answers.test);
  const testDay = planned !== undefined && planned >= today ? planned : undefined;
  const withLessons = momentsWithLessons(db, packageId);
  const allMoments = publishedMoments(db, packageId);
  const moments = allMoments
    .filter((moment) => withLessons.has(moment.id))
    .sort((a, b) => a.plan - b.plan);
  const checks = latestChecks(db, packageId);
  const states = new Map<string, MomentState>();
  const checkedAt = new Map<string, number>();
  for (const [moment, check] of checks) {
    states.set(moment, momentState(check));
    checkedAt.set(moment, Math.max(...check.map((answer) => answer.answeredAt)));
  }
  const minutesByDay = new Map<number, number>();
  for (const [day, minutes] of studyMinutesByDay(db, packageId)) {
    minutesByDay.set(dayNumber(day), minutes);
  }
  const studied = studiedActivities(db, packageId, dayOfNumber(today - activityDays));
  const events = answerEvents(db, packageId);
  const examSessionIds = submittedExamIds(db, packageId);
  let examAt: number | undefined;
  let examId: string | undefined;
  for (const event of events) {
    if (
      examSessionIds.has(event.sessionId) &&
      (examAt === undefined || event.answeredAt > examAt)
    ) {
      examAt = event.answeredAt;
      examId = event.sessionId;
    }
  }
  // The questions that the learner left without an answer in the latest exam
  // are among its mistakes, as in its result.
  const outcomes = examId === undefined ? undefined : questionOutcomes(db, examId);
  const open = [...(outcomes ?? [])].flatMap(([id, how]) => (how === 'no answer' ? [id] : []));
  const ongoing = ongoingExam(db);
  const kept = readKeptPlan(answers.account);
  const level: PlanLevel = answers.level === '' ? 'begun' : answers.level;
  const free = freeVersionOf(db, release, offer);
  // The free version has one exam. Once it is taken, the next one comes with Hela vägen.
  const askedAt = free?.exam.taken === true ? undefined : learnerAnswers.examAskedAt();
  const examAsked =
    askedAt !== undefined && (lastSubmission(db, packageId) ?? Number.NEGATIVE_INFINITY) < askedAt;
  const plan = planOfTheDay({
    level,
    today,
    todayStart: localDay(todayText).getTime(),
    now: now.getTime(),
    testDay,
    questions,
    events,
    examSessionIds,
    leftOpen: examId === undefined ? new Map() : new Map([[examId, open]]),
    format,
    moments: moments.map((moment): PlanMoment => ({
      id: moment.id,
      testArea: moment.testArea,
      plan: moment.plan,
      knowledgePoints: moment.knowledgePoints,
    })),
    states,
    checkedAt,
    minutesByDay,
    activities: studied.map((activity) => ({
      activity: activity.activity,
      day: dayNumber(activity.day),
      minutes: activity.minutes,
      questions: activity.questions,
    })),
    firstStepTaken: events.length > 0 || checks.size > 0,
    examAsked,
    examInProgress: ongoing !== undefined,
    keptOrder: kept.order,
    keptGoal: kept.goal,
  });

  const since = kept.provklarSince === '' ? todayText : kept.provklarSince;
  const provklarSince = plan.provklar ? since : '';
  keepPlan({
    account: answers.account,
    order: plan.order,
    goal: plan.keptGoal,
    provklarSince,
    firstResult: kept.firstResult,
  });

  let lastStudyDay: number | undefined;
  for (const [day, minutes] of minutesByDay) {
    if (minutes > 0 && day < today && (lastStudyDay === undefined || day > lastStudyDay)) {
      lastStudyDay = day;
    }
  }
  const understood = [...states.values()].filter((state) => state === 'understood').length;
  const counted = answersTowards(
    { answers: plan.answers, answered: countAnswered(questions, events) },
    offer === 'free tier',
  );
  const ring =
    counted >= likelyScoreFrom && examShortfalls(questions, format).length === 0
      ? Math.min(1, plan.likely.expected / format.scored)
      : 0;
  return {
    // The exam of the free version is shorter than the package's.
    plan:
      free === undefined ? plan : { ...plan, times: { ...plan.times, exam: free.exam.minutes } },
    today,
    testDay,
    moments,
    momentSigns: momentSignCounts(db, release),
    states,
    doneToday: doneOf(
      // An exam simulation in progress is the step of now, and not done yet.
      studied.filter(({ day, activityId }) => day === todayText && activityId !== ongoing?.id),
      checks,
    ),
    lastStudyDay,
    provklarSince: provklarSince === '' ? undefined : dayNumber(provklarSince),
    answers: counted,
    share: ((allMoments.length === 0 ? 0 : understood / allMoments.length) + ring) / 2,
    examInProgress: ongoing?.id,
    examAsked,
    latestExamDay: examAt === undefined ? undefined : dayNumber(dateOf(new Date(examAt))),
    latestExamId: examId,
    level,
    free,
  };
}

/**
 * The steps that the learner did today: each check of a moment that is still
 * the moment's latest, with its state, and each practice with answers, warm-up,
 * practice of mistakes and exam simulation, in the order in which they began.
 */
function doneOf(
  today: readonly StudiedActivity[],
  checks: ReturnType<typeof latestChecks>,
): DoneToday[] {
  const byCheck = new Map(
    [...checks].flatMap(([moment, answers]) =>
      answers[0] === undefined ? [] : [[answers[0].checkId, { moment, answers }] as const],
    ),
  );
  return today.flatMap((activity): DoneToday[] => {
    switch (activity.activity) {
      case 'check': {
        const check = byCheck.get(activity.activityId);
        return check === undefined
          ? []
          : [{ kind: 'check', moment: check.moment, state: momentState(check.answers) }];
      }
      case 'practice':
      case 'warm-up':
      case 'mistakes':
      case 'exam':
        return activity.questions > 0
          ? [
              {
                kind: 'activity',
                activity: activity.activity,
                id: activity.activityId,
                questions: activity.questions,
              },
            ]
          : [];
      default:
        return [];
    }
  });
}
