// Surveys and the reasons for stopping (WP-035). The business owner creates
// a survey for a group of accounts (SWR-ADM-013), the sync gives it to each
// account of the group that has not replied (SWR-API-072), and the API
// stores the answers (SWR-API-073) and the reasons for stopping
// (SWR-API-074) under the analytics ID only, apart from the account data.
// The admin shows the results (SWR-ADM-014, SWR-ADM-015).
import { removeContactDetails } from '@teoriproffs/coach';
import { and, asc, desc, eq, gte, isNotNull, isNull, lte, notExists, or, sql } from 'drizzle-orm';
import { z } from 'zod';

import type { Database } from './db/database.ts';
import {
  stopOccasions,
  stopReasonOptions,
  stopReasons,
  surveyReplies,
  surveys,
  users,
  type SurveyAnswers,
  type SurveyQuestion,
} from './db/schema.ts';
import { swedishDate } from './invitations.ts';

/** The most questions in a survey (SWR-ADM-013). */
export const maxSurveyQuestions = 5;
/** The longest free text in an answer or a reason for stopping. */
export const maxFreeTextLength = 500;
const maxOptions = 8;
const day = 24 * 60 * 60 * 1000;

const questionText = z.string().trim().min(1).max(200);

const surveyQuestion = z.discriminatedUnion('kind', [
  z.strictObject({
    kind: z.literal('single-choice'),
    text: questionText,
    options: z.array(z.string().trim().min(1).max(100)).min(2).max(maxOptions),
    wouldPay: z.array(z.number().int().min(0)).min(1).optional(),
  }),
  z.strictObject({
    kind: z.literal('rating'),
    text: questionText,
    appRating: z.boolean().optional(),
  }),
  z.strictObject({ kind: z.literal('free-text'), text: questionText }),
]);

/** A survey as the business owner creates it (SWR-ADM-013). */
export const surveyRequest = z
  .strictObject({
    name: z.string().trim().min(1).max(100),
    questions: z.array(surveyQuestion).min(1).max(maxSurveyQuestions),
    endsOn: z.iso.date({ error: 'must be a date such as 2027-03-31' }),
    accountsOpenedFrom: z.iso.date({ error: 'must be a date such as 2027-01-01' }).optional(),
    accountsOpenedTo: z.iso.date({ error: 'must be a date such as 2027-01-31' }).optional(),
  })
  .refine(
    (survey) =>
      survey.questions.every(
        (question) =>
          question.kind !== 'single-choice' ||
          question.wouldPay === undefined ||
          (new Set(question.wouldPay).size === question.wouldPay.length &&
            question.wouldPay.every((option) => option < question.options.length)),
      ),
    { error: 'wouldPay must name options of its question, each once.' },
  )
  .refine(
    (survey) =>
      survey.questions.filter(
        (question) => question.kind === 'single-choice' && question.wouldPay !== undefined,
      ).length <= 1 &&
      survey.questions.filter(
        (question) => question.kind === 'rating' && question.appRating === true,
      ).length <= 1,
    { error: 'A survey has at most one wouldPay question and one appRating question.' },
  )
  .refine(
    (survey) =>
      survey.accountsOpenedFrom === undefined ||
      survey.accountsOpenedTo === undefined ||
      survey.accountsOpenedFrom <= survey.accountsOpenedTo,
    { error: 'The period of the accounts ends before it starts.' },
  );

/** A survey as the admin shows it. */
export interface SurveySummary {
  id: string;
  name: string;
  questions: SurveyQuestion[];
  /** The first day when the accounts of the group were opened, or null for no limit. */
  accountsOpenedFrom: string | null;
  /** The last day when the accounts of the group were opened, or null for no limit. */
  accountsOpenedTo: string | null;
  /** The last day when the app shows the survey. */
  endsOn: string;
  createdAt: string;
  closedAt: string | null;
  /** Whether the sync gives the survey to the group now. */
  active: boolean;
  answered: number;
  dismissed: number;
}

/** A survey as the app shows it to a learner (SWR-APP-120). */
export interface SurveyForApp {
  id: string;
  /** The last day when the app shows the survey. */
  endsOn: string;
  questions: (
    | { kind: 'single-choice'; text: string; options: string[] }
    | { kind: 'rating'; text: string }
    | { kind: 'free-text'; text: string }
  )[];
}

/** The answers to one question of a survey (SWR-ADM-014). */
export type QuestionResult =
  | {
      kind: 'single-choice';
      text: string;
      answers: number;
      /** The count of each option, in the order of the options. */
      options: { option: string; count: number }[];
    }
  | {
      kind: 'rating';
      text: string;
      answers: number;
      /** The count of each rating from 1 to 5. */
      counts: number[];
      /** The mean rating with two decimals, or null without answers. */
      mean: number | null;
    }
  | { kind: 'free-text'; text: string; texts: { text: string; repliedAt: string }[] };

export interface SurveyResults {
  survey: SurveySummary;
  questions: QuestionResult[];
}

/** The Swedish day on which a time falls, in SQL. */
function swedishDayOf(time: unknown) {
  return sql<string>`((${time} AT TIME ZONE 'Europe/Stockholm')::date)`;
}

/** Whether a survey is shown now: not closed and not past its last day. */
function isActive(survey: typeof surveys.$inferSelect, now: Date): boolean {
  return survey.closedAt === null && survey.endsOn >= swedishDate(now);
}

async function summaryOf(
  db: Database,
  survey: typeof surveys.$inferSelect,
  now: Date,
): Promise<SurveySummary> {
  const [replies] = await db
    .select({
      answered: sql<number>`count(*) FILTER (WHERE ${surveyReplies.answers} IS NOT NULL)::int`,
      dismissed: sql<number>`count(*) FILTER (WHERE ${surveyReplies.answers} IS NULL)::int`,
    })
    .from(surveyReplies)
    .where(eq(surveyReplies.surveyId, survey.id));
  return {
    id: survey.id,
    name: survey.name,
    questions: survey.questions,
    accountsOpenedFrom: survey.accountsOpenedFrom,
    accountsOpenedTo: survey.accountsOpenedTo,
    endsOn: survey.endsOn,
    createdAt: survey.createdAt.toISOString(),
    closedAt: survey.closedAt?.toISOString() ?? null,
    active: isActive(survey, now),
    answered: replies?.answered ?? 0,
    dismissed: replies?.dismissed ?? 0,
  };
}

/** Creates a survey, or refuses one whose last day has passed. */
export async function createSurvey(
  db: Database,
  request: z.output<typeof surveyRequest>,
  now: Date,
): Promise<SurveySummary | 'ended'> {
  if (request.endsOn < swedishDate(now)) return 'ended';
  const [survey] = await db
    .insert(surveys)
    .values({
      name: request.name,
      questions: request.questions,
      accountsOpenedFrom: request.accountsOpenedFrom ?? null,
      accountsOpenedTo: request.accountsOpenedTo ?? null,
      endsOn: request.endsOn,
      createdAt: now,
    })
    .returning();
  if (survey === undefined) throw new Error('The survey was not stored.');
  return summaryOf(db, survey, now);
}

/** The surveys, the newest first. */
export async function surveyList(db: Database, now: Date): Promise<SurveySummary[]> {
  const rows = await db.select().from(surveys).orderBy(desc(surveys.createdAt));
  return Promise.all(rows.map((survey) => summaryOf(db, survey, now)));
}

/** Closes a survey, so that the sync no longer gives it to learners. */
export async function closeSurvey(
  db: Database,
  id: string,
  now: Date,
): Promise<SurveySummary | 'not found' | 'closed'> {
  const [survey] = await db.select().from(surveys).where(eq(surveys.id, id));
  if (survey === undefined) return 'not found';
  if (survey.closedAt !== null) return 'closed';
  const [closed] = await db
    .update(surveys)
    .set({ closedAt: now })
    .where(eq(surveys.id, id))
    .returning();
  if (closed === undefined) return 'not found';
  return summaryOf(db, closed, now);
}

/** The answers to each question of a survey (SWR-ADM-014), or undefined for no such survey. */
export async function surveyResults(
  db: Database,
  id: string,
  now: Date,
): Promise<SurveyResults | undefined> {
  const [survey] = await db.select().from(surveys).where(eq(surveys.id, id));
  if (survey === undefined) return undefined;
  const replies = await db
    .select({ answers: surveyReplies.answers, repliedAt: surveyReplies.repliedAt })
    .from(surveyReplies)
    .where(and(eq(surveyReplies.surveyId, id), isNotNull(surveyReplies.answers)))
    .orderBy(desc(surveyReplies.repliedAt));
  const answersTo = (index: number) =>
    replies.map((reply) => ({ answer: reply.answers?.[index] ?? null, at: reply.repliedAt }));
  const questions = survey.questions.map((question, index): QuestionResult => {
    const given = answersTo(index).filter((each) => each.answer !== null);
    switch (question.kind) {
      case 'single-choice':
        return {
          kind: question.kind,
          text: question.text,
          answers: given.length,
          options: question.options.map((option, number) => ({
            option,
            count: given.filter((each) => each.answer === number).length,
          })),
        };
      case 'rating': {
        const ratings = given.map((each) => Number(each.answer));
        const sum = ratings.reduce((total, rating) => total + rating, 0);
        return {
          kind: question.kind,
          text: question.text,
          answers: ratings.length,
          counts: [1, 2, 3, 4, 5].map(
            (value) => ratings.filter((rating) => rating === value).length,
          ),
          mean: ratings.length === 0 ? null : Math.round((100 * sum) / ratings.length) / 100,
        };
      }
      case 'free-text':
        return {
          kind: question.kind,
          text: question.text,
          texts: given.map((each) => ({
            text: String(each.answer),
            repliedAt: each.at.toISOString(),
          })),
        };
    }
  });
  return { survey: await summaryOf(db, survey, now), questions };
}

/** Whether the account is in the group of the survey, in SQL. */
function inGroup() {
  return and(
    or(
      isNull(surveys.accountsOpenedFrom),
      gte(swedishDayOf(users.createdAt), surveys.accountsOpenedFrom),
    ),
    or(
      isNull(surveys.accountsOpenedTo),
      lte(swedishDayOf(users.createdAt), surveys.accountsOpenedTo),
    ),
  );
}

/**
 * The survey that the sync gives the account (SWR-API-072): the oldest
 * active survey of its group that it has neither answered nor dismissed.
 */
export async function surveyFor(
  db: Database,
  userId: string,
  now: Date,
): Promise<SurveyForApp | null> {
  const [survey] = await db
    .select({ id: surveys.id, endsOn: surveys.endsOn, questions: surveys.questions })
    .from(surveys)
    .innerJoin(users, eq(users.id, userId))
    .where(
      and(
        isNull(surveys.closedAt),
        gte(surveys.endsOn, swedishDate(now)),
        lte(surveys.createdAt, now),
        inGroup(),
        notExists(
          db
            .select({ one: sql`1` })
            .from(surveyReplies)
            .where(
              and(
                eq(surveyReplies.surveyId, surveys.id),
                eq(surveyReplies.analyticsId, users.analyticsId),
              ),
            ),
        ),
      ),
    )
    .orderBy(asc(surveys.createdAt))
    .limit(1);
  if (survey === undefined) return null;
  return {
    id: survey.id,
    endsOn: survey.endsOn,
    questions: survey.questions.map((question) =>
      question.kind === 'single-choice'
        ? { kind: question.kind, text: question.text, options: question.options }
        : { kind: question.kind, text: question.text },
    ),
  };
}

/** A time in milliseconds since 1970. */
const time = z.number().int().min(0);

/** The answers to a survey as the app sends them, or null when the learner dismissed it. */
export const surveyReplyRequest = z.strictObject({
  surveyId: z.uuid(),
  answers: z
    .array(z.union([z.number().int(), z.string().max(maxFreeTextLength), z.null()]))
    .max(maxSurveyQuestions)
    .nullable(),
  repliedAt: time,
});

export type ReplyResult = 'stored' | 'not found' | 'invalid' | 'future';

/** The answers that fit the questions, with the free texts trimmed and without contact details. */
function checkedAnswers(
  questions: SurveyQuestion[],
  answers: SurveyAnswers,
): SurveyAnswers | undefined {
  if (answers.length !== questions.length) return undefined;
  const checked: SurveyAnswers = [];
  for (const [index, question] of questions.entries()) {
    const answer = answers[index] ?? null;
    if (answer === null) {
      checked.push(null);
    } else if (question.kind === 'single-choice') {
      if (typeof answer !== 'number' || answer < 0 || answer >= question.options.length) return;
      checked.push(answer);
    } else if (question.kind === 'rating') {
      if (typeof answer !== 'number' || answer < 1 || answer > 5) return;
      checked.push(answer);
    } else {
      if (typeof answer !== 'string') return;
      const text = removeContactDetails(answer.trim());
      checked.push(text === '' ? null : text);
    }
  }
  return checked.some((answer) => answer !== null) ? checked : undefined;
}

/**
 * Stores an account's answers to a survey of its group, or its dismissal,
 * under the analytics ID (SWR-API-073). An account replies once: the API
 * keeps the first reply, because the app sends it again when an answer got
 * lost.
 */
export async function storeSurveyReply(
  db: Database,
  userId: string,
  reply: z.output<typeof surveyReplyRequest>,
  now: Date,
): Promise<ReplyResult> {
  if (reply.repliedAt > now.getTime() + day) return 'future';
  const [found] = await db
    .select({ questions: surveys.questions, analyticsId: users.analyticsId })
    .from(surveys)
    .innerJoin(users, eq(users.id, userId))
    .where(and(eq(surveys.id, reply.surveyId), inGroup()));
  if (found === undefined) return 'not found';
  const answers = reply.answers === null ? null : checkedAnswers(found.questions, reply.answers);
  if (answers === undefined) return 'invalid';
  await db
    .insert(surveyReplies)
    .values({
      surveyId: reply.surveyId,
      analyticsId: found.analyticsId,
      answers,
      repliedAt: new Date(reply.repliedAt),
    })
    .onConflictDoNothing();
  return 'stored';
}

/** The reasons for stopping as the app sends them (SWR-APP-121). */
export const stopReasonRequest = z
  .strictObject({
    id: z.uuid(),
    occasion: z.enum(stopOccasions),
    reasons: z
      .array(z.enum(stopReasonOptions))
      .max(stopReasonOptions.length)
      .refine((reasons) => new Set(reasons).size === reasons.length, {
        error: 'names a reason twice',
      }),
    text: z.string().max(maxFreeTextLength),
    givenAt: time,
  })
  .refine((answer) => answer.reasons.length > 0 || answer.text.trim() !== '', {
    error: 'An answer without a reason or a text is a skip, which the app does not send.',
  });

/**
 * Stores the reasons for stopping under the analytics ID (SWR-API-074),
 * once each, with the learner's text trimmed and without contact details.
 */
export async function storeStopReason(
  db: Database,
  userId: string,
  answer: z.output<typeof stopReasonRequest>,
  now: Date,
): Promise<'stored' | 'future'> {
  if (answer.givenAt > now.getTime() + day) return 'future';
  const [account] = await db
    .select({ analyticsId: users.analyticsId })
    .from(users)
    .where(eq(users.id, userId));
  if (account === undefined) throw new Error(`There is no account ${userId}.`);
  await db
    .insert(stopReasons)
    .values({
      id: answer.id,
      analyticsId: account.analyticsId,
      occasion: answer.occasion,
      reasons: answer.reasons,
      text: removeContactDetails(answer.text.trim()),
      givenAt: new Date(answer.givenAt),
    })
    .onConflictDoNothing();
  return 'stored';
}

/** The reasons for stopping as the admin shows them (SWR-ADM-015). */
export interface StopReasonSummary {
  /** The number of answers. */
  answers: number;
  /** The count of each reason, in the order in which the app offers them. */
  reasons: { reason: (typeof stopReasonOptions)[number]; count: number }[];
  /** The learners' own words, the newest first. */
  texts: { text: string; occasion: (typeof stopOccasions)[number]; givenAt: string }[];
}

/** Counts the reasons for stopping and lists the free texts. */
export async function stopReasonSummary(db: Database): Promise<StopReasonSummary> {
  const rows = await db.select().from(stopReasons).orderBy(desc(stopReasons.givenAt));
  return {
    answers: rows.length,
    reasons: stopReasonOptions.map((reason) => ({
      reason,
      count: rows.filter((row) => row.reasons.includes(reason)).length,
    })),
    texts: rows
      .filter((row) => row.text !== '')
      .map((row) => ({
        text: row.text,
        occasion: row.occasion,
        givenAt: row.givenAt.toISOString(),
      })),
  };
}
