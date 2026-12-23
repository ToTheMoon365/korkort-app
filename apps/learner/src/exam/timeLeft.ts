import { useEffect, useEffectEvent, useState } from 'react';
import { AppState } from 'react-native';

/**
 * Runs `onSecond` with the current time each time the time left until `until`,
 * in milliseconds since 1970, reaches a whole second, up to and with the end,
 * and when the app returns to the foreground.
 */
function useSeconds(until: number, onSecond: (now: number) => void) {
  const second = useEffectEvent(onSecond);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let over = false;

    // Each tick schedules the next one itself, so that the clock keeps time
    // however long a render takes.
    function tick() {
      if (over) return;
      const at = Date.now();
      over = at >= until;
      second(at);
      if (!over) timer = setTimeout(tick, toWholeSecond(until - at));
    }

    timer = setTimeout(tick, toWholeSecond(until - Date.now()));
    // Timers stop while the app is in the background.
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active') return;
      clearTimeout(timer);
      tick();
    });
    return () => {
      clearTimeout(timer);
      subscription.remove();
    };
  }, [until]);
}

/**
 * Runs `onEnd` once when the time `until` is reached: on the screen, after the
 * app was in the background, or at once when the time had passed before the
 * screen came (SWR-APP-017). It draws nothing again while the time goes.
 */
export function useTimeLimit(until: number, onEnd: () => void) {
  useSeconds(until, (now) => {
    if (now >= until) onEnd();
  });
}

/**
 * The time left until `until`, in milliseconds, renewed every second
 * (SWR-APP-016). Only what shows the time uses it, so that a second draws the
 * clock again and nothing else (D-187).
 */
export function useTimeLeft(until: number): number {
  const [now, setNow] = useState(Date.now);
  useSeconds(until, setNow);
  return Math.max(0, until - now);
}

/** The time until the time left is a whole number of seconds, or 0 when no time is left. */
function toWholeSecond(left: number): number {
  if (left <= 0) return 0;
  const part = left % 1000;
  return part === 0 ? 1000 : part;
}
