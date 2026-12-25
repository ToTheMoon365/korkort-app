// A learner who is made up for the jumps of a tester (S50, SWR-APP-339): all
// that they have done since their first day, by a script of the 56 days until
// the test. They read a lesson, take its check and answer its questions, mix
// questions from everywhere, practise road signs, rest one day a week, and
// take a whole exam now and then, first under the limit and in the end well
// over it. The same content always gives the same learner, so that the
// question before a jump says what the pages say after it. No release contains
// this file.
import {
  assembleExam,
  inMixedOrder,
  inSignOrder,
  seededRandom,
  type StudyActivity,
} from '@teoriproffs/core';
import {
  lessonOf,
  publishedMoments,
  publishedQuestions,
  publishedRoadSigns,
  uuidV7,
  type Database,
  type InstalledRelease,
  type StoredAnswer,
  type StoredCheckAnswer,
  type StoredLesson,
  type StoredMoment,
  type StoredQuestion,
  type StoredRoadSign,
  type StoredSignAnswer,
} from '@teoriproffs/local-store';

import { dateOf, localDay } from '../dates';

/** How many days there are from the first day to the test day. */
export const daysToTest = 56;

/** The content that the learner studies. */
export interface StudyContent {
  package: string;
  /** The number of the release. */
  release: number;
  format: InstalledRelease['definition']['examFormat'];
  questions: readonly StoredQuestion[];
  /** All the moments, also those whose lessons have not come yet. */
  moments: readonly StoredMoment[];
  /** The lessons with their moments, in the order of the plan. */
  lessons: readonly { moment: StoredMoment; lesson: StoredLesson }[];
  /** The road signs in the order of their groups. */
  signs: readonly StoredRoadSign[];
}

/** An exam simulation that the learner has submitted, whose answers are among the others. */
interface MadeUpExam {
  id: string;
  questions: readonly { id: string; testArea: string }[];
  scoredIds: readonly string[];
  passMark: number;
  timeLimitMinutes: number;
  startedAt: number;
  submittedAt: number;
}

/** What the learner has done, the oldest first, as the store keeps it. */
export interface MadeUpStudy {
  answers: StoredAnswer[];
  checks: StoredCheckAnswer[];
  signs: StoredSignAnswer[];
  exams: MadeUpExam[];
  /** The study time of each activity. */
  time: {
    activityId: string;
    activity: StudyActivity;
    day: string;
    startedAt: number;
    ms: number;
    questions: number;
  }[];
  saved: { questionId: string; savedAt: number }[];
}

/** The content of a release on the device. */
export function studyContentOf(db: Database, release: InstalledRelease): StudyContent {
  const { package: id, number, definition } = release;
  const moments = publishedMoments(db, id).sort((a, b) => a.plan - b.plan);
  return {
    package: id,
    release: number,
    format: definition.examFormat,
    questions: publishedQuestions(db, id),
    moments,
    lessons: moments.flatMap((moment) => {
      const lesson = lessonOf(db, id, moment.id);
      return lesson === undefined ? [] : [{ moment, lesson }];
    }),
    signs: inSignOrder(publishedRoadSigns(db, id), definition.roadSignCategories),
  };
}

/** Counted from 0, the first day: the learner rests on one day a week. */
const restsOn = (day: number) => day % 7 === 5;

/** The days with a whole exam, and the learner's right answers there against the pass mark: under it for three weeks, and then over it. */
const examDays: ReadonlyMap<number, number> = new Map([
  [7, 0.65],
  [11, 0.78],
  [18, 0.92],
  [24, 1.03],
  [30, 1.06],
  [36, 1.08],
  [41, 1.14],
  [45, 1.18],
  [48, 1.21],
  [52, 1.23],
]);

/** The days on which the learner saves a question that they missed. */
const savingDays: ReadonlySet<number> = new Set([3, 8, 13, 22, 33, 44]);

/** The share of the questions that the learner answers right in practice, which grows for six weeks. */
const skillOn = (day: number) => Math.min(1, 0.65 + 0.35 * (day / 45) ** 0.9);

/**
 * Which learner the script makes, a seed for its chance. This one is under the
 * pass mark after two weeks and provklar since the day of the ninth exam.
 */
const learner = 5;
/** The day of the script since when the learner is provklar. */
export const provklarFrom = 48;

const second = 1000;
const minute = 60 * second;

/**
 * What the learner has done in the days before `today`, such as 2027-02-05,
 * with nothing yet today. A shorter time is the beginning of a longer one.
 */
export function madeUpStudy(content: StudyContent, days: number, today: string): MadeUpStudy {
  const study: MadeUpStudy = { answers: [], checks: [], signs: [], exams: [], time: [], saved: [] };
  const random = seededRandom(learner);
  const between = (least: number, most: number) => Math.round(least + (most - least) * random());
  const bytes = () => Uint8Array.from({ length: 10 }, () => between(0, 255));
  /** Each question that the learner has met, with when they last did and whether they were right. */
  const met = new Map<string, { at: number; correct: boolean }>();
  /** How hard each question is for the learner, from 0 to 1, and the test area that they find hardest. */
  const hardness = new Map(content.questions.map(({ id }) => [id, random()]));
  const hardest = Object.keys(content.format.questionsPerTestArea)[2];
  /** The day of the script, from 0, and the time on it. */
  let day = 0;
  let now = 0;
  /** The part of a wrong answer that the learner's skill leaves over from one session to the next. */
  let owed = 0;
  /** What the latest exam showed that the learner cannot yet. */
  let missed: StoredQuestion[] = [];

  const newId = () => uuidV7(now, bytes());

  /** Keeps the time of an activity from `from` until now. */
  function spent(activity: StudyActivity, activityId: string, from: number, questions = 0) {
    const time = { activityId, activity, startedAt: from, ms: now - from, questions };
    study.time.push({ ...time, day: dateOf(new Date(from)) });
    now += between(20, 90) * second;
  }

  /** Answers the questions one by one, `wrong` of them wrong: those that are hardest for the learner now. */
  function answerAll(
    questions: readonly StoredQuestion[],
    wrong: number,
    sessionId: string,
    timeOf: (question: StoredQuestion) => number,
  ): StoredQuestion[] {
    const trouble = new Map(
      questions.map(({ id, testArea }) => [
        id,
        (hardness.get(id) ?? 0) +
          (testArea === hardest ? 0.3 : 0) -
          (met.get(id)?.correct === true ? 0.4 : 0) +
          0.3 * random(),
      ]),
    );
    const troubleOf = ({ id }: StoredQuestion) => trouble.get(id) ?? 0;
    const missing = new Set(
      [...questions].sort((a, b) => troubleOf(b) - troubleOf(a)).slice(0, wrong),
    );
    for (const question of questions) {
      const answeredAt = timeOf(question);
      const correct = !missing.has(question);
      const option = question.options.find((candidate) => candidate.correct === correct);
      if (option === undefined) throw new Error(`${question.id} has no such option.`);
      study.answers.push({
        id: uuidV7(answeredAt, bytes()),
        package: content.package,
        questionId: question.id,
        questionVersion: question.version,
        release: content.release,
        answer: option.id,
        correct,
        sessionId,
        answeredAt,
      });
      met.set(question.id, { at: answeredAt, correct });
    }
    return questions.filter((question) => missing.has(question));
  }

  function practise(
    activity: 'practice' | 'warm-up' | 'mistakes',
    questions: readonly StoredQuestion[],
  ) {
    if (questions.length === 0) return;
    const from = now;
    const sessionId = newId();
    owed += questions.length * (1 - skillOn(day));
    const wrong = Math.min(questions.length, Math.floor(owed));
    owed -= wrong;
    const [first] = answerAll(questions, wrong, sessionId, () => {
      now += between(20, 38) * second;
      return now;
    });
    if (first !== undefined && savingDays.has(day)) {
      if (study.saved.every(({ questionId }) => questionId !== first.id)) {
        study.saved.push({ questionId: first.id, savedAt: now });
      }
    }
    spent(activity, sessionId, from, questions.length);
  }

  /** Questions from everywhere: new ones first, then those answered wrong, and then those met longest ago. */
  function mixed(count: number): StoredQuestion[] {
    const unmet = content.questions
      .filter(({ id }) => !met.has(id))
      .sort((a, b) => (hardness.get(a.id) ?? 0) - (hardness.get(b.id) ?? 0))
      .slice(0, Math.ceil(0.7 * count));
    const turn = ({ id }: StoredQuestion) => {
      const last = met.get(id);
      return last === undefined ? 0 : last.at + (last.correct ? 14 * 24 * 60 * minute : 0);
    };
    const again = content.questions
      .filter(({ id }) => met.has(id))
      .sort((a, b) => turn(a) - turn(b))
      .slice(0, count - unmet.length);
    return inMixedOrder([...unmet, ...again], random);
  }

  /** Reads the lesson, answers its check, `right` of its questions right, and then the moment's questions. */
  function studyMoment(
    { moment, lesson }: StudyContent['lessons'][number],
    right: (questions: number) => number,
  ) {
    const opened = now;
    now += between(240, 420) * second;
    spent('lesson', newId(), opened);
    const began = now;
    const checkId = newId();
    lesson.check.forEach((question, index) => {
      now += between(18, 30) * second;
      const correct = index < right(lesson.check.length);
      const option = question.options.find((candidate) => candidate.correct === correct);
      if (option === undefined) throw new Error(`${question.id} has no such option.`);
      study.checks.push({
        id: newId(),
        package: content.package,
        moment: moment.id,
        lesson: lesson.id,
        lessonVersion: lesson.version,
        release: content.release,
        question: question.id,
        answer: option.id,
        correct,
        checkId,
        checkSize: lesson.check.length,
        answeredAt: now,
      });
    });
    spent('check', checkId, began);
    const points = new Set(moment.knowledgePoints);
    const about = content.questions.filter(({ knowledgePoint }) => points.has(knowledgePoint));
    practise('practice', inMixedOrder(about, random).slice(0, 10));
  }

  /** Takes a whole exam, with so many right answers that count against the pass mark, and looks through it. */
  function takeExam(share: number) {
    const { format, questions } = content;
    const lastMet = new Map([...met].map(([id, { at }]) => [id, at]));
    const { paper, key } = assembleExam(questions, format, random, lastMet);
    const id = newId();
    const startedAt = now;
    now += Math.round(format.timeLimitMinutes * (0.7 + 0.2 * random()) * minute);
    const submittedAt = now;
    const scored = new Set(key.scoredIds);
    const asked = paper.questionIds.flatMap((one) => questions.filter((other) => other.id === one));
    const counted = asked.filter((question) => scored.has(question.id));
    const others = asked.filter((question) => !scored.has(question.id));
    const right = Math.min(counted.length, Math.round(format.passMark * share));
    // The store makes the answers events as the exam is submitted, in its order.
    const timeOf = (question: StoredQuestion) => submittedAt + asked.indexOf(question);
    missed = [
      ...answerAll(counted, counted.length - right, id, timeOf),
      ...answerAll(others, Math.round((1 - right / counted.length) * others.length), id, timeOf),
    ];
    study.exams.push({
      id,
      questions: asked.map(({ id: question, testArea }) => ({ id: question, testArea })),
      ...key,
      timeLimitMinutes: paper.timeLimitMinutes,
      startedAt,
      submittedAt,
    });
    spent('exam', id, startedAt, asked.length);
    const opened = now;
    now += between(120, 300) * second;
    spent('review', newId(), opened);
  }

  /** The next round of road signs: 5 signs of the round before the other way round, and 5 new ones. */
  function practiseSigns(round: number) {
    const signs = content.signs.slice(5 * round, 5 * round + 10);
    if (signs.length < 6) return;
    const from = now;
    const roundId = newId();
    signs.forEach((sign, index) => {
      now += between(8, 20) * second;
      const wrong = index === 7 || (index === 9 && round % 2 === 0);
      const other = signs.find(({ id }) => id !== sign.id);
      study.signs.push({
        id: newId(),
        package: content.package,
        signId: sign.id,
        signVersion: sign.version,
        release: content.release,
        direction: index < 5 ? 'name-to-sign' : 'sign-to-name',
        chosenId: wrong && other !== undefined ? other.id : sign.id,
        roundId,
        answeredAt: now,
      });
    });
    spent('signs', roundId, from, signs.length);
  }

  // A few moments a week, or as many as it takes to have them all before the test.
  const apart = Math.max(0.6, 15 / content.lessons.length);
  let lessonDay = 0;
  let round = 0;
  for (day = 0; day < days; day += 1) {
    const start = localDay(today);
    start.setDate(start.getDate() - days + day);
    start.setHours(17, 30 + ((day * 37) % 90));
    now = start.getTime();
    if (day === daysToTest) {
      // The warm-up in the morning before the test.
      start.setHours(7, 40);
      now = start.getTime();
      practise('warm-up', mixed(10));
      continue;
    }
    if (restsOn(day)) continue;
    const share = examDays.get(day);
    if (share !== undefined) {
      takeExam(share);
      continue;
    }
    const began = now;
    practise('mistakes', missed);
    missed = [];
    content.lessons.forEach((lesson, index) => {
      // Every third moment shows a gap in its check, which the learner mends four days later.
      const gap = index % 3 === 2;
      const first = Math.floor(index * apart);
      if (first === lessonDay) {
        studyMoment(lesson, (questions) =>
          gap ? (index % 2 === 0 ? Math.ceil(questions / 2) : 1) : questions,
        );
      } else if (gap && first + 4 === lessonDay) studyMoment(lesson, (questions) => questions);
    });
    const minutes = (now - began) / minute;
    if (minutes < 15) practise('practice', mixed(minutes < 5 ? 20 : 10));
    if (day % 3 === 1) {
      practiseSigns(round);
      round += 1;
    }
    lessonDay += 1;
  }
  study.answers.sort((a, b) => a.answeredAt - b.answeredAt);
  return study;
}
