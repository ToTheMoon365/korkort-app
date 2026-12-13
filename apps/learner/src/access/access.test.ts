import { describe, expect, it } from '@jest/globals';
import type { DeviceEntitlement } from '@kortklar/local-store';

import { accessTo, holdsOn, mayStudy, type AccessFacts } from './access';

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

describe('the learner access to the package (SWR-APP-001)', () => {
  const signedIn: AccessFacts = {
    api: true,
    account: 'signed in',
    owner: true,
    entitlements: [{ package: 'se-b', endsOn: '2027-06-30' }],
    packageId: 'se-b',
    today: '2027-03-01',
  };

  it('is granted to a signed-in owner of the store with an entitlement that holds', () => {
    expect(accessTo(signedIn)).toBe('granted');
    expect(mayStudy('granted')).toBe(true);
  });

  it('is open in a build without the API, as before the pilot server runs (D-116)', () => {
    expect(accessTo({ ...signedIn, api: false, account: 'signed out', entitlements: [] })).toBe(
      'open',
    );
    expect(mayStudy('open')).toBe(true);
  });

  it('waits while the app reads the session and the owner of the store', () => {
    expect(accessTo({ ...signedIn, account: 'loading' })).toBe('checking');
    expect(accessTo({ ...signedIn, owner: undefined })).toBe('checking');
    expect(mayStudy('checking')).toBe(false);
  });

  it('needs a signed-in account', () => {
    expect(accessTo({ ...signedIn, account: 'signed out' })).toBe('signed out');
    expect(mayStudy('signed out')).toBe(false);
  });

  it("never comes from another account's entitlements in the store", () => {
    expect(accessTo({ ...signedIn, owner: false })).toBe('other account');
    expect(mayStudy('other account')).toBe(false);
  });

  it('needs an entitlement to the package that holds today', () => {
    expect(accessTo({ ...signedIn, entitlements: [] })).toBe('none');
    expect(accessTo({ ...signedIn, today: '2027-07-01' })).toBe('none');
    expect(accessTo({ ...signedIn, packageId: 'se-am' })).toBe('none');
    expect(accessTo({ ...signedIn, packageId: undefined })).toBe('none');
    expect(mayStudy('none')).toBe(false);
  });
});
