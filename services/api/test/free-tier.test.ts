// The free tier without an account (WP-086, D-134): the API serves the free
// tier of each package without sign-in, and of the answers that a device
// made before it signed in, only those to free-tier questions join the
// account.
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { testRelease } from '@teoriproffs/coach/testing';
import {
  formatSourceReference,
  type ContentRelease,
  type FreeTier,
} from '@teoriproffs/content-schema';
import { eq } from 'drizzle-orm';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  contentReleases,
  readReleases,
  schema,
  type FreeTierContent,
  type SyncResponse,
} from '../src/index.ts';

import { invite, signedIn, testApi, type TestApi } from './harness.ts';

// 10:00 in Stockholm on 10 February 2027.
const now = new Date('2027-02-10T09:00:00Z');
const first = testRelease(1);
const firstTier = freeTierOf(first);

/**
 * Release 2 of the test package, whose free practice questions differ from
 * release 1: question 2 of test area 2 is no longer free, and question 30 of
 * test area 1 is.
 */
const second = withFreeTier(testRelease(2), {
  ...firstTier,
  practiceQuestions: firstTier.practiceQuestions.map((id) =>
    id === 'test-q-2-02' ? 'test-q-1-30' : id,
  ),
});

function freeTierOf(release: ContentRelease): FreeTier {
  const { freeTier } = release.package;
  if (freeTier === undefined) throw new Error('The test release has no free tier.');
  return freeTier;
}

function withFreeTier(release: ContentRelease, freeTier: FreeTier | undefined): ContentRelease {
  const definition: ContentRelease['package'] = { ...release.package };
  delete definition.freeTier;
  return { ...release, package: freeTier === undefined ? definition : { ...definition, freeTier } };
}

let api: TestApi;

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'], now });
  api = await testApi({ releases: [first, second] });
});

afterEach(async () => {
  vi.useRealTimers();
  await api.close();
});

describe('the free tier without sign-in (SWR-API-062)', () => {
  it('TC-API-060 serves the free tier of the newest release without a session, with no other question, and refuses the coach', async () => {
    const response = await api.app.request('/api/packages/test/free-tier');
    expect(response.status).toBe(200);
    const served = (await response.json()) as FreeTierContent;
    const freeTier = freeTierOf(second);
    expect(served).toMatchObject({
      package: 'test',
      release: 2,
      testAreas: second.package.testAreas,
      examFormat: freeTier.examFormat,
    });
    expect(served.examFormat).toMatchObject({ questions: 10, passMark: 8, timeLimitMinutes: 7 });
    expect(served.practiceQuestions.map(({ id }) => id)).toEqual(freeTier.practiceQuestions);
    expect(served.examQuestions.map(({ id }) => id)).toEqual(freeTier.examQuestions);
    // The questions come whole, with their options and explanations.
    const released = new Map(second.questions.map((question) => [question.id, question]));
    for (const question of [...served.practiceQuestions, ...served.examQuestions]) {
      expect(question).toEqual(released.get(question.id));
    }
    // Only the wording of the provisions that the free questions cite.
    const cited = new Set(
      [...served.practiceQuestions, ...served.examQuestions].flatMap(({ sources }) =>
        sources.map(formatSourceReference),
      ),
    );
    expect(new Set(served.provisions.map(formatSourceReference))).toEqual(cited);
    expect(served.provisions.length).toBeLessThan(second.provisions.length);

    // No other content of the package comes without an account: the coach needs one (D-134).
    const coach = await api.app.request('/api/coach', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        packageId: 'test',
        release: 2,
        questionId: freeTier.practiceQuestions[0],
        language: 'sv',
        text: 'Varför?',
      }),
    });
    expect(coach.status).toBe(401);
  });

  it('answers 404 for a package that the API does not hold, or whose newest release has no free tier', async () => {
    const other = withFreeTier(
      { ...testRelease(1), package: { ...first.package, id: 'other' } },
      undefined,
    );
    const withOther = await testApi({ releases: [first, other] });
    try {
      for (const id of ['se-b', 'other']) {
        const response = await withOther.app.request(`/api/packages/${id}/free-tier`);
        expect(response.status).toBe(404);
        expect(await response.json()).toEqual({ error: 'The package has no free tier.' });
      }
    } finally {
      await withOther.close();
    }
  });
});

describe('answers made without an account (SWR-API-063, SWR-API-105)', () => {
  /** An answer to the test package, with an ID that sorts by `n`. */
  function answer(
    n: number,
    questionId: string,
    options: { release?: number; withoutAccount?: boolean } = {},
  ) {
    return {
      id: `0190b000-0000-7000-8000-${n.toString(16).padStart(12, '0')}`,
      package: 'test',
      questionId,
      questionVersion: 1,
      release: options.release ?? 1,
      answer: 'a',
      correct: true,
      sessionId: 'free-session',
      answeredAt: now.getTime() - (20 - n) * 60_000,
      ...(options.withoutAccount === undefined ? {} : { withoutAccount: options.withoutAccount }),
    };
  }

  async function synced(token: string, body: unknown): Promise<SyncResponse> {
    const response = await api.app.request('/api/sync', {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
      body: JSON.stringify(body),
    });
    expect(response.status).toBe(200);
    return (await response.json()) as SyncResponse;
  }

  it('TC-API-061 adds only the answers to free-tier questions, once, and gives them to a second device', async () => {
    await invite(api, 'tester@example.org', { accessEndsOn: '2027-06-30' });
    const phone = await signedIn(api, 'tester@example.org');
    const tablet = await signedIn(api, 'tester@example.org');
    const withoutAccount = { withoutAccount: true };
    const practice = answer(1, 'test-q-2-02', withoutAccount);
    const exam = answer(2, 'test-q-2-01', withoutAccount);
    const locked = answer(3, 'test-q-1-01', withoutAccount);
    // In release 2, question 2 of test area 2 is no longer free, and question 30 of test area 1 is.
    const lockedInItsRelease = answer(4, 'test-q-2-02', { release: 2, ...withoutAccount });
    const freeInItsRelease = answer(5, 'test-q-1-30', { release: 2, ...withoutAccount });
    // A release that the API does not hold yet: the answer waits.
    const unknownRelease = answer(6, 'test-q-2-02', { release: 9, ...withoutAccount });
    // Made after sign-in, so the free tier does not apply.
    const signedInAnswer = answer(7, 'test-q-1-02');
    const uploads = [
      practice,
      exam,
      locked,
      lockedInItsRelease,
      freeInItsRelease,
      unknownRelease,
      signedInAnswer,
    ];
    const joined = [practice.id, exam.id, freeInItsRelease.id, signedInAnswer.id];
    const refused = [locked.id, lockedInItsRelease.id];

    const firstSync = await synced(phone, { cursor: null, events: uploads });
    expect(firstSync.confirmed).toEqual(joined);
    expect(firstSync.refused).toEqual(refused);

    // Sent again, as after a lost answer: nothing joins twice.
    const again = await synced(phone, { cursor: firstSync.cursor, events: uploads });
    expect(again.confirmed).toEqual(joined);
    expect(again.refused).toEqual(refused);
    expect(again.events).toEqual([]);
    const [account] = await api.db
      .select({ id: schema.users.id })
      .from(schema.users)
      .where(eq(schema.users.email, 'tester@example.org'));
    const stored = await api.db
      .select({ id: schema.answerEvents.id })
      .from(schema.answerEvents)
      .where(eq(schema.answerEvents.userId, account?.id ?? ''));
    expect(stored.map(({ id }) => id).sort()).toEqual([...joined].sort());

    // The second device gets them, without the mark of the device.
    const restore = await synced(tablet, { cursor: null, events: [] });
    expect(restore.events.map(({ id }) => id)).toEqual(joined);
    expect(restore.events[0]).not.toHaveProperty('withoutAccount');
  });
});

describe('the content releases of the API (WP-086)', () => {
  const folders: string[] = [];
  afterEach(() => {
    for (const folder of folders.splice(0)) rmSync(folder, { recursive: true, force: true });
  });

  /** A folder of release archives, as `pnpm content:release` writes them. */
  function archiveFolder(files: Record<string, unknown>): string {
    const folder = mkdtempSync(path.join(tmpdir(), 'teoriproffs-releases-'));
    folders.push(folder);
    for (const [file, content] of Object.entries(files)) {
      mkdirSync(path.dirname(path.join(folder, file)), { recursive: true });
      writeFileSync(path.join(folder, file), JSON.stringify(content));
    }
    return folder;
  }

  it('reads every release in a folder of archives, and leaves out those in an older format', () => {
    const folder = archiveFolder({
      'test/1/release.json': first,
      'test/2/release.json': second,
      'test/0/release.json': { ...first, format: 2, number: 0 },
      'other/notes.txt': 'not a release',
    });
    const releases = contentReleases(readReleases(folder));
    expect(releases.latest('test')?.number).toBe(2);
    expect(releases.release('test', 1)?.package.freeTier).toEqual(firstTier);
    expect(releases.release('test', 0)).toBeUndefined();
    expect(releases.latest('se-b')).toBeUndefined();
  });

  it('refuses a release that does not parse, and the same release twice', () => {
    const broken = archiveFolder({ 'test/1/release.json': { ...first, questions: [{ id: 'q' }] } });
    expect(() => readReleases(broken)).toThrow(
      /release\.json is not a release that the API can read/,
    );
    expect(() => contentReleases([first, first])).toThrow(
      'Release 1 of package test appears twice.',
    );
  });
});
