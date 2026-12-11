import { describe, expect, it } from '@jest/globals';

import { clockOf, formatClock } from './clock';

describe('the clock of the time left (SWR-APP-016)', () => {
  it('shows minutes and two-digit seconds', () => {
    expect(formatClock(clockOf(545_000))).toBe('9:05');
    expect(formatClock(clockOf(50 * 60_000))).toBe('50:00');
    expect(formatClock(clockOf(59_000))).toBe('0:59');
  });

  it('rounds up to the next second, so that 0:00 shows only when the time has run out', () => {
    expect(clockOf(544_001)).toEqual({ minutes: 9, seconds: 5 });
    expect(formatClock(clockOf(1))).toBe('0:01');
    expect(formatClock(clockOf(0))).toBe('0:00');
    expect(formatClock(clockOf(-5_000))).toBe('0:00');
  });
});
