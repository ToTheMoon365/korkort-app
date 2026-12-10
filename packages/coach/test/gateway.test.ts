import type {
  MessageCreateParamsStreaming,
  RawMessageStreamEvent,
} from '@anthropic-ai/sdk/resources/messages';
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  askCoach,
  callCost,
  modelTimeoutMs,
  pilotModel,
  removedDetail,
  type Coach,
  type CoachEvent,
  type CoachInput,
  type CoachLogEntry,
  type CoachModel,
  type CoachOutcome,
  type CoachStore,
  type PriceTable,
} from '../src/index.ts';

import { testRelease } from './releases.ts';
import {
  blockStop,
  citation,
  citedAnswer,
  messageDelta,
  messageStart,
  messageStop,
  textDelta,
  textStart,
} from './streams.ts';

const release = testRelease();

/** One dollar per million tokens of each kind, so that costs are easy to follow. */
const prices: PriceTable = {
  standard: { input: 1, output: 1, cacheWrite5m: 1, cacheWrite1h: 1, cacheRead: 1 },
};

/** The counts of the gateway in memory. */
function memoryStore() {
  const counts = new Map<string, number>();
  const costs = new Map<string, number>();
  const key = (learnerId: string, day: string) => `${learnerId} ${day}`;
  const store: CoachStore = {
    questionsAsked: (learnerId, day) => Promise.resolve(counts.get(key(learnerId, day)) ?? 0),
    countQuestion(learnerId, day, dailyLimit) {
      const asked = counts.get(key(learnerId, day)) ?? 0;
      if (asked >= dailyLimit) return Promise.resolve(undefined);
      counts.set(key(learnerId, day), asked + 1);
      return Promise.resolve(asked + 1);
    },
    uncountQuestion(learnerId, day) {
      counts.set(key(learnerId, day), (counts.get(key(learnerId, day)) ?? 0) - 1);
      return Promise.resolve();
    },
    monthCost: (month) => Promise.resolve(costs.get(month) ?? 0),
    addCost(month, dollars) {
      costs.set(month, (costs.get(month) ?? 0) + dollars);
      return Promise.resolve();
    },
  };
  return { store, costs };
}

async function* replayed(events: readonly RawMessageStreamEvent[]) {
  for (const event of events) {
    await Promise.resolve();
    yield event;
  }
}

/** A model that replays the given answers in turn, and the cited answer after them. */
function replay(...answers: RawMessageStreamEvent[][]) {
  const requests: MessageCreateParamsStreaming[] = [];
  const signals: AbortSignal[] = [];
  const model: CoachModel = {
    stream(params, signal) {
      requests.push(params);
      signals.push(signal);
      return Promise.resolve(replayed(answers.shift() ?? citedAnswer()));
    },
  };
  return { model, requests, signals };
}

/** A stream that the test feeds event by event, as a model sends them while it writes. */
function liveStream() {
  const queue: RawMessageStreamEvent[] = [];
  let ended = false;
  let wake: () => void = () => undefined;
  return {
    send(...events: RawMessageStreamEvent[]) {
      queue.push(...events);
      wake();
    },
    end() {
      ended = true;
      wake();
    },
    async *events() {
      for (;;) {
        const event = queue.shift();
        if (event !== undefined) {
          yield event;
        } else if (ended) {
          return;
        } else {
          await new Promise<void>((resolve) => {
            wake = resolve;
          });
        }
      }
    },
  };
}

function setUp(model: CoachModel = replay().model) {
  const { store, costs } = memoryStore();
  const log: CoachLogEntry[] = [];
  const coach: Coach = {
    model,
    store,
    modelSettings: pilotModel,
    prices,
    timeoutMs: modelTimeoutMs,
    log: (entry) => log.push(entry),
  };
  return { coach, costs, log };
}

function input(changes: Partial<CoachInput> = {}): CoachInput {
  return {
    learnerId: 'learner-0193b2c4',
    question: {
      packageId: 'test',
      release: 1,
      questionId: 'test-q-1-01',
      language: 'en',
      text: 'Why is A right?',
    },
    release,
    earlierTurns: [],
    limits: { dailyLimit: 20, monthlyCap: 36 },
    at: new Date('2026-12-10T12:00:00Z'),
    ...changes,
  };
}

async function ask(coach: Coach, question: CoachInput = input()) {
  const generator = askCoach(coach, question);
  const events: CoachEvent[] = [];
  for (;;) {
    const next = await generator.next();
    if (next.done === true) return { events, outcome: next.value };
    events.push(next.value);
  }
}

const theCitedAnswer: CoachEvent[] = [
  { type: 'text', text: 'Answer A is right, ' },
  { type: 'source', provisionId: 'testforordningen-1-1' },
  { type: 'text', text: 'because test rule 1.1 says so.' },
];

afterEach(() => {
  vi.useRealTimers();
});

describe('the gateway (SWR-AI-006)', () => {
  it('streams the answer with its sources and ends with the questions left', async () => {
    const { coach, costs, log } = setUp();
    const { events, outcome } = await ask(coach);
    expect(events).toEqual([...theCitedAnswer, { type: 'end', questionsLeft: 19 }]);
    expect(outcome).toEqual<CoachOutcome>({
      result: 'answered',
      answer: 'Answer A is right, because test rule 1.1 says so.',
      provisionIds: ['testforordningen-1-1'],
    });
    const usage = { input: 40, cacheWrite5m: 1800, cacheWrite1h: 0, cacheRead: 0, output: 60 };
    expect(costs.get('2026-12')).toBe(callCost(usage, prices));
    expect(log).toEqual([{ event: 'model-call', usage, cost: 1900 / 1e6, stopReason: 'end_turn' }]);
  });

  it('TC-AI-001 refuses a question that fails the check, without a model call', async () => {
    const { model, requests } = replay();
    const { coach, log } = setUp(model);
    const tooLong = input();
    tooLong.question.text = 'x'.repeat(501);
    expect((await ask(coach, tooLong)).events).toEqual([
      { type: 'error', error: 'invalid-question', questionsLeft: 20 },
    ]);
    const unknown = input();
    unknown.question.questionId = 'test-q-9-99';
    expect((await ask(coach, unknown)).events).toEqual([
      { type: 'error', error: 'invalid-question', questionsLeft: 20 },
    ]);
    expect(requests).toEqual([]);
    expect(log).toEqual([
      { event: 'question-refused', reason: 'too-long' },
      { event: 'question-refused', reason: 'unknown-question' },
    ]);
  });

  it('TC-AI-003 sends a cited provision as its ID, and drops and logs a citation of a document it did not send', async () => {
    const { model } = replay([
      messageStart(),
      textStart(0),
      citation(0, 3, 'Detta är den påhittade lydelsen av 1 kap. 1 §'),
      textDelta(0, 'Test rule 1.1 says so.'),
      blockStop(0),
      textStart(1),
      citation(1, 9, 'A passage that the gateway never sent'),
      textDelta(1, ' And something else.'),
      blockStop(1),
      messageDelta('end_turn', 20),
      messageStop,
    ]);
    const { coach, log } = setUp(model);
    const { events } = await ask(coach);
    expect(events).toEqual([
      { type: 'source', provisionId: 'testforordningen-1-1' },
      { type: 'text', text: 'Test rule 1.1 says so.' },
      { type: 'text', text: ' And something else.' },
      { type: 'end', questionsLeft: 19 },
    ]);
    expect(log).toContainEqual({
      event: 'citation-dropped',
      citation: { type: 'char_location', documentIndex: 9 },
    });
  });

  it('TC-AI-006 sends valid events as they arrive, and stops a malformed one at the schema check', async () => {
    const model = liveStream();
    const { coach, log } = setUp({ stream: () => Promise.resolve(model.events()) });
    const generator = askCoach(coach, input());

    model.send(messageStart(), textStart(0), textDelta(0, 'First part.'));
    // The first part reaches the app before the model has sent anything more.
    expect((await generator.next()).value).toEqual({ type: 'text', text: 'First part.' });

    const second = generator.next();
    // Malformed: the text of a text delta is not a string.
    model.send(textDelta(0, 42 as unknown as string), textDelta(0, ' Second part.'));
    expect((await second).value).toEqual({ type: 'text', text: ' Second part.' });

    model.send(blockStop(0), messageDelta('end_turn', 10), messageStop);
    model.end();
    expect((await generator.next()).value).toEqual({ type: 'end', questionsLeft: 19 });
    expect(log).toContainEqual({ event: 'event-invalid', type: 'text' });
  });

  it('ends an answer that the model stops for safety reasons with declined, and counts the question', async () => {
    const { model } = replay([
      messageStart(),
      textStart(0),
      textDelta(0, 'Well, '),
      blockStop(0),
      messageDelta('refusal', 3),
      messageStop,
    ]);
    const { coach } = setUp(model);
    const { events, outcome } = await ask(coach);
    expect(events).toEqual([
      { type: 'text', text: 'Well, ' },
      { type: 'error', error: 'declined', questionsLeft: 19 },
    ]);
    expect(outcome).toEqual({ result: 'declined' });
  });

  it('adds the cost of the call even when the app stops reading early', async () => {
    const { model, signals } = replay();
    const { coach, costs } = setUp(model);
    const generator = askCoach(coach, input());
    await generator.next();
    await generator.return({ result: 'unavailable' });
    expect(signals[0]?.aborted).toBe(true);
    expect(costs.get('2026-12')).toBe(1841 / 1e6);
  });
});

describe('the coach unavailable (SWR-AI-008)', () => {
  /** Settles a promise in the background and tells whether it has. */
  function track<T>(promise: Promise<T>) {
    const state = { settled: false };
    void promise.then(() => {
      state.settled = true;
    });
    return state;
  }

  it('TC-AI-008 returns unavailable when the model does not answer within 10 seconds', async () => {
    vi.useFakeTimers();
    const signals: AbortSignal[] = [];
    const silent: CoachModel = {
      stream(_params, signal) {
        signals.push(signal);
        return new Promise(() => undefined);
      },
    };
    const { coach, log } = setUp(silent);
    const generator = askCoach(coach, input());
    const next = generator.next();
    const state = track(next);
    await vi.advanceTimersByTimeAsync(modelTimeoutMs - 1);
    expect(state.settled).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    expect((await next).value).toEqual({ type: 'error', error: 'unavailable', questionsLeft: 20 });
    expect((await generator.next()).value).toEqual({ result: 'unavailable' });
    expect(signals[0]?.aborted).toBe(true);
    expect(log).toContainEqual({ event: 'model-failed', reason: 'timeout' });
  });

  it('TC-AI-008 returns unavailable when the model stops sending for 10 seconds in the middle of an answer', async () => {
    vi.useFakeTimers();
    const stalling: CoachModel = {
      stream: () =>
        Promise.resolve(
          (async function* () {
            yield messageStart();
            yield textStart(0);
            yield textDelta(0, 'Answer A is');
            await new Promise(() => undefined);
          })(),
        ),
    };
    const { coach } = setUp(stalling);
    const generator = askCoach(coach, input());
    expect((await generator.next()).value).toEqual({ type: 'text', text: 'Answer A is' });
    const next = generator.next();
    await vi.advanceTimersByTimeAsync(modelTimeoutMs);
    expect((await next).value).toEqual({ type: 'error', error: 'unavailable', questionsLeft: 20 });
  });

  it('TC-AI-008 returns unavailable when Bedrock returns an error, and does not count the question', async () => {
    class ThrottlingException extends Error {
      override name = 'ThrottlingException';
      status = 429;
    }
    const failing: CoachModel = {
      stream: () => Promise.reject(new ThrottlingException('Too many requests')),
    };
    const { coach, log } = setUp(failing);
    const { events, outcome } = await ask(coach);
    expect(events).toEqual([{ type: 'error', error: 'unavailable', questionsLeft: 20 }]);
    expect(outcome).toEqual({ result: 'unavailable' });
    expect(log).toContainEqual({
      event: 'model-failed',
      reason: 'error',
      error: 'ThrottlingException 429',
    });
    // The question that got no answer is not counted.
    const invalid = input();
    invalid.question.text = '';
    expect((await ask(coach, invalid)).events).toEqual([
      { type: 'error', error: 'invalid-question', questionsLeft: 20 },
    ]);
  });

  it('TC-AI-008 returns unavailable without a model call when the cap is reached', async () => {
    const { model, requests } = replay();
    const { coach, costs } = setUp(model);
    costs.set('2026-12', 36);
    const { events } = await ask(coach);
    expect(events).toEqual([{ type: 'error', error: 'unavailable', questionsLeft: 20 }]);
    expect(requests).toEqual([]);
  });

  it('returns unavailable when the stream fails or ends before the answer is finished', async () => {
    const broken: CoachModel = {
      stream: () =>
        Promise.resolve(
          (async function* () {
            yield messageStart();
            yield textStart(0);
            yield textDelta(0, 'Answer');
            await Promise.resolve();
            throw new Error('The connection was reset.');
          })(),
        ),
    };
    const failed = await ask(setUp(broken).coach);
    expect(failed.events.at(-1)).toEqual({
      type: 'error',
      error: 'unavailable',
      questionsLeft: 20,
    });

    const { model } = replay([messageStart(), textStart(0), textDelta(0, 'Answer'), blockStop(0)]);
    const { coach, log } = setUp(model);
    const unfinished = await ask(coach);
    expect(unfinished.events.at(-1)).toEqual({
      type: 'error',
      error: 'unavailable',
      questionsLeft: 20,
    });
    expect(log).toContainEqual({ event: 'model-failed', reason: 'unfinished' });
  });
});

describe('the daily limit (SWR-AI-009, SWR-AI-010)', () => {
  it('TC-AI-009 refuses the fourth question of a day with a limit of 3, and counts again from midnight Swedish time', async () => {
    const { model, requests } = replay();
    const { coach } = setUp(model);
    const limits = { dailyLimit: 3, monthlyCap: 36 };
    const at = (instant: string) => input({ limits, at: new Date(instant) });
    const last = async (question: CoachInput) => (await ask(coach, question)).events.at(-1);

    // 23:00 to 23:59 on 14 January, in winter time.
    expect(await last(at('2027-01-14T22:00:00Z'))).toEqual({ type: 'end', questionsLeft: 2 });
    expect(await last(at('2027-01-14T22:10:00Z'))).toEqual({ type: 'end', questionsLeft: 1 });
    expect(await last(at('2027-01-14T22:20:00Z'))).toEqual({ type: 'end', questionsLeft: 0 });
    expect(await last(at('2027-01-14T22:59:59Z'))).toEqual({
      type: 'error',
      error: 'daily-limit',
      questionsLeft: 0,
    });
    expect(requests).toHaveLength(3);
    // Midnight in Sweden.
    expect(await last(at('2027-01-14T23:00:00Z'))).toEqual({ type: 'end', questionsLeft: 2 });
  });

  it('TC-AI-009 starts the count again at midnight Swedish time on the night when summer time starts', async () => {
    const { coach } = setUp();
    const limits = { dailyLimit: 3, monthlyCap: 36 };
    const at = (instant: string) => input({ limits, at: new Date(instant) });
    const last = async (question: CoachInput) => (await ask(coach, question)).events.at(-1);

    for (const instant of [
      '2027-03-27T22:00:00Z',
      '2027-03-27T22:20:00Z',
      '2027-03-27T22:40:00Z',
    ]) {
      await ask(coach, at(instant));
    }
    expect(await last(at('2027-03-27T22:59:59Z'))).toMatchObject({ error: 'daily-limit' });
    // 00:00 on 28 March. At 02:00 the clocks go to 03:00, and the day goes on.
    expect(await last(at('2027-03-27T23:00:00Z'))).toEqual({ type: 'end', questionsLeft: 2 });
    expect(await last(at('2027-03-28T01:30:00Z'))).toEqual({ type: 'end', questionsLeft: 1 });
    expect(await last(at('2027-03-28T21:59:59Z'))).toEqual({ type: 'end', questionsLeft: 0 });
    expect(await last(at('2027-03-28T22:00:00Z'))).toEqual({ type: 'end', questionsLeft: 2 });
  });
});

describe('the cost and the monthly cap (SWR-AI-011, SWR-AI-012)', () => {
  it('TC-AI-010 prices each call by the price table, stops at the cap and starts again after a raise and in the next month', async () => {
    const { model, requests } = replay();
    const { coach, costs } = setUp(model);
    // Each replayed answer costs 1,900 tokens at a dollar per million.
    const perCall = callCost(
      { input: 40, cacheWrite5m: 1800, cacheWrite1h: 0, cacheRead: 0, output: 60 },
      prices,
    );
    const capped = (monthlyCap: number, instant = '2026-12-10T12:00:00Z') =>
      input({ limits: { dailyLimit: 20, monthlyCap }, at: new Date(instant) });
    const cap = 2.5 * perCall;

    expect((await ask(coach, capped(cap))).outcome.result).toBe('answered');
    expect(costs.get('2026-12')).toBe(perCall);
    await ask(coach, capped(cap));
    await ask(coach, capped(cap));
    expect(costs.get('2026-12')).toBeCloseTo(3 * perCall, 12);
    expect(requests).toHaveLength(3);

    const refused = await ask(coach, capped(cap));
    expect(refused.events).toEqual([{ type: 'error', error: 'unavailable', questionsLeft: 17 }]);
    expect(requests).toHaveLength(3);

    expect((await ask(coach, capped(4 * perCall))).outcome.result).toBe('answered');
    expect(requests).toHaveLength(4);

    // In the next month in Swedish time, the total starts from zero.
    const nextMonth = await ask(coach, capped(cap, '2026-12-31T23:00:00Z'));
    expect(nextMonth.outcome.result).toBe('answered');
    expect(costs.get('2027-01')).toBe(perCall);
  });
});

describe('personal data (SWR-AI-022, SWR-AI-023)', () => {
  it('TC-AI-016 sends the model nothing about the account, and replaces the contact details in the question', async () => {
    const account = {
      id: 'learner-0193b2c4-5d6e-7f80-9a1b-2c3d4e5f6a7b',
      name: 'Amina Yusuf',
      email: 'amina.yusuf@example.se',
    };
    const { model, requests } = replay();
    const { coach } = setUp(model);
    const question = input({ learnerId: account.id });
    question.question.text =
      'Skicka svaret till kompis@example.com eller 070-123 45 67. Mitt personnummer är 20090412-1234.';
    await ask(coach, question);

    const sent = JSON.stringify(requests);
    for (const detail of [account.id, account.name, account.email]) {
      expect(sent).not.toContain(detail);
    }
    for (const detail of ['kompis@example.com', '070-123 45 67', '20090412-1234']) {
      expect(sent).not.toContain(detail);
    }
    expect(requests[0]?.messages.at(-1)?.content).toContainEqual({
      type: 'text',
      text: `Skicka svaret till ${removedDetail} eller ${removedDetail}. Mitt personnummer är ${removedDetail}.`,
    });
  });
});
