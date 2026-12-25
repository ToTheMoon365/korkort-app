// The locks of the functions that need an account or access (SWR-APP-096,
// SWR-APP-152).
import { describe, expect, it } from '@jest/globals';

import type { Access } from './access';
import {
  coachLock,
  hrefOf,
  lockedFunctionOf,
  momentLock,
  offerFor,
  partLock,
  progressLock,
  signInFor,
  signInFromOffer,
  accountOpens,
  type Locked,
} from './locks';
import type { Offer } from './offer';

describe('which functions show locked (SWR-APP-096)', () => {
  it.each<[Access, string, string]>([
    ['granted', 'open', 'open'],
    ['signed out', 'locked', 'locked'],
    ['none', 'open', 'open'],
    ['checking', 'open', 'hidden'],
  ])('with the access %s, the progress is %s and the coach %s', (access, progress, coach) => {
    expect(progressLock(access)).toBe(progress);
    expect(coachLock(access)).toBe(coach);
  });

  it.each<[Access, Offer, string]>([
    ['granted', 'everything', 'open'],
    ['signed out', 'free tier', 'open'],
    ['none', 'free tier', 'open'],
    ['signed out', 'nothing', 'locked'],
    ['none', 'nothing', 'locked'],
    ['checking', 'nothing', 'hidden'],
  ])(
    'with the access %s and %s to study, Övning, Prov and Vägmärken are %s (SWR-APP-267)',
    (access, offer, lock) => {
      expect(partLock(access, offer)).toBe(lock);
    },
  );
});

describe('what opens behind a lock (SWR-APP-262)', () => {
  it.each<[Locked, boolean]>([
    ['practice', false],
    ['exam', false],
    ['moment', false],
    ['signs', false],
    ['score', false],
    ['practiceUsedUp', false],
    ['examUsedUp', false],
    ['coachUsedUp', false],
    // A free account opens these.
    ['progress', true],
    ['coach', true],
  ])('an account alone opens what is behind %s: %s', (what, opens) => {
    expect(accountOpens(what)).toBe(opens);
  });
});

describe('which moments of Boken show locked (SWR-APP-183)', () => {
  it.each<[Access, string, string]>([
    ['granted', 'open', 'open'],
    ['signed out', 'open', 'locked'],
    ['none', 'open', 'locked'],
    ['checking', 'hidden', 'hidden'],
  ])('with the access %s, a free moment is %s and another %s', (access, free, other) => {
    expect(momentLock(access, true)).toBe(free);
    expect(momentLock(access, false)).toBe(other);
  });

  it('opens the lesson or the check of the moment after the sign-in', () => {
    const lesson = {
      pathname: '/book/lesson',
      params: { moment: 'se-b-moment-give-way' },
    } as const;
    expect(lockedFunctionOf({ next: '/book/lesson', moment: 'se-b-moment-give-way' })).toEqual(
      lesson,
    );
    expect(lockedFunctionOf({ next: '/book/check', moment: 'se-b-moment-give-way' })).toEqual({
      pathname: '/book/check',
      params: { moment: 'se-b-moment-give-way' },
    });
  });
});

describe('the way from a lock through the sign-in (SWR-APP-152)', () => {
  it('names the function and its parameters in the sign-in, and reads them back', () => {
    const coach = {
      pathname: '/coach' as const,
      params: { package: 'test', question: 'test-q-1-01', language: 'sv' },
    };
    const params = { package: 'test', question: 'test-q-1-01', language: 'sv', next: '/coach' };

    expect(signInFor(coach)).toEqual({ pathname: '/sign-in', params });
    expect(lockedFunctionOf(params)).toEqual(coach);
    expect(hrefOf(coach)).toEqual(coach);
  });

  it('carries the function through the offer, and through the sign-in from it (SWR-APP-308)', () => {
    const lesson = { pathname: '/book/lesson', params: { moment: 'm4' } } as const;
    const params = { next: '/book/lesson', moment: 'm4' };
    const fromOffer = { ...params, from: 'offer' };

    expect(offerFor(lesson)).toEqual({ pathname: '/purchase', params });
    expect(signInFromOffer(lesson)).toEqual({ pathname: '/sign-in', params: fromOffer });
    expect(lockedFunctionOf(params)).toEqual(lesson);
    expect(lockedFunctionOf(fromOffer)).toEqual(lesson);
  });

  it('opens the plain sign-in and the plain offer without a function', () => {
    expect(signInFor(undefined)).toBe('/sign-in');
    expect(offerFor(undefined)).toBe('/purchase');
    expect(signInFromOffer(undefined)).toEqual({
      pathname: '/sign-in',
      params: { from: 'offer' },
    });
    expect(lockedFunctionOf({ from: 'offer' })).toBeUndefined();
  });

  it('opens no route that no lock leads to, and keeps only single parameters', () => {
    expect(lockedFunctionOf({ next: '/settings' })).toBeUndefined();
    expect(lockedFunctionOf({ next: 'https://example.org' })).toBeUndefined();
    expect(lockedFunctionOf({ next: ['/signs', '/progress'] })).toBeUndefined();
    expect(
      lockedFunctionOf({ next: '/signs/practice', mode: 'name-to-sign', x: ['a', 'b'] }),
    ).toEqual({ pathname: '/signs/practice', params: { mode: 'name-to-sign' } });
  });
});
