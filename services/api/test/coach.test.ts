import { eq } from 'drizzle-orm';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { deleteOldConversations, deleteOldQuestionCounts, schema } from '../src/index.ts';
import {
  answerCosting,
  answerText,
  ask,
  citedEvents,
  learner,
  ownerEmail,
  replay,
  testCoach,
} from './coach-helpers.ts';
import { adminRequest, staffSignedIn, testApi, type TestApi } from './harness.ts';

const day = 24 * 60 * 60 * 1000;

let api: TestApi;

/** Sets the API's clock; the database and the network keep the real one. */
function clockAt(instant: string) {
  vi.setSystemTime(new Date(instant));
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  clockAt('2027-03-10T12:00:00Z');
});

afterEach(async () => {
  vi.useRealTimers();
  await api.close();
});

async function setLimits(staffToken: string, limits: object) {
  const response = await adminRequest(api, staffToken, 'POST', '/coach/limits', limits);
  expect(response.status).toBe(200);
}

async function costView(staffToken: string) {
  const response = await adminRequest(api, staffToken, 'GET', '/coach');
  expect(response.status).toBe(200);
  return (await response.json()) as {
    month: string;
    cost: number;
    monthlyCap: number;
    shareUsed: number;
    dailyLimit: number;
  };
}

describe('the coach route', () => {
  it('streams the answer as one event per line and stores the answered question', async () => {
    const { model, requests } = replay();
    api = await testApi({ coach: testCoach(model), log: () => undefined });
    const { token, userId } = await learner(api);

    const { response, events } = await ask(api, token);

    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toContain('application/x-ndjson');
    expect(events).toEqual(citedEvents(19));
    expect(requests).toHaveLength(1);
    const conversations = await api.db
      .select()
      .from(schema.coachConversations)
      .where(eq(schema.coachConversations.userId, userId));
    expect(conversations).toMatchObject([{ package: 'test', questionId: 'test-q-1-01' }]);
    const turns = await api.db.select().from(schema.coachTurns);
    expect(turns).toMatchObject([{ question: 'Why is A right?', answer: answerText }]);
  });

  it('sends the earlier turns of the conversation about the same question with a follow-up question', async () => {
    const { model, requests } = replay();
    api = await testApi({ coach: testCoach(model), log: () => undefined });
    const { token } = await learner(api);

    await ask(api, token, 'Why is A right?');
    await ask(api, token, 'And why not B?');
    await ask(api, token, 'Why is that so?', { questionId: 'test-q-2-01' });

    const [, followUp, otherQuestion] = requests.map((request) => request.messages);
    expect(followUp).toMatchObject([
      { role: 'user' },
      { role: 'assistant', content: answerText },
      { role: 'user', content: 'And why not B?' },
    ]);
    expect(JSON.stringify(followUp?.[0])).toContain('Why is A right?');
    expect(otherQuestion).toHaveLength(1);
  });

  it('stores the question without the contact details that the model never got', async () => {
    const { model } = replay();
    api = await testApi({ coach: testCoach(model), log: () => undefined });
    const { token } = await learner(api);

    await ask(api, token, 'Write to anna.svensson@example.com why A is right');

    const [turn] = await api.db.select().from(schema.coachTurns);
    expect(turn?.question).toBe('Write to [removed] why A is right');
  });

  it('needs a session, a valid question, access to the package and the coach switched on', async () => {
    api = await testApi({ log: () => undefined });
    const { token } = await learner(api);

    expect((await ask(api, undefined)).response.status).toBe(401);
    expect((await ask(api, token, 'Why?', { language: 'xx' as 'en' })).response.status).toBe(400);
    expect((await ask(api, token, 'Why?', { packageId: 'se-am' })).response.status).toBe(403);
    const off = await ask(api, token);
    expect(off.response.status).toBe(503);
    expect(off.events).toEqual([{ error: 'The coach is not switched on.' }]);
  });
});

describe('the daily limit in the admin (SWR-AI-009, SWR-ADM-001)', () => {
  it('TC-AI-009 refuses the fourth question of a day with a limit of 3, and counts again from midnight Swedish time', async () => {
    const { model, requests } = replay();
    api = await testApi({ coach: testCoach(model), log: () => undefined });
    const staff = await staffSignedIn(api, 'owner@teoriproffs.example');
    const { token } = await learner(api);
    await setLimits(staff, { dailyLimit: 3 });

    // The evening before summer time starts, 23:30 Swedish time.
    clockAt('2027-03-27T22:30:00Z');
    const answers = [await ask(api, token), await ask(api, token), await ask(api, token)];
    expect(answers.map(({ events }) => events.at(-1))).toEqual([
      { type: 'end', questionsLeft: 2 },
      { type: 'end', questionsLeft: 1 },
      { type: 'end', questionsLeft: 0 },
    ]);
    expect((await ask(api, token)).events).toEqual([
      { type: 'error', error: 'daily-limit', questionsLeft: 0 },
    ]);
    expect(requests).toHaveLength(3);

    // Midnight Swedish time is 23:00 UTC in winter.
    clockAt('2027-03-27T23:00:30Z');
    expect((await ask(api, token)).events).toEqual(citedEvents(2));
    expect(requests).toHaveLength(4);
  });

  it('refuses a limit that is not a whole number from 0 to 1000', async () => {
    api = await testApi({ log: () => undefined });
    const staff = await staffSignedIn(api, 'owner@teoriproffs.example');

    for (const limits of [{ dailyLimit: -1 }, { dailyLimit: 2.5 }, { dailyLimit: 1001 }, {}]) {
      const response = await adminRequest(api, staff, 'POST', '/coach/limits', limits);
      expect(response.status).toBe(400);
    }
    expect((await costView(staff)).dailyLimit).toBe(20);
  });
});

describe('the cost and the monthly cap in the admin (SWR-AI-011, SWR-AI-012, SWR-ADM-002)', () => {
  it('TC-AI-010 prices each call by the price table, stops at the cap and starts again after a raise and in the next month', async () => {
    // Each call costs 30 cents at the test prices.
    const { model, requests } = replay(...Array.from({ length: 8 }, () => answerCosting(0.3)));
    api = await testApi({ coach: testCoach(model), log: () => undefined });
    const staff = await staffSignedIn(api, 'owner@teoriproffs.example');
    const { token } = await learner(api);
    // SEK 10 with VAT at SEK 10.30 a dollar is about 78 cents before VAT.
    await setLimits(staff, { monthlyCap: 0.78 });

    await ask(api, token);
    expect((await costView(staff)).cost).toBeCloseTo(0.3, 10);
    await ask(api, token);
    await ask(api, token);
    expect((await costView(staff)).cost).toBeCloseTo(0.9, 10);

    expect((await ask(api, token)).events).toEqual([
      { type: 'error', error: 'unavailable', questionsLeft: 17 },
    ]);
    expect(requests).toHaveLength(3);

    await setLimits(staff, { monthlyCap: 1.5 });
    expect((await ask(api, token)).events).toEqual(citedEvents(16));
    expect(requests).toHaveLength(4);
    expect((await costView(staff)).cost).toBeCloseTo(1.2, 10);

    await setLimits(staff, { monthlyCap: 1 });
    expect((await ask(api, token)).events.at(-1)).toMatchObject({ error: 'unavailable' });
    expect(requests).toHaveLength(4);

    // April starts at 22:00 UTC on 31 March, in summer time.
    clockAt('2027-03-31T22:00:30Z');
    expect((await ask(api, token)).events.at(-1)).toEqual({ type: 'end', questionsLeft: 19 });
    expect(requests).toHaveLength(5);
    expect(await costView(staff)).toMatchObject({ month: '2027-04', monthlyCap: 1 });
    expect((await costView(staff)).cost).toBeCloseTo(0.3, 10);
  });

  it('refuses a cap above what D-042 approves', async () => {
    api = await testApi({ log: () => undefined });
    const staff = await staffSignedIn(api, 'owner@teoriproffs.example');

    for (const limits of [{ monthlyCap: 0 }, { monthlyCap: 36.01 }, { monthlyCap: '10' }]) {
      const response = await adminRequest(api, staff, 'POST', '/coach/limits', limits);
      expect(response.status).toBe(400);
    }
    await setLimits(staff, { monthlyCap: 36 });
    expect((await costView(staff)).monthlyCap).toBe(36);
  });
});

describe('the cap warning and the cost view (SWR-AI-014, SWR-ADM-003)', () => {
  it('TC-AI-012 warns the business owner once when the month reaches 80% of the cap, also after a raise, and shows the cost', async () => {
    const { model } = replay(...Array.from({ length: 6 }, () => answerCosting(0.3)));
    api = await testApi({ coach: testCoach(model), log: () => undefined });
    const staff = await staffSignedIn(api, ownerEmail);
    const { token } = await learner(api);
    await setLimits(staff, { monthlyCap: 1 });
    const warnings = () => api.mailbox.filter((email) => email.to === ownerEmail).length;
    const codeEmails = warnings();

    await ask(api, token);
    await ask(api, token);
    expect(warnings()).toBe(codeEmails);

    await ask(api, token);
    expect(warnings()).toBe(codeEmails + 1);
    const warning = api.mailbox.at(-1);
    expect(warning?.subject).toBe('Teoriproffs: AI-kostnaden har nått 80 % av taket');
    expect(warning?.text).toContain('AI-kostnaden för 2027-03 är $0.90 av taket $1.00 (90 %)');
    expect(warning?.text).toContain('The AI cost of 2027-03 is $0.90 of the cap of $1.00 (90 %)');

    await setLimits(staff, { monthlyCap: 2 });
    await ask(api, token);
    await ask(api, token);
    await ask(api, token);
    expect(warnings()).toBe(codeEmails + 1);

    const view = await costView(staff);
    expect(view).toMatchObject({ month: '2027-03', monthlyCap: 2, dailyLimit: 20 });
    expect(view.cost).toBeCloseTo(1.8, 10);
    expect(view.shareUsed).toBeCloseTo(0.9, 10);
  });

  it('tries the warning again with the next call when the email fails', async () => {
    const { model } = replay(...Array.from({ length: 4 }, () => answerCosting(0.3)));
    api = await testApi({
      coach: testCoach(model),
      log: () => undefined,
      undeliverable: [ownerEmail],
    });
    const staff = await staffSignedIn(api, 'staff@teoriproffs.example');
    const { token } = await learner(api);
    await setLimits(staff, { monthlyCap: 1 });

    await ask(api, token);
    await ask(api, token);
    await ask(api, token);
    const [month] = await api.db.select().from(schema.coachMonths);
    expect(month?.warnedAt).toBeNull();
  });
});

describe('the retention of conversations (SWR-AI-024)', () => {
  it('TC-AI-017 deletes only the conversation whose last message is more than 90 days old', async () => {
    api = await testApi({ log: () => undefined });
    const { userId } = await learner(api);
    const now = new Date('2027-03-10T03:00:00Z');
    const stored = async (questionId: string, daysOld: number) => {
      const at = new Date(now.getTime() - daysOld * day);
      const [conversation] = await api.db
        .insert(schema.coachConversations)
        .values({ userId, package: 'test', questionId, lastMessageAt: at })
        .returning();
      if (conversation === undefined) throw new Error('No conversation.');
      await api.db.insert(schema.coachTurns).values({
        conversationId: conversation.id,
        question: 'Why?',
        answer: answerText,
        askedAt: at,
      });
    };
    await stored('test-q-1-01', 89);
    await stored('test-q-2-01', 91);

    expect(await deleteOldConversations(api.db, now)).toBe(1);

    const kept = await api.db.select().from(schema.coachConversations);
    expect(kept.map((conversation) => conversation.questionId)).toEqual(['test-q-1-01']);
    expect(await api.db.select().from(schema.coachTurns)).toHaveLength(1);
  });

  it('deletes the counts of questions of the days before today in Swedish time', async () => {
    api = await testApi({ log: () => undefined });
    const { userId } = await learner(api);
    await api.db.insert(schema.coachQuestionCounts).values([
      { userId, day: '2027-03-09', count: 4 },
      { userId, day: '2027-03-10', count: 2 },
    ]);

    // 00:30 on 10 March in Stockholm.
    expect(await deleteOldQuestionCounts(api.db, new Date('2027-03-09T23:30:00Z'))).toBe(1);

    expect(await api.db.select().from(schema.coachQuestionCounts)).toMatchObject([
      { day: '2027-03-10', count: 2 },
    ]);
  });
});
