// The study time that the app keeps on the device (SWR-APP-173,
// SWR-APP-197), through the app's real layout, router and local store, with
// the release of the test package: a lesson read in Boken and a practice
// session left alone.
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { parseRelease } from '@kortklar/content-schema';
import { minutesByPart } from '@kortklar/core';
import { studiedActivities, studyTimeByDay } from '@kortklar/local-store';
import { router } from 'expo-router';
import { act, fireEvent, renderRouter, screen } from 'expo-router/testing-library';

import RootLayout from '../../app/_layout';
import * as config from '../account/config';
import * as releases from '../content/releases';
import { BookScreen } from '../screens/BookScreen';
import { CheckScreen } from '../screens/CheckScreen';
import { LessonScreen } from '../screens/LessonScreen';
import { PracticeScopeScreen } from '../screens/PracticeScopeScreen';
import { PracticeSessionScreen } from '../screens/PracticeSessionScreen';
import { StartScreen } from '../screens/StartScreen';
import { openStore } from '../store/StoreProvider';
import { clearStoredChoices, deleteStore, setDeviceLanguage } from '../test/device';

const routes = {
  _layout: RootLayout,
  index: StartScreen,
  'book/index': BookScreen,
  'book/lesson': LessonScreen,
  'book/check': CheckScreen,
  'practice/index': PracticeScopeScreen,
  'practice/session': PracticeSessionScreen,
};

const minute = 60_000;
/** 9:00 on 10 March 2027 on the device. */
const start = new Date(2027, 2, 10, 9).getTime();
const today = '2027-03-10';

const testPackageOnly = releases
  .bundledReleases()
  .map(parseRelease)
  .filter((release) => release.package.id === 'test');

async function press(name: string | RegExp) {
  await fireEvent.press(screen.getByRole('button', { name }));
}

/** Lets the given time pass on the device's clock and its timers. */
async function wait(ms: number) {
  await act(async () => {
    await jest.advanceTimersByTimeAsync(ms);
  });
}

/** A touch on the element, as the root of the app sees each touch. */
async function touch(testId: string) {
  await fireEvent(screen.getByTestId(testId), 'touchStartCapture');
}

beforeEach(() => {
  jest.useFakeTimers({ now: start });
  jest.spyOn(releases, 'bundledReleases').mockReturnValue(testPackageOnly);
  // A build without the API opens every moment (D-116).
  jest.spyOn(config, 'apiUrl').mockReturnValue(undefined);
  // The first question of each group, so that the session is the same in every run.
  jest.spyOn(Math, 'random').mockReturnValue(0);
  clearStoredChoices();
  deleteStore();
  setDeviceLanguage('sv');
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

describe('the study time on the device (SWR-APP-173, SWR-APP-197)', () => {
  it('TC-APP-136 keeps the time of a lesson and of a practice session left alone, by day and part', async () => {
    await renderRouter(routes, { initialUrl: '/book' });
    await press('Börja läsa');
    // 5 minutes of reading, with a touch every minute.
    for (let minutes = 1; minutes <= 5; minutes += 1) {
      await wait(minute);
      await touch('lesson');
    }
    await act(() => {
      router.back();
    });
    // Boken itself counts nothing.
    await wait(2 * minute);
    await act(() => {
      router.push('/practice');
    });
    await press('Testområde 1, 30 frågor');
    await fireEvent.press(screen.getByTestId('option-a'));
    await press('Svara');
    // The practice is left without a touch for 10 minutes.
    await wait(10 * minute);
    await act(() => {
      router.back();
    });

    const db = openStore();
    const times = studyTimeByDay(db, 'test', today, today);
    expect(times).toEqual([
      { day: today, activity: 'lesson', minutes: 5 },
      { day: today, activity: 'practice', minutes: 3 },
    ]);
    expect(minutesByPart(times)).toEqual({
      parts: { theory: 5, practice: 3, signs: 0, exam: 0, simulator: 0 },
      total: 8,
    });
    expect(studiedActivities(db, 'test', today)).toEqual([
      expect.objectContaining({ activity: 'lesson', minutes: 5, questions: 0 }),
      expect.objectContaining({ activity: 'practice', minutes: 3, questions: 1 }),
    ]);
  });
});
