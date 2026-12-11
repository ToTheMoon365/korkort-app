/** A span of time in whole minutes and seconds. */
export interface Clock {
  minutes: number;
  seconds: number;
}

/**
 * The remaining time of an exam in minutes and seconds (SWR-APP-016). It is
 * rounded up to the next whole second, so that the clock shows 0:00 only
 * when the time has run out.
 */
export function clockOf(remainingMs: number): Clock {
  const total = Math.max(0, Math.ceil(remainingMs / 1000));
  return { minutes: Math.floor(total / 60), seconds: total % 60 };
}

/** The clock as minutes and two-digit seconds, for example 9:05. */
export function formatClock({ minutes, seconds }: Clock): string {
  return `${String(minutes)}:${String(seconds).padStart(2, '0')}`;
}
