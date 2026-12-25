// The purchase that waits for someone else's approval (SWR-APP-311), such as
// a parent's, which may take hours. It is kept on the device for the learner
// whose study shows (D-192), so that the page still says so after a restart.
// It is over when the access comes, or after a day without an answer, which
// is how long the stores wait. It belongs to the account that made it, so a
// learner who has signed out sees the offer.
import type { AccessPeriod } from '@teoriproffs/core';
import { useIsFocused } from 'expo-router';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';

import { useAccount } from '../account/AccountProvider';
import { learnerStorage } from '../store/learnerStorage';
import { useSyncNow } from '../sync/SyncProvider';

import type { Purchase } from './shop';

interface WaitingPurchase extends Purchase {
  /** When the learner made it, in milliseconds since 1970. */
  madeAt: number;
  /** The last day of the access that the learner had then, or an empty string without any. */
  lastDay: string;
}

const key = 'purchase.waiting';
const answeredWithin = 24 * 60 * 60 * 1000;
/** How often the app asks whether the access has come, while a page in view shows that it waits. */
const askEvery = 5_000;

const listeners = new Set<() => void>();

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function tellAll(): void {
  listeners.forEach((listener) => {
    listener();
  });
}

/** Remembers a purchase that waits, for the learner whose study shows. */
export function noteWaiting(purchase: Purchase, lastDay: string | undefined): void {
  const waiting: WaitingPurchase = { ...purchase, madeAt: Date.now(), lastDay: lastDay ?? '' };
  learnerStorage.setItemSync(key, JSON.stringify(waiting));
  tellAll();
}

/** Forgets the purchase that waits, once it is over. */
export function forgetWaiting(): void {
  learnerStorage.removeItemSync(key);
  tellAll();
}

/**
 * The access period of the purchase that waits for approval, or undefined.
 * While the page that shows it is in view, the app asks for the access every
 * few seconds, so that the road opens without a press.
 */
export function useWaitingPurchase(
  packageId: string,
  lastDay: string | undefined,
): AccessPeriod | undefined {
  const signedIn = useAccount().state.status === 'signed in';
  const stored = useSyncExternalStore(subscribe, () => learnerStorage.getItemSync(key));
  const [now, setNow] = useState(() => Date.now());
  const waiting = stored === null ? undefined : (JSON.parse(stored) as WaitingPurchase);
  const own = signedIn && waiting?.packageId === packageId ? waiting : undefined;
  const over =
    own !== undefined && ((lastDay ?? '') > own.lastDay || now - own.madeAt >= answeredWithin);
  const waits = own !== undefined && !over;
  useEffect(() => {
    if (over) forgetWaiting();
  }, [over]);
  useAskWhile(waits, setNow);
  return waits ? own.months : undefined;
}

/**
 * Asks for what the account has every few seconds, while something waits and
 * the page that shows it is in view, and says the time of each question.
 */
export function useAskWhile(waits: boolean, onAsk?: (now: number) => void): void {
  const syncNow = useSyncNow();
  const inView = useIsFocused();
  const asked = useRef(onAsk);
  useEffect(() => {
    asked.current = onAsk;
  });
  useEffect(() => {
    if (!waits || !inView) return undefined;
    const timer = setInterval(() => {
      asked.current?.(Date.now());
      void syncNow();
    }, askEvery);
    return () => {
      clearInterval(timer);
    };
  }, [waits, inView, syncNow]);
}
