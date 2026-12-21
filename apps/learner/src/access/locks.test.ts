// The locks of the functions that need an account or access (SWR-APP-096,
// SWR-APP-152).
import { describe, expect, it } from '@jest/globals';

import type { Access } from './access';
import { hrefOf, lockedFunctionOf, momentLock, progressLock, signInFor, studyLock } from './locks';

describe('which functions show locked (SWR-APP-096)', () => {
  it.each<[Access, string, string]>([
    ['open', 'open', 'open'],
    ['granted', 'open', 'open'],
    ['signed out', 'locked', 'locked'],
    ['none', 'locked', 'open'],
    ['checking', 'hidden', 'open'],
    ['other account', 'hidden', 'open'],
  ])('with the access %s, the study is %s and the progress %s', (access, study, progress) => {
    expect(studyLock(access)).toBe(study);
    expect(progressLock(access)).toBe(progress);
  });
});

describe('which moments of Boken show locked (SWR-APP-183)', () => {
  it.each<[Access, string, string]>([
    ['open', 'open', 'open'],
    ['granted', 'open', 'open'],
    ['signed out', 'open', 'locked'],
    ['none', 'open', 'locked'],
    ['checking', 'hidden', 'hidden'],
    ['other account', 'hidden', 'hidden'],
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

  it('opens the plain sign-in without a function', () => {
    expect(signInFor(undefined)).toBe('/sign-in');
    expect(lockedFunctionOf({})).toBeUndefined();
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
