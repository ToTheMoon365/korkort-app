// The functions that a learner without access sees but cannot use (D-134,
// SWR-APP-096). Choosing one opens the sign-in, which shows the function
// after the sign-in (SWR-APP-152), or the way to access and purchase when an
// account has no access to the package.
import type { Href } from 'expo-router';

import { mayStudy, type Access } from './access';

/** How the app shows a function: open, locked, or not at all. */
export type Lock = 'open' | 'locked' | 'hidden';

/**
 * How the app shows a function of the package, such as the road signs, the
 * coach or the whole practice: open with access, locked when the learner can
 * sign in or get access, and not at all while the app checks or when the
 * device holds another account's study.
 */
export function studyLock(access: Access): Lock {
  if (mayStudy(access)) return 'open';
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
 * How Boken shows a moment (SWR-APP-183): open with access to the package or
 * in a build without the API; without access, open when it is one of the
 * free moments and locked otherwise; and without a way in while the app
 * checks or when the device holds another account's study, since the check
 * of a moment is study.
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

/** The sign-in for a locked function, which shows the function after the sign-in (SWR-APP-152). */
export function signInFor(target: LockedFunction | undefined): Href {
  if (target === undefined) return '/sign-in';
  return { pathname: '/sign-in', params: { ...target.params, next: target.pathname } };
}

/**
 * The locked function that the sign-in's parameters name, or undefined when
 * they name none or a route that no lock leads to.
 */
export function lockedFunctionOf(
  params: Readonly<Record<string, string | string[] | undefined>>,
): LockedFunction | undefined {
  const { next, ...rest } = params;
  if (typeof next !== 'string' || !isLockedPath(next)) return undefined;
  const own: Record<string, string> = {};
  for (const [name, value] of Object.entries(rest)) {
    if (typeof value === 'string') own[name] = value;
  }
  return { pathname: next, params: own };
}

/** The address of a locked function, for the router. */
export function hrefOf(target: LockedFunction): Href {
  return { pathname: target.pathname, params: { ...target.params } };
}
