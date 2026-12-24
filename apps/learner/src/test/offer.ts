// What the tests of Hela vägen (S28, S49) share: the ways to press, wait and
// choose, and what the page says about the access periods.
import { jest } from '@jest/globals';
import { act, fireEvent, screen } from 'expo-router/testing-library';

export async function press(name: string | RegExp) {
  await fireEvent.press(screen.getByRole('button', { name }));
}

/** Lets the given time pass on the device's clock and its timers. */
export async function wait(ms: number) {
  await act(async () => {
    await jest.advanceTimersByTimeAsync(ms);
  });
}

/** The access periods with their prices, and whether each is the chosen one. A price never breaks before its kr. */
export function periods(): Record<string, boolean> {
  return Object.fromEntries(
    screen
      .queryAllByRole('radio')
      .map((radio) => [
        String(radio.props.accessibilityLabel).replaceAll('\u00a0', ' '),
        (radio.props.accessibilityState as { checked: boolean }).checked,
      ]),
  );
}

export async function choose(name: RegExp) {
  await fireEvent.press(screen.getByRole('radio', { name }));
}

/** What the row under the periods says about the chosen one. */
export function lasts(): unknown {
  return screen.getByTestId('period-lasts').props.accessibilityLabel;
}
