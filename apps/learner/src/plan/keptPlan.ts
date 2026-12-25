// What Din plan keeps on the device from one reading of the plan to the next
// (D-167): the order and the daily goal that the plan set at the first start
// of the day, which hold for the rest of the day (SWR-APP-050,
// SWR-APP-166), and the day since when the learner is provklar, which the
// head of Din plan shows (SWR-APP-194, D-168), and whether the learner has
// seen the first result, which Home shows once (SWR-APP-182, D-172). They are
// kept in the SQLite
// key-value store, as the answers of S31 are, and belong to the account that
// gave those answers, so that one learner's plan never shows for another on
// the same phone (PD-027).
import type { DailyGoal, DayOrder, KeptGoal } from '@teoriproffs/core';

import { dayPattern } from '../newLearner/answers';
import { learnerStorage } from '../store/learnerStorage';

export interface KeptPlan {
  /** The address of the account whose plan it is, or an empty string without an account. */
  account: string;
  order: DayOrder | undefined;
  goal: KeptGoal | undefined;
  /** The day since when the learner is provklar, such as 2026-12-27, or an empty string while the learner is not. */
  provklarSince: string;
  /** Whether the learner has seen the first result, Här står du (SWR-APP-182). */
  firstResult: boolean;
}

const key = 'plan';

/** The plan that the device keeps for `account`, or an empty one. */
export function readKeptPlan(account: string): KeptPlan {
  const empty: KeptPlan = {
    account,
    order: undefined,
    goal: undefined,
    provklarSince: '',
    firstResult: false,
  };
  const stored = learnerStorage.getItemSync(key);
  if (stored === null) return empty;
  try {
    const data: unknown = JSON.parse(stored);
    if (!isRecord(data) || data.account !== account) return empty;
    return {
      account,
      order: orderOf(data.order),
      goal: goalOf(data.goal),
      provklarSince:
        typeof data.provklarSince === 'string' && dayPattern.test(data.provklarSince)
          ? data.provklarSince
          : '',
      firstResult: data.firstResult === true,
    };
  } catch {
    return empty;
  }
}

/** Keeps the plan for the next reading, unless it is the plan that the device keeps already. */
export function keepPlan(plan: KeptPlan): void {
  const text = JSON.stringify(plan);
  if (learnerStorage.getItemSync(key) !== text) learnerStorage.setItemSync(key, text);
}

/** Moves the plan to another address (src/account/moveLearner.ts). */
export function movePlan(from: string, to: string): void {
  keepPlan({ ...readKeptPlan(from), account: to });
}

/** Keeps that the learner of `account` has seen the first result, so that Home shows it only once. */
export function keepFirstResultSeen(account: string): void {
  keepPlan({ ...readKeptPlan(account), firstResult: true });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function orderOf(value: unknown): DayOrder | undefined {
  if (!isRecord(value)) return undefined;
  const { day, byArea, ranking } = value;
  if (typeof day !== 'number' || typeof byArea !== 'boolean' || !Array.isArray(ranking)) {
    return undefined;
  }
  if (!ranking.every((id): id is string => typeof id === 'string')) return undefined;
  return { day, byArea, ranking };
}

function goalOf(value: unknown): KeptGoal | undefined {
  if (!isRecord(value)) return undefined;
  const { day, testDay, goal } = value;
  if (typeof day !== 'number' || !isRecord(goal) || typeof goal.minutes !== 'number') {
    return undefined;
  }
  if (testDay !== undefined && typeof testDay !== 'number') return undefined;
  const daily: DailyGoal = { minutes: goal.minutes };
  return { day, testDay, goal: daily };
}
