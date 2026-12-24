// The coach client against a stand-in for the API's coach route: how it
// reads the streamed answer and what it makes of failures (SWR-APP-037,
// SWR-APP-042).
import { describe, expect, it } from '@jest/globals';
import type { CoachQuestion } from '@teoriproffs/coach/protocol';

import { eventLines, streamedResponse, type CoachCall, type StreamPart } from '../test/coach';

import { askCoach, type CoachUpdate, type StreamFetch } from './client';

const question: CoachQuestion = {
  packageId: 'test',
  release: 1,
  questionId: 'test-q-1-01',
  language: 'ar',
  text: 'لماذا؟',
};

/** Asks with a fetch that answers with the status and the parts, and returns every update. */
async function ask(
  answer: { status: number; parts?: StreamPart[] } | 'offline',
  signal = new AbortController().signal,
) {
  const calls: CoachCall[] = [];
  const fetch: StreamFetch = (url, init) => {
    calls.push({ url, authorization: init.headers.authorization, body: JSON.parse(init.body) });
    if (answer === 'offline') return Promise.reject(new TypeError('Network request failed'));
    return Promise.resolve(streamedResponse(answer.status, answer.parts ?? []));
  };
  const updates: CoachUpdate[] = [];
  for await (const update of askCoach(
    fetch,
    'https://api.teoriproffs.test/',
    'token',
    question,
    signal,
  )) {
    updates.push(update);
  }
  return { calls, updates };
}

describe('the coach client (SWR-APP-035, SWR-APP-037)', () => {
  it('sends the question with the session and yields the events as they arrive', async () => {
    const lines = eventLines([
      { type: 'text', text: 'Därför att ' },
      { type: 'source', provisionId: 'testforordningen-1-1' },
      { type: 'text', text: 'högerregeln gäller.' },
      { type: 'end', questionsLeft: 19 },
    ]);
    // The parts split the lines anywhere, also inside an event.
    const parts = [lines.slice(0, 7), lines.slice(7, 60), lines.slice(60)].map((data) => ({
      data,
    }));

    const { calls, updates } = await ask({ status: 200, parts });

    expect(calls).toEqual([
      {
        url: 'https://api.teoriproffs.test/api/coach',
        authorization: 'Bearer token',
        body: question,
      },
    ]);
    expect(updates).toEqual([
      { type: 'text', text: 'Därför att ' },
      { type: 'source', provisionId: 'testforordningen-1-1' },
      { type: 'text', text: 'högerregeln gäller.' },
      { type: 'end', questionsLeft: 19 },
    ]);
  });

  it('decodes a character whose bytes arrive in two parts', async () => {
    const bytes = new TextEncoder().encode(
      eventLines([
        { type: 'text', text: 'سؤال' },
        { type: 'end', questionsLeft: 19 },
      ]),
    );
    // The first byte of the Arabic letter ends the first part.
    const split = bytes.indexOf(0xd8) + 1;

    const { updates } = await ask({
      status: 200,
      parts: [{ data: bytes.slice(0, split) }, { data: bytes.slice(split) }],
    });

    expect(updates).toEqual([
      { type: 'text', text: 'سؤال' },
      { type: 'end', questionsLeft: 19 },
    ]);
  });

  it("ends with the gateway's error and the questions left", async () => {
    const { updates } = await ask({
      status: 200,
      parts: [{ data: eventLines([{ type: 'error', error: 'daily-limit', questionsLeft: 0 }]) }],
    });

    expect(updates).toEqual([{ type: 'error', error: 'daily-limit', questionsLeft: 0 }]);
  });
});

describe('failures of the coach (SWR-APP-042)', () => {
  it.each([
    [401, 'signed-out'],
    [403, 'no-access'],
    [400, 'unavailable'],
    [502, 'unavailable'],
    [503, 'unavailable'],
  ] as const)('makes the HTTP status %i a failure: %s', async (status, failure) => {
    const { updates } = await ask({ status });

    expect(updates).toEqual([{ type: 'failure', failure }]);
  });

  it('makes no network a failure', async () => {
    const { updates } = await ask('offline');

    expect(updates).toEqual([{ type: 'failure', failure: 'unavailable' }]);
  });

  it('makes a stream that breaks off before the end a failure', async () => {
    const { updates } = await ask({
      status: 200,
      parts: [{ data: eventLines([{ type: 'text', text: 'Därför' }]) }],
    });

    expect(updates).toEqual([
      { type: 'text', text: 'Därför' },
      { type: 'failure', failure: 'unavailable' },
    ]);
  });

  it('makes a line that holds no known event a failure', async () => {
    const { updates } = await ask({
      status: 200,
      parts: [{ data: '{"type":"text","text":"Därför"}\n{"type":"surprise"}\n' }],
    });

    expect(updates).toEqual([
      { type: 'text', text: 'Därför' },
      { type: 'failure', failure: 'unavailable' },
    ]);
  });

  it('ends without a failure when the learner leaves', async () => {
    const leaving = new AbortController();
    leaving.abort();

    const { updates } = await ask('offline', leaving.signal);

    expect(updates).toEqual([]);
  });
});
