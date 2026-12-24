// The functions that a learner without access sees but cannot use (D-134,
// SWR-APP-096). Choosing one says in a popup why it is locked (SWR-APP-262),
// with the way to the sign-in, which shows the function after the sign-in
// (SWR-APP-152), or to Premium (S28) when an account has the free version.
import type { Href } from 'expo-router';

import { mayStudy, type Access } from './access';
import type { Offer } from './offer';

/** How the app shows a function: open, locked, or not at all. */
export type Lock = 'open' | 'locked' | 'hidden';

/**
 * How the app shows Övning, Prov and Vägmärken: open, because the free
 * version has a taste of each (SWR-APP-096, SWR-APP-267). In a package
 * without a free version each is locked when the learner can sign in or get
 * access, and hidden while the app checks.
 */
export function partLock(access: Access, offer: Offer): Lock {
  if (offer !== 'nothing') return 'open';
  return access === 'signed out' || access === 'none' ? 'locked' : 'hidden';
}

/**
 * How the app shows the progress: locked without an account, since the
 * progress belongs to an account (D-134), and open with one, also without
 * access to the package, since it is the learner's own.
 */
export function progressLock(access: Access): Lock {
  return access === 'signed out' ? 'locked' : 'open';
}

/**
 * How the app shows the coach (D-178): locked without an account, since the
 * questions of the day are counted by the account, and open with one, with
 * fewer questions a day without access to the package.
 */
export function coachLock(access: Access): Lock {
  if (access === 'signed out') return 'locked';
  return access === 'none' || mayStudy(access) ? 'open' : 'hidden';
}

/**
 * How Boken shows a moment (SWR-APP-183): open with access to the package;
 * without access, open when it is one of the free moments and locked
 * otherwise; and without a way in while the app checks.
 */
export function momentLock(access: Access, free: boolean): Lock {
  if (mayStudy(access)) return 'open';
  if (access === 'signed out' || access === 'none') return free ? 'open' : 'locked';
  return 'hidden';
}

/** The routes of the locked functions, which the sign-in may open after the sign-in. */
const lockedPaths = [
  '/progress',
  '/signs',
  '/signs/practice',
  '/signs/group',
  '/practice',
  '/exam',
  '/coach',
  '/book',
  '/book/lesson',
  '/book/check',
] as const;

type LockedPath = (typeof lockedPaths)[number];

/** A locked function: its route and the parameters of its screen. */
export interface LockedFunction {
  pathname: LockedPath;
  params?: Readonly<Record<string, string>>;
}

function isLockedPath(path: string): path is LockedPath {
  return (lockedPaths as readonly string[]).includes(path);
}

/**
 * What the learner meets a lock on: something that comes with premium,
 * something that needs an account, or a part of the free version that they
 * have used up.
 */
export type Locked =
  PremiumLock | 'progress' | 'coach' | 'practiceUsedUp' | 'examUsedUp' | 'coachUsedUp';

/** What comes with premium, which an account alone does not open. */
const premiumLocks = ['practice', 'exam', 'moment', 'signs', 'score'] as const;
export type PremiumLock = (typeof premiumLocks)[number];

/** What premium opens behind the lock, or undefined when an account alone opens it, which is free. */
export function premiumLock(what: Locked): PremiumLock | undefined {
  if (what === 'practiceUsedUp') return 'practice';
  if (what === 'examUsedUp') return 'exam';
  return premiumLocks.find((lock) => lock === what);
}

/**
 * The sign-in for a locked function, which shows the function after the
 * sign-in (SWR-APP-152).
 *
 * @param lock The lock that led here, when premium opens it: an account with the free version then hears so.
 */
export function signInFor(target: LockedFunction | undefined, lock?: PremiumLock): Href {
  if (target === undefined) return '/sign-in';
  return {
    pathname: '/sign-in',
    params: { ...target.params, next: target.pathname, ...(lock === undefined ? {} : { lock }) },
  };
}

/** The lock with premium behind it that led to the sign-in, from the sign-in's parameters. */
export function premiumLockOf(
  params: Readonly<Record<string, string | string[] | undefined>>,
): PremiumLock | undefined {
  return premiumLocks.find((lock) => lock === params.lock);
}

/**
 * The locked function that the sign-in's parameters name, or undefined when
 * they name none or a route that no lock leads to.
 */
export function lockedFunctionOf(
  params: Readonly<Record<string, string | string[] | undefined>>,
): LockedFunction | undefined {
  const { next } = params;
  if (typeof next !== 'string' || !isLockedPath(next)) return undefined;
  const own: Record<string, string> = {};
  for (const [name, value] of Object.entries(params)) {
    // `next` and `lock` belong to the sign-in.
    if (typeof value === 'string' && name !== 'next' && name !== 'lock') own[name] = value;
  }
  return { pathname: next, params: own };
}

/** The address of a locked function, for the router. */
export function hrefOf(target: LockedFunction): Href {
  return { pathname: target.pathname, params: { ...target.params } };
}
