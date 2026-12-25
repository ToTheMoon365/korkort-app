// What the tests of the settings of a tester (S50) share: the phone of
// haidar@test.se on 25 December 2026, whose day the tester can move, and the
// ways to press, wait and start the app again.
import { jest } from '@jest/globals';
import { fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import Storage from 'expo-sqlite/kv-store';
import { useState, type ReactNode } from 'react';

import * as config from '../account/config';
import { learnerAnswers } from '../newLearner/answers';
import { startTester } from '../tester/start';

import { clearStoredChoices, deleteStore, lockAsTheApp, setDeviceLanguage } from './device';
import { signedIn, wait as waitAtOnce } from './offer';

export const tester = 'haidar@test.se';

/** A phone where the tester has signed in on the test server, and that shows the test package. */
export function phoneOfTester(): void {
  jest.useFakeTimers({ now: new Date('2026-12-25T14:32:00+01:00') });
  jest.spyOn(config, 'apiUrl').mockReturnValue(undefined);
  clearStoredChoices();
  deleteStore();
  learnerAnswers.reload();
  setDeviceLanguage('sv');
  lockAsTheApp();
  signedIn(tester);
  Storage.setItemSync('studyPackage', 'test');
}

/** Lets the time pass in short steps, because React runs its effects only when an act() ends. */
export async function wait(ms: number) {
  for (let left = ms; left > 0; left -= 200) await waitAtOnce(Math.min(200, left));
}

export const pressOn = async (testID: string) => {
  await fireEvent.press(screen.getByTestId(testID));
};

/** The text with plain spaces where a date or a price never breaks. */
export const plain = (text: unknown) => String(text).replaceAll('\u00a0', ' ');

/** The Date of the phone, which every start of the app finds, whatever day the app had before. */
let phone: DateConstructor;

/** The first line of the app (app/_layout.tsx), which reads the day before anything else runs. */
function FirstLine({ children }: { children: ReactNode }) {
  useState(() => {
    phone = Date;
    startTester();
  });
  return children;
}

/** Starts the app on a page, with the day that the tester has given it. */
export async function start(page: string) {
  await renderRouter('./app', { initialUrl: page, wrapper: FirstLine });
  await wait(2000);
}

/** Starts the app again, as after the learner has closed it. */
export async function startAgain(page: string) {
  await screen.unmount();
  globalThis.Date = phone;
  await start(page);
}
