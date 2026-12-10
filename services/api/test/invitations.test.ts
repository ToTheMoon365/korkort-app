import { eq } from 'drizzle-orm';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { pilotPackage, schema } from '../src/index.ts';
import {
  invite,
  lastCode,
  requestCode,
  signIn,
  signedIn,
  testApi,
  type TestApi,
} from './harness.ts';

const now = new Date('2027-02-10T09:00:00Z');
let api: TestApi;

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'], now });
  api = await testApi();
});

afterEach(async () => {
  vi.useRealTimers();
  await api.close();
});

/** A code that the API made without sending it, as if one had reached the address. */
async function codeWithoutInvitation(email: string): Promise<string> {
  return api.auth.api.createVerificationOTP({ body: { email, type: 'sign-in' } });
}

describe('invitations in the pilot (SWR-API-012, SWR-API-013)', () => {
  it("TC-API-009 creates an account only with a valid invitation, and gives it car B until the invitation's end date", async () => {
    await invite(api, 'used@example.org', { daysAgo: 5, used: true });
    await invite(api, 'old@example.org', { daysAgo: 31 });
    const valid = await invite(api, 'valid@example.org', {
      daysAgo: 2,
      accessEndsOn: '2027-03-31',
    });

    for (const email of ['none@example.org', 'used@example.org', 'old@example.org']) {
      // No code is sent, and a code that reached the address anyway creates no account.
      expect((await requestCode(api, email)).status).toBe(200);
      const answer = await signIn(api, email, await codeWithoutInvitation(email));
      expect(answer.status).toBe(403);
    }
    expect(api.mailbox.map((sent) => sent.to)).toEqual([]);

    await requestCode(api, 'valid@example.org');
    expect(
      (await signIn(api, 'valid@example.org', lastCode(api, 'valid@example.org'))).status,
    ).toBe(200);

    const accounts = await api.db.select().from(schema.users);
    expect(accounts.map((account) => account.email)).toEqual(['valid@example.org']);
    const [account] = accounts;
    expect(await api.db.select().from(schema.entitlements)).toEqual([
      expect.objectContaining({
        userId: account?.id,
        package: pilotPackage,
        source: 'invitation',
        invitationId: valid,
        endsOn: '2027-03-31',
      }),
    ]);
    const [used] = await api.db
      .select()
      .from(schema.invitations)
      .where(eq(schema.invitations.id, valid));
    expect(used).toMatchObject({ userId: account?.id, usedAt: now });
  });

  it('accepts an invitation sent 29 days ago, and gives the entitlement once', async () => {
    await invite(api, 'late@example.org', { daysAgo: 29 });
    await signedIn(api, 'late@example.org');
    await signedIn(api, 'late@example.org');
    expect(await api.db.select().from(schema.entitlements)).toHaveLength(1);
  });

  it('gives a new invitation to an existing account a second entitlement', async () => {
    await invite(api, 'again@example.org', { accessEndsOn: '2027-03-31' });
    await signedIn(api, 'again@example.org');
    await invite(api, 'again@example.org', { accessEndsOn: '2027-05-31' });
    await signedIn(api, 'again@example.org');
    const ends = (await api.db.select().from(schema.entitlements)).map(
      (entitlement) => entitlement.endsOn,
    );
    expect(ends.sort()).toEqual(['2027-03-31', '2027-05-31']);
  });
});
