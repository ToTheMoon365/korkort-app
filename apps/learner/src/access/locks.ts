// The functions that a learner without access sees but cannot use (D-134,
// SWR-APP-096). Choosing one says in a popup why it is locked (SWR-APP-262).
// What an account opens leads to the sign-in, which shows the function after
// it (SWR-APP-152). What access opens leads every learner to the offer (S28),
// which goes on with the function once it is open (D-204).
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

/** The routes of the locked functions, which the sign-in or the offer may go on with. */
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
 * What the learner meets a lock on: something that comes with Hela vägen,
 * something that needs an account, or a part of the free version that they
 * have used up.
 */
export type Locked =
  AccessLock | 'progress' | 'coach' | 'practiceUsedUp' | 'examUsedUp' | 'coachUsedUp';

/** What comes with access to the package, which an account alone does not open. */
export type AccessLock = 'practice' | 'exam' | 'moment' | 'signs' | 'score';

/** Whether an account alone opens what is behind the lock, for free. */
export function accountOpens(what: Locked): boolean {
  return what === 'progress' || what === 'coach';
}

/** The sign-in for a function that an account opens, which it shows after the sign-in (SWR-APP-152). */
export function signInFor(target: LockedFunction | undefined): Href {
  if (target === undefined) return '/sign-in';
  return { pathname: '/sign-in', params: { ...target.params, next: target.pathname } };
}

/** The offer (S28), which goes on with the function that the lock stopped once access opens it (SWR-APP-312). */
export function offerFor(target: LockedFunction | undefined): Href {
  if (target === undefined) return '/purchase';
  return { pathname: '/purchase', params: { ...target.params, next: target.pathname } };
}

/** The sign-in on the way from the offer, which leads back to it, or on to the function (SWR-APP-308). */
export function signInFromOffer(target: LockedFunction | undefined): Href {
  const next = target === undefined ? {} : { next: target.pathname };
  return { pathname: '/sign-in', params: { ...target?.params, ...next, from: 'offer' } };
}

/**
 * The locked function that the parameters of the sign-in or of the offer
 * name, or undefined when they name none or a route that no lock leads to.
 */
export function lockedFunctionOf(
  params: Readonly<Record<string, string | string[] | undefined>>,
): LockedFunction | undefined {
  const { next } = params;
  if (typeof next !== 'string' || !isLockedPath(next)) return undefined;
  const own: Record<string, string> = {};
  for (const [name, value] of Object.entries(params)) {
    // `next` and `from` belong to the sign-in and the offer.
    if (typeof value === 'string' && name !== 'next' && name !== 'from') own[name] = value;
  }
  return { pathname: next, params: own };
}

/** The address of a locked function, for the router. */
export function hrefOf(target: LockedFunction): Href {
  return { pathname: target.pathname, params: { ...target.params } };
}
