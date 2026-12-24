import { eq } from 'drizzle-orm';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { schema, type EntitlementView, type InvitationView } from '../src/index.ts';

import {
  adminRequest,
  invite,
  sessionOf,
  signedIn,
  staffSignedIn,
  testApi,
  testAppUrl,
  type TestApi,
} from './harness.ts';

// 10:00 in Stockholm on 10 February 2027.
const now = new Date('2027-02-10T09:00:00Z');
const day = 24 * 60 * 60 * 1000;
let api: TestApi;
let owner: string;

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'], now });
  api = await testApi({ undeliverable: ['nobody@example.org'] });
  owner = await staffSignedIn(api, 'owner@example.org');
});

afterEach(async () => {
  vi.useRealTimers();
  await api.close();
});

async function json<T>(response: Response): Promise<T> {
  return (await response.json()) as T;
}

async function invitations(): Promise<InvitationView[]> {
  const response = await adminRequest(api, owner, 'GET', '/invitations');
  expect(response.status).toBe(200);
  return (await json<{ invitations: InvitationView[] }>(response)).invitations;
}

async function entitlementsOf(email: string): Promise<EntitlementView[]> {
  const response = await adminRequest(
    api,
    owner,
    'GET',
    `/entitlements?email=${encodeURIComponent(email)}`,
  );
  expect(response.status).toBe(200);
  return (await json<{ entitlements: EntitlementView[] }>(response)).entitlements;
}

describe('staff access to the admin functions (SYS-149)', () => {
  it('refuses every admin function without a session, and to an account that is not a staff account', async () => {
    await invite(api, 'tester@example.org');
    const tester = await signedIn(api, 'tester@example.org');

    for (const [method, route] of [
      ['GET', '/invitations'],
      ['POST', '/invitations'],
      ['GET', '/entitlements?email=tester@example.org'],
      ['POST', `/entitlements/${crypto.randomUUID()}/end`],
    ] as const) {
      const body = method === 'POST' ? {} : undefined;
      expect((await adminRequest(api, undefined, method, route, body)).status).toBe(401);
      expect((await adminRequest(api, 'not-a-token', method, route, body)).status).toBe(401);
      expect((await adminRequest(api, tester, method, route, body)).status).toBe(403);
    }
    expect((await adminRequest(api, owner, 'GET', '/invitations')).status).toBe(200);
  });
});

describe('invitations (SWR-ADM-007, SWR-ADM-008)', () => {
  it('stores an invitation for each address and sends it, with the download page and the end of the access', async () => {
    const response = await adminRequest(api, owner, 'POST', '/invitations', {
      emails: [' Anna@Example.org ', 'bo@example.org', 'anna@example.org'],
      accessEndsOn: '2027-03-31',
    });

    expect(response.status).toBe(201);
    const { sent, failed } = await json<{ sent: InvitationView[]; failed: unknown[] }>(response);
    expect(failed).toEqual([]);
    expect(sent.map((invitation) => [invitation.email, invitation.state])).toEqual([
      ['anna@example.org', 'sent'],
      ['bo@example.org', 'sent'],
    ]);
    const emails = api.mailbox.filter(
      (email) => email.subject === 'Inbjudan att testa Teoriproffs',
    );
    expect(emails.map((email) => email.to)).toEqual(['anna@example.org', 'bo@example.org']);
    const [first] = emails;
    expect(first?.text).toContain(`Ladda ned appen: ${testAppUrl}`);
    expect(first?.text).toContain('till och med 31 mars 2027');
    expect(first?.text).toContain('Inbjudan gäller i 30 dagar');
    expect(first?.text).toContain('up to and including 31 March 2027');

    const stored = await api.db.select().from(schema.invitations);
    expect(stored.map((row) => [row.email, row.sentAt.getTime(), row.accessEndsOn])).toEqual([
      ['anna@example.org', now.getTime(), '2027-03-31'],
      ['bo@example.org', now.getTime(), '2027-03-31'],
    ]);
  });

  it('refuses no addresses, an invalid address, an invalid date and an end date that has passed', async () => {
    for (const body of [
      { emails: [], accessEndsOn: '2027-03-31' },
      { emails: ['anna'], accessEndsOn: '2027-03-31' },
      { emails: ['anna@example.org'], accessEndsOn: '31 mars 2027' },
      { emails: ['anna@example.org'], accessEndsOn: '2027-02-30' },
      { emails: ['anna@example.org'], accessEndsOn: '2027-02-09' },
      { emails: 'anna@example.org', accessEndsOn: '2027-03-31' },
    ]) {
      expect((await adminRequest(api, owner, 'POST', '/invitations', body)).status).toBe(400);
    }
    // The access may end on the same day in Sweden.
    const today = await adminRequest(api, owner, 'POST', '/invitations', {
      emails: ['anna@example.org'],
      accessEndsOn: '2027-02-10',
    });
    expect(today.status).toBe(201);
    expect(await api.db.select().from(schema.invitations)).toHaveLength(1);
  });

  it('keeps no invitation whose email the email service refused, and names the address', async () => {
    const response = await adminRequest(api, owner, 'POST', '/invitations', {
      emails: ['nobody@example.org', 'anna@example.org'],
      accessEndsOn: '2027-03-31',
    });

    expect(response.status).toBe(201);
    const { sent, failed } = await json<{
      sent: InvitationView[];
      failed: { email: string; error: string }[];
    }>(response);
    expect(sent.map((invitation) => invitation.email)).toEqual(['anna@example.org']);
    expect(failed).toEqual([
      { email: 'nobody@example.org', error: 'The email service refused nobody@example.org.' },
    ]);
    expect((await invitations()).map((invitation) => invitation.email)).toEqual([
      'anna@example.org',
    ]);

    const none = await adminRequest(api, owner, 'POST', '/invitations', {
      emails: ['nobody@example.org'],
      accessEndsOn: '2027-03-31',
    });
    expect(none.status).toBe(502);
  });

  it('lists the invitations, the newest first, as sent, used, or expired 30 days after sending', async () => {
    await invite(api, 'used@example.org', { daysAgo: 3 });
    await signedIn(api, 'used@example.org');
    await invite(api, 'expired@example.org', { daysAgo: 30 });
    await invite(api, 'sent@example.org', { daysAgo: 30 - 1 / (24 * 60 * 60 * 1000) });

    expect(
      (await invitations()).map(({ email, state, usedAt }) => ({ email, state, usedAt })),
    ).toEqual([
      { email: 'used@example.org', state: 'used', usedAt: now.toISOString() },
      { email: 'sent@example.org', state: 'sent', usedAt: null },
      { email: 'expired@example.org', state: 'expired', usedAt: null },
    ]);
  });
});

describe('ending given access (SWR-ADM-026, SWR-API-103)', () => {
  it("ends an entitlement at the time of ending, and keeps the account and the tester's session", async () => {
    await invite(api, 'tester@example.org', { accessEndsOn: '2027-06-30' });
    const tester = await signedIn(api, 'tester@example.org');
    const [entitlement] = await entitlementsOf('tester@example.org');
    expect(entitlement).toMatchObject({
      package: 'se-b',
      source: 'invitation',
      endsOn: '2027-06-30',
      endedAt: null,
      current: true,
    });

    vi.setSystemTime(now.getTime() + day);
    const response = await adminRequest(
      api,
      owner,
      'POST',
      `/entitlements/${entitlement?.id ?? ''}/end`,
    );

    expect(response.status).toBe(200);
    const endedAt = new Date(now.getTime() + day).toISOString();
    expect((await json<{ entitlement: EntitlementView }>(response)).entitlement).toMatchObject({
      endsOn: '2027-06-30',
      endedAt,
      current: false,
    });
    expect(await entitlementsOf('tester@example.org')).toEqual([
      expect.objectContaining({ id: entitlement?.id, endedAt, current: false }),
    ]);
    // The tester can still sign in, and keeps the account.
    expect((await sessionOf(api, tester))?.user.email).toBe('tester@example.org');
    const accounts = await api.db
      .select()
      .from(schema.users)
      .where(eq(schema.users.email, 'tester@example.org'));
    expect(accounts).toHaveLength(1);
  });

  it('refuses to end access that has ended or passed its last day, and an entitlement that does not exist', async () => {
    await invite(api, 'tester@example.org', { accessEndsOn: '2027-02-10' });
    await signedIn(api, 'tester@example.org');
    const [entitlement] = await entitlementsOf('tester@example.org');
    const end = () =>
      adminRequest(api, owner, 'POST', `/entitlements/${entitlement?.id ?? ''}/end`);

    // The last day of the access ends at midnight in Sweden, 23:00 UTC in winter.
    vi.setSystemTime(new Date('2027-02-10T23:00:00Z'));
    expect(await entitlementsOf('tester@example.org')).toEqual([
      expect.objectContaining({ current: false, endedAt: null }),
    ]);
    expect(await end()).toHaveProperty('status', 409);

    vi.setSystemTime(new Date('2027-02-10T22:59:59Z'));
    expect((await end()).status).toBe(200);
    expect((await end()).status).toBe(409);

    for (const id of [crypto.randomUUID(), 'not-an-id']) {
      expect((await adminRequest(api, owner, 'POST', `/entitlements/${id}/end`)).status).toBe(404);
    }
  });

  it('finds the entitlements by the address of the account, and gives access again with a new invitation', async () => {
    expect(
      (await adminRequest(api, owner, 'GET', '/entitlements?email=nobody@example.org')).status,
    ).toBe(404);
    expect((await adminRequest(api, owner, 'GET', '/entitlements')).status).toBe(400);

    await invite(api, 'tester@example.org', { accessEndsOn: '2027-06-30' });
    await signedIn(api, 'tester@example.org');
    const [first] = await entitlementsOf('Tester@Example.org');
    await adminRequest(api, owner, 'POST', `/entitlements/${first?.id ?? ''}/end`);

    // A week later, the business owner invites the tester again.
    vi.setSystemTime(now.getTime() + 7 * day);
    await adminRequest(api, owner, 'POST', '/invitations', {
      emails: ['tester@example.org'],
      accessEndsOn: '2027-09-30',
    });
    await signedIn(api, 'tester@example.org');
    expect(
      (await entitlementsOf('tester@example.org')).map(({ endsOn, current }) => ({
        endsOn,
        current,
      })),
    ).toEqual([
      { endsOn: '2027-06-30', current: false },
      { endsOn: '2027-09-30', current: true },
    ]);
  });
});
