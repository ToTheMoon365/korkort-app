// What the app asks the learner when it starts (WP-035): the reason after a
// break of 14 days or more (SWR-APP-121), or otherwise a survey that a sync
// brought (SWR-APP-120). The app asks only when a reply can reach the API: an
// account is signed in, the store holds its study, and the app knows the
// API's address. At most one question shows at a start, the reason first; a
// survey then waits for the next start. With time left in an exam in progress
// the app asks nothing, so that no question comes over the exam (D-188). The
// state lives outside React, as the
// changes of the sync do (sync/changes.ts), so that the start of the app, the
// sign-in and the screen can each take their part.
import {
  breakMs,
  dismissUnrepliedSurveys,
  lastUse,
  markSurveyShown,
  noteUse,
  ongoingExam,
  surveyToShow,
  type Database,
  type DeviceSurvey,
} from '@teoriproffs/local-store';

import { dateOf } from '../dates';

export type Prompt = { kind: 'break' } | { kind: 'survey'; survey: DeviceSurvey };

/** Whether a reply can reach the API, or unknown while the app reads the session. */
export type Reach = 'yes' | 'no' | 'unknown';

interface Opening {
  /** When the app started, or returned to the foreground after a break, in milliseconds since 1970. */
  at: number;
  /** When the app was in use before, or undefined at its first start. */
  previous: number | undefined;
}

interface Prompts {
  db: Database;
  reach: Reach;
  /** A start whose question is not decided yet. */
  opening: Opening | undefined;
  /** The question on the screen. */
  prompt: Prompt | undefined;
}

let current: Prompts | undefined;
const listeners = new Set<() => void>();

function changed(): void {
  for (const listener of listeners) listener();
}

/** Listens for a question that comes or goes, as useSyncExternalStore does. */
export function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** The question on the screen for the store, or undefined. */
export function promptOf(db: Database): Prompt | undefined {
  return current?.db === db ? current.prompt : undefined;
}

/** Decides the question of the start that waits, once the app knows whether a reply can reach the API. */
function decide(state: Prompts): void {
  const { opening } = state;
  if (opening === undefined || state.prompt !== undefined || state.reach === 'unknown') return;
  state.opening = undefined;
  if (state.reach === 'no') return;
  const exam = ongoingExam(state.db);
  if (exam !== undefined && opening.at < exam.endsAt) return;
  if (opening.previous !== undefined && opening.at - opening.previous >= breakMs) {
    state.prompt = { kind: 'break' };
  } else {
    const survey = surveyToShow(state.db, {
      today: dateOf(new Date(opening.at)),
      startedAt: opening.at,
    });
    if (survey === undefined) return;
    markSurveyShown(state.db, survey.id);
    state.prompt = { kind: 'survey', survey };
  }
  changed();
}

/**
 * Notes the start of the app: the last use before it decides whether the
 * app asks for the reason of a break, and a survey that the app showed when
 * it ended is dismissed. Only the first call for a store counts, as when
 * React runs an effect twice.
 */
export function startPrompts(db: Database, now: number, random: Uint8Array): void {
  if (current?.db === db) return;
  const previous = lastUse(db);
  noteUse(db, now);
  dismissUnrepliedSurveys(db, { now, random });
  current = { db, reach: 'unknown', opening: { at: now, previous }, prompt: undefined };
}

/** Notes that the app leaves the foreground, which is its last use until it returns. */
export function leaveApp(db: Database, now: number): void {
  noteUse(db, now);
}

/**
 * Notes that the app returns to the foreground. A return that starts a new
 * app session, after 30 minutes or more in the background, asks as a start
 * does, unless a question is on the screen already.
 */
export function returnToApp(db: Database, now: number, newSession: boolean): void {
  const state = current?.db === db ? current : undefined;
  if (newSession && state !== undefined && state.prompt === undefined) {
    state.opening = { at: now, previous: lastUse(db) };
  }
  noteUse(db, now);
  if (state !== undefined) decide(state);
}

/** Notes whether a reply can reach the API now, and decides the question of a start that waits. */
export function noteReach(db: Database, reach: Reach): void {
  if (current?.db !== db) return;
  current.reach = reach;
  decide(current);
}

/** Takes the question off the screen. */
export function closePrompt(db: Database): void {
  if (current?.db !== db || current.prompt === undefined) return;
  current.prompt = undefined;
  changed();
}
