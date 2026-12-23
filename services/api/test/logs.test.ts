// What the API writes to its log while learners sign in and ask the coach.
// The identity numbers of eID (EP-015) and the payment data of Mollie
// (WP-028) join this test with the functions that handle them.
import { inspect } from 'node:util';

import type { CoachModel } from '@teoriproffs/coach';
import { citedAnswer } from '@teoriproffs/coach/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ask, learner, replay, testCoach } from './coach-helpers.ts';
import { requestCode, signIn, testApi, type TestApi } from './harness.ts';

let api: TestApi;

afterEach(async () => {
  vi.restoreAllMocks();
  await api.close();
});

/** Everything that the API writes to the console, which the hosting collects as its log. */
function captureLog(): string[] {
  const lines: string[] = [];
  for (const method of ['log', 'info', 'warn', 'error', 'debug'] as const) {
    vi.spyOn(console, method).mockImplementation((...args: unknown[]) => {
      lines.push(
        args.map((arg) => (typeof arg === 'string' ? arg : inspect(arg, { depth: 8 }))).join(' '),
      );
    });
  }
  return lines;
}

describe('logs without sensitive data (SWR-API-091, SWR-AI-025)', () => {
  it('TC-API-048 logs no sign-in code, session token or coach text', async () => {
    const lines = captureLog();
    const question = 'Hemlig fråga 7391 om varför A gäller';
    const secretAnswer = 'Answer A is right, because test rule 1.1 says so.';
    const failingQuestion = 'Hemlig fråga 8402 som modellen inte svarar på';
    const { model: replayed } = replay(citedAnswer());
    let calls = 0;
    const model: CoachModel = {
      stream(params, signal) {
        calls += 1;
        // A provider's error may quote the request.
        if (calls === 2) throw new Error(`Bad request: ${JSON.stringify(params.messages)}`);
        return replayed.stream(params, signal);
      },
    };
    api = await testApi({ coach: testCoach(model) });
    const email = 'learner@teoriproffs.example';
    const { token } = await learner(api, email);
    // A wrong code and a second code, as a learner may send them.
    await requestCode(api, email);
    await signIn(api, email, '000000');
    const codes = api.mailbox.flatMap((sent) => /\b(\d{6})\b/.exec(sent.text)?.[1] ?? []);

    const answered = await ask(api, token, question);
    const failed = await ask(api, token, failingQuestion);
    await api.app.request('/api/auth/sign-out', {
      method: 'POST',
      headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
      body: '{}',
    });

    expect(answered.events.at(-1)).toMatchObject({ type: 'end' });
    expect(failed.events.at(-1)).toMatchObject({ type: 'error', error: 'unavailable' });
    const log = lines.join('\n');
    // The log has the entries that it should.
    expect(log).toContain('"event":"coach.model-call"');
    expect(log).toContain('"event":"coach.model-failed"');
    expect(codes.length).toBeGreaterThanOrEqual(2);
    for (const secret of [...codes, token, question, failingQuestion, secretAnswer, 'Hemlig']) {
      expect(log).not.toContain(secret);
    }
  });
});
