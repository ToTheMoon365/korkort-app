// What the tests of Hela vägen (S28, S49) share: the ways to press, wait and
// choose, what the page says about the access periods, and a purchase on the
// test server (SWR-APP-315).
import { expect, jest } from '@jest/globals';
import { act, fireEvent, renderRouter, screen } from 'expo-router/testing-library';

import { secureItems } from './device';

/** The app's folder of routes. Jest runs in the app's folder. */
const appDirectory = './app';

export async function press(name: string | RegExp) {
  await fireEvent.press(screen.getByRole('button', { name }));
}

/** Lets the given time pass on the device's clock and its timers. */
export async function wait(ms: number) {
  await act(async () => {
    await jest.advanceTimersByTimeAsync(ms);
  });
}

/** What a screen reader hears, with plain spaces where a price or a date never breaks. */
export function plain(label: unknown): string {
  return String(label).replaceAll('\u00a0', ' ');
}

/** The access periods with their prices, and whether each is the chosen one. */
export function periods(): Record<string, boolean> {
  return Object.fromEntries(
    screen
      .queryAllByRole('radio')
      .map((radio) => [
        plain(radio.props.accessibilityLabel),
        (radio.props.accessibilityState as { checked: boolean }).checked,
      ]),
  );
}

export async function choose(name: RegExp) {
  await fireEvent.press(screen.getByRole('radio', { name }));
}

/** What the row under the periods says about the chosen one. */
export function lasts(): string {
  return plain(screen.getByTestId('period-lasts').props.accessibilityLabel);
}

/** Signs in on the test server, as a learner whose session the device keeps. */
export function signedIn(email = 'elin@test.se') {
  secureItems().set('session.token', `test-session:${email}`);
  secureItems().set('session.email', email);
}

/** Starts the app on a page, and lets it read the session and sync with the test server. */
export async function start(page: string) {
  await renderRouter(appDirectory, { initialUrl: page });
  await wait(2000);
}

/** Starts the app again on a page, as after the learner has closed it. */
export async function restart(page: string) {
  await screen.unmount();
  await start(page);
}

/** The box with the consent to immediate access, on the sheet of what the learner buys. */
export function box() {
  return screen.getByRole('checkbox', {
    name: /^Jag vill börja direkt och vet att ångerrätten på 14 dagar/,
  });
}

/** Goes from the offer to how the test purchase ends. */
export async function pays() {
  await press(/^(Välj|Lägg till) \d+ månad/);
  await fireEvent.press(box());
  await press(/^Betala /);
  expect(screen.getByText('Inga pengar dras. Välj hur köpet slutar.')).toBeOnTheScreen();
}

/** Ends the test purchase, whose answer and access take a moment. */
export async function endsWith(name: string) {
  await press(name);
  await wait(2000);
}

/** Lets the road open to its end. */
export async function roadOpens() {
  await wait(3000);
}

/** The title of the page of Hela vägen, which changes as the road opens. */
export function title() {
  return screen.getByTestId(/^way(-open)?-words-title$/, { includeHiddenElements: false });
}
