import { describe, expect, it, jest } from '@jest/globals';
import type { DeviceEntitlement } from '@teoriproffs/local-store';

import type * as accessModule from './access';
import type { AccessFacts } from './access';

// The app's own check, which the setup of the tests replaces.
const { accessTo, endedOn, holdsOn, mayStudy } =
  jest.requireActual<typeof accessModule>('./access');

describe('TC-APP-077: access from entitlements only (SWR-APP-100)', () => {
  // The entitlements as a sync returns them: the API gives each package and
  // its last day, whatever the source of the access.
  const fromInvitation: DeviceEntitlement = { package: 'se-b', endsOn: '2027-06-30' };
  const fromWebPurchase: DeviceEntitlement = { package: 'se-am', endsOn: '2027-09-10' };
  const fromStorePurchase: DeviceEntitlement = { package: 'se-a', endsOn: '2027-04-01' };
  const expired: DeviceEntitlement = { package: 'se-c', endsOn: '2027-02-28' };
  const entitlements = [fromInvitation, fromWebPurchase, fromStorePurchase, expired];

  it('gives access with every entitlement that holds, and none with one that expired', () => {
    expect(holdsOn(entitlements, 'se-b', '2027-03-01')).toBe(true);
    expect(holdsOn(entitlements, 'se-am', '2027-03-01')).toBe(true);
    expect(holdsOn(entitlements, 'se-a', '2027-03-01')).toBe(true);
    expect(holdsOn(entitlements, 'se-c', '2027-03-01')).toBe(false);
    expect(holdsOn(entitlements, 'se-d', '2027-03-01')).toBe(false);
  });

  it('holds until the end of the last day', () => {
    expect(holdsOn(entitlements, 'se-b', '2027-06-30')).toBe(true);
    expect(holdsOn(entitlements, 'se-b', '2027-07-01')).toBe(false);
  });

  it('never learns how the access was given', () => {
    const fromApi = {
      package: 'se-b',
      endsOn: '2027-06-30',
      // @ts-expect-error The device's entitlement has no source, so access cannot depend on one.
      source: 'invitation',
    } satisfies DeviceEntitlement;
    expect(holdsOn([fromApi], 'se-b', '2027-03-01')).toBe(true);
  });
});

describe('the last day of an access that has ended (SWR-APP-348)', () => {
  const noon = (day: number) => new Date(2027, 2, day, 12).getTime();

  it('is none while the access holds, and for a learner who never had any', () => {
    const holds = [{ package: 'se-b', endsOn: '2027-03-10' }];
    expect(endedOn(holds, [], 'se-b', '2027-03-10')).toBeUndefined();
    expect(endedOn([], [], 'se-b', '2027-03-10')).toBeUndefined();
    const other = [{ package: 'se-am', endsOn: '2027-03-01', goneAt: noon(2) }];
    expect(endedOn([], other, 'se-b', '2027-03-10')).toBeUndefined();
  });

  it('is its last day, also before a sync has taken it away', () => {
    expect(endedOn([{ package: 'se-b', endsOn: '2027-03-09' }], [], 'se-b', '2027-03-10')).toBe(
      '2027-03-09',
    );
    const gone = [{ package: 'se-b', endsOn: '2027-03-09', goneAt: noon(12) }];
    expect(endedOn([], gone, 'se-b', '2027-03-12')).toBe('2027-03-09');
  });

  it('is the day when the device heard of it for an access that went before its last day', () => {
    const refunded = [{ package: 'se-b', endsOn: '2027-06-30', goneAt: noon(10) }];
    expect(endedOn([], refunded, 'se-b', '2027-03-12')).toBe('2027-03-10');
  });
});

describe('the learner access to the package (SWR-APP-001)', () => {
  const signedIn: AccessFacts = {
    account: 'signed in',
    entitlements: [{ package: 'se-b', endsOn: '2027-06-30' }],
    packageId: 'se-b',
    today: '2027-03-01',
  };

  it('is granted to a signed-in account with an entitlement that holds', () => {
    expect(accessTo(signedIn)).toBe('granted');
    expect(mayStudy('granted')).toBe(true);
  });

  it('waits while the app reads the session', () => {
    expect(accessTo({ ...signedIn, account: 'loading' })).toBe('checking');
    expect(mayStudy('checking')).toBe(false);
  });

  it('needs a signed-in account, also with entitlements in the store', () => {
    expect(accessTo({ ...signedIn, account: 'signed out' })).toBe('signed out');
    expect(mayStudy('signed out')).toBe(false);
  });

  it('needs an entitlement to the package that holds today', () => {
    expect(accessTo({ ...signedIn, entitlements: [] })).toBe('none');
    expect(accessTo({ ...signedIn, today: '2027-07-01' })).toBe('none');
    expect(accessTo({ ...signedIn, packageId: 'se-am' })).toBe('none');
    expect(accessTo({ ...signedIn, packageId: undefined })).toBe('none');
    expect(mayStudy('none')).toBe(false);
  });
});
