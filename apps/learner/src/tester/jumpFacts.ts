// What the app will hold after a jump (S50, SWR-APP-340), counted from the
// study that the jump writes with the functions of the pages, so that they
// say the same after it. No release contains this file.
import { mistakes, momentState } from '@teoriproffs/core';
import type { Database, InstalledRelease } from '@teoriproffs/local-store';

import { offeredPracticeQuestions } from '../access/offer';
import { standingFrom } from '../home/standing';

import { phoneNow, phoneToday } from './clock';
import {
  daysToTest,
  madeUpStudy,
  studyContentOf,
  type MadeUpStudy,
  type StudyContent,
} from './madeUpStudy';
import type { Moment } from './moments';

interface JumpFact {
  name: string;
  value: string;
}

const number = new Intl.NumberFormat('sv-SE');

/** How many moments the learner has understood, by the latest check of each. */
function understoodIn({ checks }: MadeUpStudy): number {
  const latest = new Map(checks.map(({ moment, checkId }) => [moment, checkId]));
  return [...latest.values()].filter(
    (id) => momentState(checks.filter(({ checkId }) => checkId === id)) === 'understood',
  ).length;
}

/** The exams that the learner has submitted, with the best of them. */
function examsIn({ exams, answers }: MadeUpStudy): string {
  if (exams.length === 0) return 'Inga än';
  const right = exams.map(({ id, scoredIds }) => {
    const scored = new Set(scoredIds);
    return answers.filter(
      ({ sessionId, questionId, correct }) => sessionId === id && correct && scored.has(questionId),
    ).length;
  });
  const scored = exams[0]?.scoredIds.length ?? 0;
  return `${String(exams.length)}, bäst ${String(Math.max(...right))} av ${String(scored)}`;
}

/** The answers, with those that the learner may practise again in Dina fel. */
function answersIn(
  { answers }: MadeUpStudy,
  { questions }: StudyContent,
  free: boolean,
  { definition }: InstalledRelease,
): string {
  if (answers.length === 0) return 'Inga än';
  const open = offeredPracticeQuestions(
    questions,
    free ? 'free tier' : 'everything',
    definition.freeTier,
  );
  const missed = mistakes(
    answers,
    open.map(({ id }) => id),
  ).length;
  return `${number.format(answers.length)}, och ${missed === 0 ? 'inga' : String(missed)} i Dina fel`;
}

/** The likely score with the pass mark, or what it waits for, as Home says it. */
function likelyIn(study: MadeUpStudy, { questions, format }: StudyContent, free: boolean): string {
  const standing = standingFrom(
    {
      questions: [...questions],
      events: study.answers,
      examSessionIds: new Set(study.exams.map(({ id }) => id)),
      format,
      now: phoneNow(),
    },
    free,
  );
  switch (standing.kind) {
    case 'score':
      return `${String(standing.expected)}, gränsen är ${String(standing.passMark)}`;
    case 'first':
      return `Efter ${String(standing.left)} svar`;
    case 'free':
      return 'Med Hela vägen';
    case 'unknown':
      return 'Ingen än';
  }
}

/** How far it is to the real test after so many days of study. */
function testIn(days: number): string {
  if (days > daysToTest) return 'Igår';
  return days === daysToTest ? 'Idag' : `Om ${String(daysToTest - days)} dagar`;
}

/**
 * What the app will hold when the account is at the moment, in the package of
 * the release.
 *
 * @param free Whether the account stays in the free version.
 */
export function factsAt(
  { days }: Moment,
  { db, release, free }: { db: Database; release: InstalledRelease; free: boolean },
): readonly JumpFact[] {
  if (days === undefined) {
    return [
      { name: 'Rundturen', value: 'Från början' },
      { name: 'Konto', value: 'Du är utloggad' },
      { name: 'Svar', value: 'Inga' },
    ];
  }
  const content = studyContentOf(db, release);
  const study = madeUpStudy(content, days, phoneToday());
  return [
    {
      name: 'Moment förstådda',
      value: `${String(understoodIn(study))} av ${String(content.moments.length)}`,
    },
    { name: 'Svar', value: answersIn(study, content, free, release) },
    { name: 'Hela prov', value: examsIn(study) },
    { name: 'Trolig poäng', value: likelyIn(study, content, free) },
    { name: 'Riktiga provet', value: testIn(days) },
  ];
}
