import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, render, screen } from '@testing-library/react-native';
import { AppState, Text } from 'react-native';

import { useTimeLeft, useTimeLimit } from './timeLeft';

const start = Date.UTC(2026, 11, 11, 9);
const second = 1_000;

beforeEach(() => {
  jest.useFakeTimers({ now: start });
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

async function wait(ms: number) {
  await act(async () => {
    await jest.advanceTimersByTimeAsync(ms);
  });
}

describe('the time of an exam', () => {
  it('TC-APP-013 renews the time left every second, down to nothing (SWR-APP-016)', async () => {
    function Clock() {
      return <Text>{useTimeLeft(start + 3 * second)}</Text>;
    }
    await render(<Clock />);
    for (const left of ['3000', '2000', '1000', '0', '0']) {
      expect(screen.getByText(left)).toBeOnTheScreen();
      await wait(second);
    }
  });

  it('TC-APP-014 ends once, at the end, and draws nothing again while the time goes (SWR-APP-017, D-187)', async () => {
    const onEnd = jest.fn();
    const drawn = jest.fn();
    function Exam() {
      useTimeLimit(start + 60 * second, onEnd);
      drawn();
      return null;
    }
    await render(<Exam />);
    await wait(59 * second);
    expect(onEnd).not.toHaveBeenCalled();
    expect(drawn).toHaveBeenCalledTimes(1);
    await wait(second);
    expect(onEnd).toHaveBeenCalledTimes(1);
    await wait(60 * second);
    expect(onEnd).toHaveBeenCalledTimes(1);
  });

  it('TC-APP-014 ends when the app comes back after the end, for which the timers stood still (SWR-APP-017)', async () => {
    let change: ((state: 'active' | 'background') => void) | undefined;
    jest.spyOn(AppState, 'addEventListener').mockImplementation((_, listener) => {
      change = listener;
      return { remove: jest.fn() };
    });
    const onEnd = jest.fn();
    function Exam() {
      useTimeLimit(start + 60 * second, onEnd);
      return null;
    }
    await render(<Exam />);
    // The clock of the phone goes on while the app sleeps.
    jest.setSystemTime(start + 300 * second);
    await act(() => {
      change?.('background');
    });
    expect(onEnd).not.toHaveBeenCalled();
    await act(() => {
      change?.('active');
    });
    expect(onEnd).toHaveBeenCalledTimes(1);
  });
});
