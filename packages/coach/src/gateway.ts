import type {
  MessageCreateParamsStreaming,
  RawMessageStreamEvent,
} from '@anthropic-ai/sdk/resources/messages';
import type { ContentRelease } from '@teoriproffs/content-schema';

import {
  answerReader,
  type AnswerReader,
  type DroppedCitation,
  type TokenUsage,
} from './answer.ts';
import { callCost, capReached, type PriceTable } from './cost.ts';
import { questionsLeft, swedishDay, swedishMonth } from './limits.ts';
import { coachEventSchema, type CoachEvent, type CoachQuestion } from './protocol.ts';
import { checkCoachQuestion, type QuestionProblem } from './question.ts';
import { modelRequest, type CoachTurn, type ModelSettings } from './request.ts';

/**
 * The model behind the gateway, which hides the provider (ADR-005, section
 * 7). The API passes the Bedrock client, and the tests replay recordings.
 */
export interface CoachModel {
  /** Sends the request and returns the event stream of the answer. Aborting the signal ends the call. */
  stream(
    params: MessageCreateParamsStreaming,
    signal: AbortSignal,
  ): Promise<AsyncIterable<RawMessageStreamEvent>>;
}

/** The counts that the gateway keeps. The API keeps them in its database. */
export interface CoachStore {
  /** The number of questions that the learner has asked on the day. */
  questionsAsked(learnerId: string, day: string): Promise<number>;
  /**
   * Counts a question of the learner on the day unless the count has
   * reached the limit, and returns the new count, or undefined when it had
   * reached it. It counts atomically, so parallel questions cannot pass the
   * limit.
   */
  countQuestion(learnerId: string, day: string, dailyLimit: number): Promise<number | undefined>;
  /** Takes back a counted question that got no answer. */
  uncountQuestion(learnerId: string, day: string): Promise<void>;
  /** The cost of the month's model calls so far, in US dollars before VAT. */
  monthCost(month: string): Promise<number>;
  /** Adds the cost of a model call to the month's total. */
  addCost(month: string, dollars: number): Promise<void>;
}

/** The limits that the business owner sets in the admin. */
export interface CoachLimits {
  /** Questions per learner and day (SWR-AI-009, SWR-ADM-001). */
  dailyLimit: number;
  /** The monthly cap in US dollars before VAT (SWR-AI-012, SWR-ADM-002). */
  monthlyCap: number;
}

/**
 * What the gateway logs: counts, costs and error codes, never the text of a
 * question or an answer (SWR-AI-025).
 */
export type CoachLogEntry =
  | { event: 'question-refused'; reason: QuestionProblem | 'daily-limit' | 'cap-reached' }
  | { event: 'model-failed'; reason: 'timeout' | 'error' | 'unfinished'; error?: string }
  | { event: 'citation-dropped'; citation: DroppedCitation }
  | { event: 'event-invalid'; type: string }
  | { event: 'model-call'; usage: TokenUsage; cost: number; stopReason: string | null };

/** What the gateway runs with. */
export interface Coach {
  model: CoachModel;
  store: CoachStore;
  modelSettings: ModelSettings;
  prices: PriceTable;
  /** How long the gateway waits for the model's next event (SWR-AI-008). */
  timeoutMs: number;
  log(entry: CoachLogEntry): void;
}

/** How long the gateway waits for the model before the coach is unavailable (SWR-AI-008). */
export const modelTimeoutMs = 10_000;

/** One coach question of a signed-in learner. */
export interface CoachInput {
  /** Only for the counts. It never goes to the model (SWR-AI-022). */
  learnerId: string;
  question: CoachQuestion;
  /** The release that the question names, or undefined when the gateway has none. */
  release: ContentRelease | undefined;
  /** The earlier turns of the same conversation. */
  earlierTurns: readonly CoachTurn[];
  limits: CoachLimits;
  /** When the question arrived. */
  at: Date;
}

/** How a coach question ended, so that the API can store an answered turn. */
export type CoachOutcome =
  | { result: 'answered'; answer: string; provisionIds: string[] }
  | { result: 'refused' | 'unavailable' | 'declined' };

/** Stop reasons after which the answer is complete. */
const complete = new Set<string>(['end_turn', 'max_tokens', 'stop_sequence']);

class ModelTimeout extends Error {
  override name = 'ModelTimeout';
}

/**
 * Answers a coach question with a stream of events for the app
 * (SWR-AI-006):
 *
 * 1. A question that fails the check gets the error `invalid-question`
 *    (SWR-AI-001).
 * 2. When the month's cost has reached the cap, the gateway makes no model
 *    call and returns `unavailable` (SWR-AI-012).
 * 3. The question is counted, and one more than the daily limit gets
 *    `daily-limit` (SWR-AI-009).
 * 4. The model answers from the grounded request. Its text and the
 *    provisions it cites go to the app as they arrive, each event checked
 *    against the event schema. An answer ends with `end`.
 * 5. When the model does not answer within 10 seconds, or fails, the
 *    question is not counted and the answer ends with `unavailable`
 *    (SWR-AI-008). When the model stops for safety reasons, it ends with
 *    `declined`.
 *
 * `end` and `error` carry the questions left today (SWR-AI-010). The cost
 * of every call is added to the month's total (SWR-AI-011), also when the
 * app stops reading early.
 */
export async function* askCoach(
  coach: Coach,
  input: CoachInput,
): AsyncGenerator<CoachEvent, CoachOutcome> {
  const { learnerId, limits, store } = { ...input, store: coach.store };
  const day = swedishDay(input.at);
  const month = swedishMonth(input.at);
  const left = (asked: number) => questionsLeft(asked, limits.dailyLimit);

  const check = checkCoachQuestion(input.release, input.question);
  if (!check.ok) {
    coach.log({ event: 'question-refused', reason: check.problem });
    const asked = await store.questionsAsked(learnerId, day);
    yield* checked(coach, { type: 'error', error: 'invalid-question', questionsLeft: left(asked) });
    return { result: 'refused' };
  }
  if (capReached(await store.monthCost(month), limits.monthlyCap)) {
    coach.log({ event: 'question-refused', reason: 'cap-reached' });
    const asked = await store.questionsAsked(learnerId, day);
    yield* checked(coach, { type: 'error', error: 'unavailable', questionsLeft: left(asked) });
    return { result: 'unavailable' };
  }
  const count = await store.countQuestion(learnerId, day, limits.dailyLimit);
  if (count === undefined) {
    coach.log({ event: 'question-refused', reason: 'daily-limit' });
    yield* checked(coach, { type: 'error', error: 'daily-limit', questionsLeft: 0 });
    return { result: 'refused' };
  }

  const controller = new AbortController();
  let reader: AnswerReader | undefined;
  let accounted = false;
  const account = async () => {
    if (accounted || reader === undefined) return;
    accounted = true;
    for (const citation of reader.droppedCitations)
      coach.log({ event: 'citation-dropped', citation });
    const cost = callCost(reader.usage, coach.prices);
    coach.log({ event: 'model-call', usage: reader.usage, cost, stopReason: reader.stopReason });
    if (cost > 0) await store.addCost(month, cost);
  };

  let answer = '';
  const provisionIds: string[] = [];
  let failed = false;
  try {
    try {
      const request = modelRequest(
        coach.modelSettings,
        check.release,
        check.question,
        input.question,
        input.earlierTurns,
      );
      reader = answerReader(request.documents);
      const stream = await within(
        coach.model.stream(request.params, controller.signal),
        coach.timeoutMs,
      );
      const iterator = stream[Symbol.asyncIterator]();
      for (;;) {
        const next = await within(iterator.next(), coach.timeoutMs);
        if (next.done === true) break;
        for (const part of reader.read(next.value)) {
          for (const event of checked(coach, part)) {
            if (event.type === 'text') answer += event.text;
            if (event.type === 'source') provisionIds.push(event.provisionId);
            yield event;
          }
        }
      }
    } catch (error) {
      failed = true;
      coach.log(
        error instanceof ModelTimeout
          ? { event: 'model-failed', reason: 'timeout' }
          : { event: 'model-failed', reason: 'error', error: errorName(error) },
      );
    } finally {
      controller.abort();
    }

    const stopReason = reader?.stopReason ?? null;
    if (
      !failed &&
      (stopReason === null || (stopReason !== 'refusal' && !complete.has(stopReason)))
    ) {
      failed = true;
      coach.log({ event: 'model-failed', reason: 'unfinished' });
    }
    await account();
    if (failed) {
      await store.uncountQuestion(learnerId, day);
      yield* checked(coach, {
        type: 'error',
        error: 'unavailable',
        questionsLeft: left(count - 1),
      });
      return { result: 'unavailable' };
    }
    if (stopReason === 'refusal') {
      yield* checked(coach, { type: 'error', error: 'declined', questionsLeft: left(count) });
      return { result: 'declined' };
    }
    yield* checked(coach, { type: 'end', questionsLeft: left(count) });
    return { result: 'answered', answer, provisionIds };
  } finally {
    // Also when the app stops reading before the answer ends.
    controller.abort();
    await account();
  }
}

/** The event if it matches the event schema, which every event that the gateway sends must (SWR-AI-006). */
function* checked(coach: Coach, event: CoachEvent): Generator<CoachEvent> {
  const result = coachEventSchema.safeParse(event);
  if (result.success) {
    yield result.data;
  } else {
    coach.log({ event: 'event-invalid', type: event.type });
  }
}

/** Waits for a promise for at most the given time. */
async function within<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: NodeJS.Timeout | undefined;
  const timeout = new Promise<never>((_resolve, reject) => {
    timer = setTimeout(() => {
      reject(new ModelTimeout());
    }, ms);
  });
  try {
    return await Promise.race([promise, timeout]);
  } finally {
    clearTimeout(timer);
  }
}

/** The name of an error for the log. Its message may quote the request, so it stays out. */
function errorName(error: unknown): string {
  if (!(error instanceof Error)) return 'unknown';
  const status: unknown = Reflect.get(error, 'status');
  return typeof status === 'number' ? `${error.name} ${String(status)}` : error.name;
}
