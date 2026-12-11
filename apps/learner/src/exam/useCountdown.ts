import { useEffect, useEffectEvent, useState } from 'react';
import { AppState } from 'react-native';

/**
 * Counts down to `until`, a time in milliseconds since 1970, and returns the
 * current time. The time is renewed each time the time left reaches a whole
 * second, so that a clock of the time left changes every second
 * (SWR-APP-016), and when the app returns to the foreground. `onEnd` runs
 * once when the time is reached: on the screen, after the app was in the
 * background, or at once when the time had passed before the countdown
 * started (SWR-APP-017).
 */
export function useCountdown(until: number, onEnd: () => void): number {
  const [now, setNow] = useState(Date.now);
  const end = useEffectEvent(onEnd);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let ended = false;

    // Each tick schedules the next one itself, so that the clock keeps time
    // however long a render of the screen takes.
    function tick() {
      if (ended) return;
      const at = Date.now();
      setNow(at);
      if (at >= until) {
        ended = true;
        end();
        return;
      }
      timer = setTimeout(tick, toWholeSecond(until - at));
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

  return now;
}

/** The time until the time left is a whole number of seconds, or 0 when no time is left. */
function toWholeSecond(left: number): number {
  if (left <= 0) return 0;
  const part = left % 1000;
  return part === 0 ? 1000 : part;
}
