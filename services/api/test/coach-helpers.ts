// What the coach tests share: a model that replays recorded answers, a
// learner with access to the test package, and a coach question sent as
// the app sends it.
import {
  pilotModel,
  type CoachEvent,
  type CoachModel,
  type CoachQuestion,
  type PriceTable,
} from '@teoriproffs/coach';
import { citedAnswer, messageStart, testRelease } from '@teoriproffs/coach/testing';
import { eq } from 'drizzle-orm';

import { schema, type CoachOptions } from '../src/index.ts';
import { invite, signedIn, type TestApi } from './harness.ts';

type ModelParams = Parameters<CoachModel['stream']>[0];
export type ModelEvent = ReturnType<typeof citedAnswer>[number];

/** A dollar per million tokens of each kind, so that a call costs its tokens in millionths of a dollar. */
const testPrices: PriceTable = {
  standard: { input: 1, output: 1, cacheWrite5m: 1, cacheWrite1h: 1, cacheRead: 1 },
};

/** The business owner's address in the tests. */
export const ownerEmail = 'owner@teoriproffs.example';

/** The answer that the recordings give to every question. */
export const answerText = 'Answer A is right, because test rule 1.1 says so.';

/** The cited answer, with token counts that cost the given sum at the test prices. */
export function answerCosting(dollars: number): ModelEvent[] {
  const [, ...rest] = citedAnswer();
  return [
    messageStart({
      // The answer's 60 output tokens make up the rest.
      input_tokens: Math.round(dollars * 1_000_000) - 60,
      cache_creation_input_tokens: 0,
      cache_read_input_tokens: 0,
      cache_creation: { ephemeral_5m_input_tokens: 0, ephemeral_1h_input_tokens: 0 },
    }),
    ...rest,
  ];
}

/** A model that replays the given answers in turn, and the cited answer after them. */
export function replay(...answers: ModelEvent[][]) {
  const requests: ModelParams[] = [];
  const model: CoachModel = {
    stream(params) {
      requests.push(params);
      const events = answers.shift() ?? citedAnswer();
      return Promise.resolve(
        (async function* () {
          for (const event of events) {
            await Promise.resolve();
            yield event;
          }
        })(),
      );
    },
  };
  return { model, requests };
}

/** The coach of the test API, with release 1 of the test package. */
export function testCoach(model: CoachModel): CoachOptions {
  const release = testRelease(1);
  return {
    model,
    modelSettings: pilotModel,
    prices: testPrices,
    releases: (packageId, number) => (packageId === 'test' && number === 1 ? release : undefined),
    ownerEmail,
  };
}

/** Signs in an invited learner with access to the test package, and returns the session token and the account ID. */
export async function learner(
  api: TestApi,
  email = 'learner@teoriproffs.example',
): Promise<{ token: string; userId: string }> {
  await invite(api, email);
  const token = await signedIn(api, email);
  const [user] = await api.db.select().from(schema.users).where(eq(schema.users.email, email));
  if (user === undefined) throw new Error(`${email} has no account.`);
  await api.db.insert(schema.entitlements).values({
    userId: user.id,
    package: 'test',
    source: 'invitation',
    startsAt: new Date(),
    endsOn: '2099-12-31',
    createdAt: new Date(),
  });
  return { token, userId: user.id };
}

/** Sends a coach question as the app does, and reads the answer's events line by line. */
export async function ask(
  api: TestApi,
  token: string | undefined,
  text = 'Why is A right?',
  question: Partial<CoachQuestion> = {},
) {
  const headers: Record<string, string> = { 'content-type': 'application/json' };
  if (token !== undefined) headers.authorization = `Bearer ${token}`;
  const response = await api.app.request('/api/coach', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      packageId: 'test',
      release: 1,
      questionId: 'test-q-1-01',
      language: 'en',
      text,
      ...question,
    }),
  });
  const lines = (await response.text()).split('\n').filter((line) => line !== '');
  return { response, events: lines.map((line) => JSON.parse(line) as CoachEvent) };
}

/** The events of the cited answer, ending with the questions left. */
export function citedEvents(questionsLeft: number): CoachEvent[] {
  return [
    { type: 'text', text: 'Answer A is right, ' },
    { type: 'source', provisionId: 'testforordningen-1-1' },
    { type: 'text', text: 'because test rule 1.1 says so.' },
    { type: 'end', questionsLeft },
  ];
}
