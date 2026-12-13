// The daily product metrics (SWR-API-069) and their view in the admin
// (SWR-ADM-010). TC-API-038 loads 30 days of events for 50 learners, runs
// the daily job for each day and compares every count with a plain count of
// the fixture. The days are Swedish days, and the 30 days include the change
// to summer time on 28 March 2027. The analytics tables keep no account ID
// (SWR-API-070).
import { randomUUID } from 'node:crypto';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  addDays,
  daysToCount,
  paidSources,
  schema,
  startOfSwedishDay,
  storeDailyMetrics,
  swedishDate,
  type DailyMetricsView,
} from '../src/index.ts';

import { adminRequest, invite, signedIn, staffSignedIn, testApi, type TestApi } from './harness.ts';

const hour = 60 * 60 * 1000;
const day = 24 * hour;
/** The 30 days that the job counts. */
const firstDay = '2027-03-01';
const days = Array.from({ length: 30 }, (_, index) => addDays(firstDay, index));
const lastDay = days.at(-1) ?? firstDay;
const endOfFixture = startOfSwedishDay(addDays(lastDay, 1));
/** Eight in the morning in Sweden on the day after the period. */
const now = new Date('2027-03-31T06:00:00Z');

let api: TestApi;
let owner: string;

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'], now });
  api = await testApi();
  owner = await staffSignedIn(api, 'owner@example.org');
});

afterEach(async () => {
  vi.useRealTimers();
  await api.close();
});

interface Learner {
  id: string;
  analyticsId: string;
  createdAt: Date;
}

type Source = (typeof schema.entitlementSources)[number];

interface Access {
  userId: string;
  package: string;
  source: Source;
  createdAt: Date;
  endsOn: string;
  endedAt: Date | null;
}

interface Fixture {
  learners: Learner[];
  accesses: Access[];
  sessions: { analyticsId: string | null; startedAt: Date }[];
}

/** Whether someone paid for the access. */
function paid(access: Access): boolean {
  return (paidSources as readonly Source[]).includes(access.source);
}

/**
 * 50 learners. Learners 0 to 29 open their accounts on the 30 days before
 * the period, one a day, so that each day of the period has a cohort of one
 * (D-041). Learners 30 to 49 open theirs in the period. Every third learner
 * opens it late in the evening, near the end of a Swedish day. Every fifth
 * is an invited tester, one in three of the others buys access, and two get
 * a free access code.
 */
async function loadFixture(): Promise<Fixture> {
  const learners: Learner[] = [];
  for (let index = 0; index < 50; index += 1) {
    const created = index < 30 ? addDays('2027-01-30', index) : addDays(firstDay, index - 30);
    const createdAt = new Date(
      startOfSwedishDay(created).getTime() + (index % 3 === 0 ? 23.5 * hour : 9 * hour),
    );
    const [row] = await api.db
      .insert(schema.users)
      .values({
        name: `Learner ${String(index)}`,
        email: `learner${String(index)}@example.org`,
        createdAt,
        updatedAt: createdAt,
      })
      .returning({ id: schema.users.id, analyticsId: schema.users.analyticsId });
    if (row === undefined) throw new Error('No learner.');
    learners.push({ ...row, createdAt });
  }

  const accesses: Access[] = [];
  learners.forEach((learner, index) => {
    if (index % 5 === 0) {
      // An invited tester. The business owner ends learner 10's access on 15 March.
      accesses.push({
        userId: learner.id,
        package: 'se-b',
        source: 'invitation',
        createdAt: learner.createdAt,
        endsOn: '2027-12-31',
        endedAt:
          index === 10 ? new Date(startOfSwedishDay('2027-03-15').getTime() + 12 * hour) : null,
      });
    } else if (index % 3 === 1) {
      // A free learner who buys 0, 11, 22 or 33 days after opening the
      // account, in one of the four ways to pay (SWR-API-041). Learner 37
      // buys a bundle of two packages, which is one purchase (SWR-API-038).
      const boughtAt = new Date(learner.createdAt.getTime() + (index % 4) * 11 * day + hour);
      const source = paidSources[index % paidSources.length] ?? 'web-purchase';
      if (boughtAt < endOfFixture) {
        for (const each of index === 37 ? ['se-b', 'se-a'] : ['se-b']) {
          accesses.push({
            userId: learner.id,
            package: each,
            source,
            createdAt: boughtAt,
            endsOn: addDays(swedishDate(boughtAt), 59),
            endedAt: null,
          });
        }
      }
    } else if (index === 2 || index === 38) {
      // A free access code for 14 days, two days after opening the account.
      const givenAt = new Date(learner.createdAt.getTime() + 2 * day);
      accesses.push({
        userId: learner.id,
        package: 'se-b',
        source: 'free-access-code',
        createdAt: givenAt,
        endsOn: addDays(swedishDate(givenAt), 13),
        endedAt: null,
      });
    }
  });
  // Each access starts when it is given: the fixture has no renewals that start later.
  for (const access of accesses) {
    await api.db.insert(schema.entitlements).values({ ...access, startsAt: access.createdAt });
  }

  const sessions: Fixture['sessions'] = [];
  learners.forEach((learner, index) => {
    days.forEach((each, dayIndex) => {
      const start = startOfSwedishDay(each).getTime();
      if (start + 8 * hour < learner.createdAt.getTime()) return;
      if ((dayIndex + index) % 4 === 0) {
        sessions.push({ analyticsId: learner.analyticsId, startedAt: new Date(start + 8 * hour) });
      }
      if (index % 7 === 0 && dayIndex % 3 === 0) {
        // Ten minutes before midnight in Sweden, which is the same day there.
        const late = startOfSwedishDay(addDays(each, 1)).getTime() - 10 * 60 * 1000;
        sessions.push({ analyticsId: learner.analyticsId, startedAt: new Date(late) });
      }
    });
  });
  // Sessions of deleted accounts, which lost their analytics ID (PD-013).
  for (const each of days.slice(0, 3)) {
    sessions.push({
      analyticsId: null,
      startedAt: new Date(startOfSwedishDay(each).getTime() + hour),
    });
  }
  await api.db.insert(schema.appSessions).values(
    sessions.map((session) => ({
      ...session,
      id: randomUUID(),
      appVersion: '0.1.0',
      platform: 'android' as const,
      osVersion: '35',
    })),
  );
  return { learners, accesses, sessions };
}

/** The metrics of a day, counted plainly from the fixture with the definitions of SWR-API-069. */
function expected(fixture: Fixture, each: string): DailyMetricsView {
  const end = startOfSwedishDay(addDays(each, 1));
  const onDay = (at: Date) => swedishDate(at) === each;
  const activeFrom = (first: string) =>
    new Set(
      fixture.sessions
        .filter((session) => session.analyticsId !== null)
        .filter((session) => {
          const date = swedishDate(session.startedAt);
          return date >= first && date <= each;
        })
        .map((session) => session.analyticsId),
    );
  const holdsAtEnd = (access: Access) =>
    access.createdAt < end &&
    access.endsOn >= each &&
    (access.endedAt === null || access.endedAt >= end);
  const learnerOf = (analyticsId: string | null) =>
    fixture.learners.find((learner) => learner.analyticsId === analyticsId);
  const daily = activeFrom(each);
  const cohortDay = addDays(each, -30);
  const cohort = fixture.learners.filter(
    (learner) =>
      swedishDate(learner.createdAt) === cohortDay &&
      !fixture.accesses.some(
        (access) => access.userId === learner.id && !paid(access) && access.createdAt < end,
      ),
  );
  const converted = cohort.filter((learner) =>
    fixture.accesses.some(
      (access) =>
        access.userId === learner.id &&
        paid(access) &&
        access.createdAt.getTime() < learner.createdAt.getTime() + 30 * day,
    ),
  );
  return {
    day: each,
    newAccounts: fixture.learners.filter((learner) => onDay(learner.createdAt)).length,
    dailyActive: daily.size,
    weeklyActive: activeFrom(addDays(each, -6)).size,
    monthlyActive: activeFrom(addDays(each, -29)).size,
    activeFree: [...daily].filter((analyticsId) => {
      const learner = learnerOf(analyticsId);
      return !fixture.accesses.some(
        (access) => access.userId === learner?.id && holdsAtEnd(access),
      );
    }).length,
    purchases: new Set(
      fixture.accesses
        .filter((access) => paid(access) && onDay(access.createdAt))
        .map((access) => `${access.userId} ${String(access.createdAt.getTime())}`),
    ).size,
    paying: new Set(
      fixture.accesses
        .filter((access) => paid(access) && holdsAtEnd(access))
        .map((access) => access.userId),
    ).size,
    cohort: cohort.length,
    converted: converted.length,
    conversion:
      cohort.length === 0 ? null : Math.round((1000 * converted.length) / cohort.length) / 10,
  };
}

describe('the daily product metrics (SWR-API-069, SWR-ADM-010)', () => {
  it('TC-API-038 counts 30 days of events for 50 learners, and the admin reads them', async () => {
    const fixture = await loadFixture();
    for (const each of days) await storeDailyMetrics(api.db, each, now);

    const response = await adminRequest(
      api,
      owner,
      'GET',
      `/metrics?from=${firstDay}&to=${lastDay}`,
    );
    expect(response.status).toBe(200);
    const body = (await response.json()) as { from: string; to: string; days: DailyMetricsView[] };
    expect(body.from).toBe(firstDay);
    expect(body.to).toBe(lastDay);
    expect(body.days).toEqual(days.map((each) => expected(fixture, each)));

    // Three days counted by hand. On 1 March, learner 30 opens an account,
    // and the cohort of 30 January is learner 0, an invited tester, so it
    // is empty. On 2 March, the cohort of 31 January is learner 1, who
    // bought 11 days after opening the account. On 19 March, learner 37
    // buys a bundle, the only purchase that day, and 8 learners have paid
    // access: learners 1, 4, 13, 16 and 28 from before March, then 7, 22
    // and 37. The cohort of 17 February is learner 18, who never buys.
    expect(body.days[0]).toMatchObject({
      day: '2027-03-01',
      newAccounts: 1,
      cohort: 0,
      converted: 0,
      conversion: null,
    });
    expect(body.days[1]).toMatchObject({
      day: '2027-03-02',
      newAccounts: 1,
      cohort: 1,
      converted: 1,
      conversion: 100,
    });
    expect(body.days[18]).toMatchObject({
      day: '2027-03-19',
      purchases: 1,
      paying: 8,
      cohort: 1,
      converted: 0,
      conversion: 0,
    });
  });

  it('counts a day again when the job runs twice, and never a day that has not ended', async () => {
    await loadFixture();
    const first = await storeDailyMetrics(api.db, '2027-03-10', now);
    const later = new Date(now.getTime() + hour);
    expect(await storeDailyMetrics(api.db, '2027-03-10', later)).toEqual(first);
    expect(await api.db.select().from(schema.dailyMetrics)).toEqual([
      expect.objectContaining({ day: '2027-03-10', computedAt: later }),
    ]);
    await expect(storeDailyMetrics(api.db, '2027-03-31', now)).rejects.toThrow(
      'The day 2027-03-31 has not ended in Sweden.',
    );
  });

  it('counts the previous day in Sweden, and the days that the job missed', async () => {
    // Twenty past midnight in Sweden on 1 April is still 31 March in UTC.
    const afterMidnight = new Date('2027-03-31T22:20:00Z');
    expect(await daysToCount(api.db, afterMidnight)).toEqual(['2027-03-31']);
    await storeDailyMetrics(api.db, '2027-03-27', now);
    expect(await daysToCount(api.db, afterMidnight)).toEqual([
      '2027-03-28',
      '2027-03-29',
      '2027-03-30',
      '2027-03-31',
    ]);
    expect(await daysToCount(api.db, new Date('2027-03-28T12:00:00Z'))).toEqual(['2027-03-27']);
    // After a long stop, it counts the last 31 days.
    const months = await daysToCount(api.db, new Date('2027-06-15T12:00:00Z'));
    expect(months).toHaveLength(31);
    expect(months[0]).toBe('2027-05-15');
    expect(months.at(-1)).toBe('2027-06-14');
  });

  it('shows the 30 days up to yesterday by default, only to staff', async () => {
    await storeDailyMetrics(api.db, '2027-03-30', now);
    await storeDailyMetrics(api.db, '2027-02-28', now);
    const response = await adminRequest(api, owner, 'GET', '/metrics');
    expect(response.status).toBe(200);
    const body = (await response.json()) as { from: string; to: string; days: DailyMetricsView[] };
    expect(body).toMatchObject({ from: '2027-03-01', to: '2027-03-30' });
    expect(body.days.map((each) => each.day)).toEqual(['2027-03-30']);

    await invite(api, 'tester@example.org');
    const learner = await signedIn(api, 'tester@example.org');
    expect((await adminRequest(api, learner, 'GET', '/metrics')).status).toBe(403);
    for (const query of [
      '?from=2027-03-02&to=2027-03-01',
      '?from=2026-03-01&to=2027-03-02',
      '?from=yesterday',
      '?to=2027-02-30',
    ]) {
      expect((await adminRequest(api, owner, 'GET', `/metrics${query}`)).status).toBe(400);
    }
    expect(
      (await adminRequest(api, owner, 'GET', '/metrics?from=2026-03-01&to=2027-03-01')).status,
    ).toBe(200);
  });

  it('TC-API-039 keeps no account ID or email address in the analytics tables (SWR-API-070)', async () => {
    const fixture = await loadFixture();
    for (const each of days) await storeDailyMetrics(api.db, each, now);
    await api.db.insert(schema.crashReports).values({
      id: randomUUID(),
      sessionId: randomUUID(),
      occurredAt: now,
      fatal: true,
      appVersion: '0.1.0',
      platform: 'android',
      osVersion: '35',
      errorName: 'TypeError',
      message: 'x is undefined',
      stack: 'at f (index.js:1:1)',
    });
    const tables = JSON.stringify([
      await api.db.select().from(schema.appSessions),
      await api.db.select().from(schema.crashReports),
      await api.db.select().from(schema.dailyMetrics),
    ]);
    expect(tables).toContain(fixture.learners[0]?.analyticsId);
    for (const learner of fixture.learners) {
      expect(tables).not.toContain(learner.id);
      expect(tables).not.toMatch(/@example\.org|Learner \d/);
    }
  });
});
