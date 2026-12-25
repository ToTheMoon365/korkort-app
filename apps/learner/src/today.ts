// Today on the device for the pages that count from it, such as how far an
// access period lasts (SWR-APP-304). It changes at midnight while a page
// shows it, and when the learner comes back to the app on a later day, since
// a phone's timers stand still in the background.
import { useSyncExternalStore } from 'react';
import { AppState } from 'react-native';

import { dateOf } from './dates';

const listeners = new Set<() => void>();
let stop: (() => void) | undefined;

/** Tells the pages that it is another day, as when a tester moves the day of the app. */
export function noteNewDay(): void {
  listeners.forEach((listener) => {
    listener();
  });
}

/** Waits for each midnight, and for the learner to come back, until it is told to stop. */
function watch(): () => void {
  let timer: ReturnType<typeof setTimeout>;
  const wait = () => {
    const now = new Date();
    const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    timer = setTimeout(() => {
      wait();
      noteNewDay();
    }, midnight.getTime() - now.getTime());
  };
  wait();
  const appState = AppState.addEventListener('change', (state) => {
    if (state !== 'active') return;
    clearTimeout(timer);
    wait();
    noteNewDay();
  });
  return () => {
    clearTimeout(timer);
    appState.remove();
  };
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  stop ??= watch();
  return () => {
    listeners.delete(listener);
    if (listeners.size > 0) return;
    stop?.();
    stop = undefined;
  };
}

/** Today, such as 2027-03-31, which changes with the day. */
export function useToday(): string {
  return useSyncExternalStore(subscribe, () => dateOf(new Date()));
}

/** The day so many days from today, or before it with a number below 0. */
export function dayFromNow(days: number): string {
  const day = new Date();
  day.setDate(day.getDate() + days);
  return dateOf(day);
}
