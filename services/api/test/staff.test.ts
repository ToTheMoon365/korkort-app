import { eq } from 'drizzle-orm';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { addStaff, schema } from '../src/index.ts';
import { deleteOldStaffAccess } from '../src/staff.ts';

import {
  authenticatorCode,
  confirmStaff,
  invite,
  makeStaff,
  sessionOf,
  signedIn,
  testApi,
  wrongAuthenticatorCode,
  type TestApi,
} from './harness.ts';

// 10:00 in Stockholm on 10 February 2027.
const now = new Date('2027-02-10T09:00:00Z');
const hour = 60 * 60 * 1000;
const owner = 'owner@example.org';
let api: TestApi;

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'], now });
  api = await testApi();
  await makeStaff(api, owner);
});

afterEach(async () => {
  vi.useRealTimers();
  await api.close();
});

/** Calls an admin route once, without confirming the session as the scripts do. */
function adminCall(token: string, route: string) {
  return api.app.request(`/api/admin${route}`, {
    headers: { authorization: `Bearer ${token}` },
  });
}

async function errorOf(response: Response): Promise<unknown> {
  return ((await response.json()) as { error?: unknown }).error;
}

async function idOf(email: string): Promise<string> {
  const [user] = await api.db
    .select({ id: schema.users.id })
    .from(schema.users)
    .where(eq(schema.users.email, email));
  if (user === undefined) throw new Error(`${email} has no account.`);
  return user.id;
}

async function accessLog() {
  const entries = await api.db
    .select()
    .from(schema.staffAccessLog)
    .orderBy(schema.staffAccessLog.at);
  return entries.map(({ staffUserId, at, action, status, affectedUserId }) => ({
    staffUserId,
    at,
    action,
    status,
    affectedUserId,
  }));
}

async function wrongCodesOfAccount(): Promise<number | undefined> {
  const [member] = await api.db
    .select({ wrongCodes: schema.staff.wrongCodes })
    .from(schema.staff)
    .where(eq(schema.staff.userId, await idOf(owner)));
  return member?.wrongCodes;
}

describe('staff access (SWR-API-088, SWR-API-089)', () => {
  it("TC-API-046 refuses the admin without the code from the authenticator app, and logs the read of a learner's data", async () => {
    await invite(api, 'learner@example.org');
    await signedIn(api, 'learner@example.org');
    const token = await signedIn(api, owner);
    const route = '/entitlements?email=learner%40example.org';
    // A second between the requests, so that the log has them in order.
    const at = (second: number) => new Date(now.getTime() + second * 1000);

    vi.setSystemTime(at(1));
    const unconfirmed = await adminCall(token, route);
    expect(unconfirmed.status).toBe(403);
    expect(await unconfirmed.json()).toEqual({
      error: 'Confirm the session with the code from your authenticator app.',
      twoFactor: 'required',
    });

    vi.setSystemTime(at(2));
    const wrong = await confirmStaff(api, token, await wrongAuthenticatorCode(api, owner));
    expect(wrong.status).toBe(401);
    expect(await errorOf(wrong)).toBe(
      'The code is wrong or was used already. After 5 wrong codes the session ends.',
    );
    vi.setSystemTime(at(3));
    expect((await adminCall(token, route)).status).toBe(403);

    vi.setSystemTime(at(4));
    const code = await authenticatorCode(api, owner);
    const right = await confirmStaff(api, token, code);
    expect(right.status).toBe(200);
    expect(await right.json()).toEqual({ confirmed: true });
    vi.setSystemTime(at(5));
    expect((await adminCall(token, route)).status).toBe(200);
    // A code works once, also in another session.
    vi.setSystemTime(at(6));
    expect((await confirmStaff(api, await signedIn(api, owner), code)).status).toBe(401);

    const staffUserId = await idOf(owner);
    const learner = await idOf('learner@example.org');
    const entitlements = 'GET /api/admin/entitlements';
    const twoFactor = 'POST /api/admin/two-factor';
    expect(await accessLog()).toEqual([
      { staffUserId, at: at(1), action: entitlements, status: 403, affectedUserId: null },
      { staffUserId, at: at(2), action: twoFactor, status: 401, affectedUserId: null },
      { staffUserId, at: at(3), action: entitlements, status: 403, affectedUserId: null },
      { staffUserId, at: at(4), action: twoFactor, status: 200, affectedUserId: null },
      { staffUserId, at: at(5), action: entitlements, status: 200, affectedUserId: learner },
      { staffUserId, at: at(6), action: twoFactor, status: 401, affectedUserId: null },
    ]);
  });

  it('TC-API-046 keeps the entries of the access log for 12 months', async () => {
    const staffUserId = await idOf(owner);
    const monthsAgo = (months: number, days: number) => {
      const at = new Date(now);
      at.setUTCMonth(at.getUTCMonth() - months);
      return new Date(at.getTime() + days * 24 * hour);
    };
    await api.db.insert(schema.staffAccessLog).values(
      [monthsAgo(12, -1), monthsAgo(12, 1), monthsAgo(6, 0)].map((at) => ({
        staffUserId,
        at,
        action: 'GET /api/admin/invitations',
        status: 200,
      })),
    );

    expect(await deleteOldStaffAccess(api.db, now)).toBe(1);

    expect((await accessLog()).map((entry) => entry.at)).toEqual([
      monthsAgo(12, 1),
      monthsAgo(6, 0),
    ]);
  });

  it('asks for a new code after 12 hours, and a new key ends the confirmations of the old one', async () => {
    const token = await signedIn(api, owner);
    await confirmStaff(api, token, await authenticatorCode(api, owner));

    vi.setSystemTime(now.getTime() + 12 * hour - 1000);
    expect((await adminCall(token, '/invitations')).status).toBe(200);
    vi.setSystemTime(now.getTime() + 12 * hour);
    expect((await adminCall(token, '/invitations')).status).toBe(403);

    expect((await confirmStaff(api, token, await authenticatorCode(api, owner))).status).toBe(200);
    expect((await adminCall(token, '/invitations')).status).toBe(200);
    const { newSecret } = await addStaff(api.db, owner, new Date(), {
      serviceSecret: api.secret,
      newAuthenticator: true,
    });
    expect(newSecret).toBe(true);
    expect((await adminCall(token, '/invitations')).status).toBe(403);
  });

  it('ends the session after 5 wrong codes in a row', async () => {
    const token = await signedIn(api, owner);
    for (let wrong = 1; wrong < 5; wrong++) {
      const response = await confirmStaff(api, token, await wrongAuthenticatorCode(api, owner));
      expect(response.status).toBe(401);
    }
    expect(await sessionOf(api, token)).not.toBeNull();

    const fifth = await confirmStaff(api, token, await wrongAuthenticatorCode(api, owner));
    expect(fifth.status).toBe(401);
    expect(await errorOf(fifth)).toBe(
      'Too many wrong codes. The session has ended: sign in again.',
    );
    expect(await sessionOf(api, token)).toBeNull();
    expect((await confirmStaff(api, token, await authenticatorCode(api, owner))).status).toBe(401);
  });

  it('locks the account after 20 wrong codes in a row in any sessions, until it gets a new key', async () => {
    const first = await signedIn(api, owner);
    for (let wrong = 0; wrong < 3; wrong++) {
      await confirmStaff(api, first, await wrongAuthenticatorCode(api, owner));
    }
    expect(await wrongCodesOfAccount()).toBe(3);
    expect((await confirmStaff(api, first, await authenticatorCode(api, owner))).status).toBe(200);
    expect(await wrongCodesOfAccount()).toBe(0);

    // 18 wrong codes in earlier sessions, then 2 more in this one.
    await api.db
      .update(schema.staff)
      .set({ wrongCodes: 18 })
      .where(eq(schema.staff.userId, await idOf(owner)));
    const second = await signedIn(api, owner);
    const nineteenth = await confirmStaff(api, second, await wrongAuthenticatorCode(api, owner));
    expect(nineteenth.status).toBe(401);
    const twentieth = await confirmStaff(api, second, await wrongAuthenticatorCode(api, owner));
    expect(twentieth.status).toBe(403);
    expect(await errorOf(twentieth)).toBe(
      '20 wrong codes in a row have locked the account. The operator gives it a new key with pnpm --filter @kortklar/api staff:add --new-authenticator.',
    );
    expect(await sessionOf(api, second)).toBeNull();
    // The session that a code confirmed before keeps working.
    expect((await adminCall(first, '/invitations')).status).toBe(200);

    const third = await signedIn(api, owner);
    expect((await confirmStaff(api, third, await authenticatorCode(api, owner))).status).toBe(403);
    expect((await addStaff(api.db, owner, new Date(), { serviceSecret: api.secret })).locked).toBe(
      true,
    );

    await addStaff(api.db, owner, new Date(), {
      serviceSecret: api.secret,
      newAuthenticator: true,
    });
    const fourth = await signedIn(api, owner);
    expect((await confirmStaff(api, fourth, await authenticatorCode(api, owner))).status).toBe(200);
  });

  it('refuses an account that is not a staff account, and a staff account without an authenticator app', async () => {
    await invite(api, 'learner@example.org');
    const learner = await signedIn(api, 'learner@example.org');
    for (const response of [
      await adminCall(learner, '/invitations'),
      await confirmStaff(api, learner, '123456'),
    ]) {
      expect(response.status).toBe(403);
      expect(await errorOf(response)).toBe('This account is not a staff account.');
    }

    await api.db
      .update(schema.staff)
      .set({ authenticator: null })
      .where(eq(schema.staff.userId, await idOf(owner)));
    const token = await signedIn(api, owner);
    for (const response of [
      await adminCall(token, '/invitations'),
      await confirmStaff(api, token, '123456'),
    ]) {
      expect(response.status).toBe(403);
      expect(await errorOf(response)).toMatch(/^This staff account has no authenticator app yet\./);
    }
    expect(await accessLog()).toEqual([]);
  });

  it('keeps a working key when the operator gives another service secret', async () => {
    const token = await signedIn(api, owner);
    await expect(
      addStaff(api.db, owner, new Date(), { serviceSecret: 'y'.repeat(40) }),
    ).rejects.toThrow('Another secret sealed the key of the authenticator app.');
    expect((await confirmStaff(api, token, await authenticatorCode(api, owner))).status).toBe(200);
  });
});
