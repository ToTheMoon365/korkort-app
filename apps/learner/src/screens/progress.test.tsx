// The progress screen through the app's real layout, router and local store,
// with the release of the test package: 90 questions in 3 test areas.
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { parseRelease } from '@kortklar/content-schema';
import { recordAnswer } from '@kortklar/local-store';
import { fireEvent, renderRouter, screen, within } from 'expo-router/testing-library';

import RootLayout from '../../app/_layout';
import * as releases from '../content/releases';
import { openStore } from '../store/StoreProvider';
import { clearStoredChoices, deleteStore, setDeviceLanguage } from '../test/device';

import { ProgressScreen } from './ProgressScreen';
import { StartScreen } from './StartScreen';

const routes = { _layout: RootLayout, index: StartScreen, progress: ProgressScreen };

const minute = 60_000;
const start = Date.UTC(2026, 11, 11, 9);

const [testRelease] = releases
  .bundledReleases()
  .map(parseRelease)
  .filter((release) => release.package.id === 'test');
if (testRelease === undefined) throw new Error('The development build has no test package.');
const [firstArea] = testRelease.package.testAreas;
if (firstArea === undefined) throw new Error('The test package has no test areas.');
const inFirstArea = testRelease.questions.filter((question) => question.testArea === firstArea.id);

/** Answers a question of the first test area in practice, rightly or wrongly. */
function answer(index: number, right: boolean, at: number) {
  const question = inFirstArea[index];
  const option = question?.options.find((candidate) => candidate.correct === right);
  if (question === undefined || option === undefined)
    throw new Error(`No question ${String(index)}.`);
  recordAnswer(
    openStore(),
    { package: 'test', questionId: question.id, answer: option.id, sessionId: 'practice' },
    { now: at, random: new Uint8Array(10).fill(index + 1) },
  );
}

beforeEach(() => {
  jest.useFakeTimers({ now: start });
  jest.spyOn(releases, 'bundledReleases').mockReturnValue([testRelease]);
  clearStoredChoices();
  deleteStore();
  setDeviceLanguage('sv');
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

describe('the progress screen (SWR-APP-033, SWR-APP-034)', () => {
  it('opens from the start screen, and shows the answers that the estimate needs and the progress per test area', async () => {
    answer(0, true, start - 2 * minute);
    answer(1, false, start - minute);

    await renderRouter(routes, { initialUrl: '/' });
    await fireEvent.press(screen.getByRole('button', { name: 'Framsteg' }));

    expect(screen.getByRole('header', { name: 'Framsteg' })).toBeOnTheScreen();
    // 150 questions in all, less the 2 answered.
    expect(
      screen.getByText('Svara på 148 frågor till, så ser du din chans att klara provet.'),
    ).toBeOnTheScreen();
    const area = within(screen.getByTestId(`progress-${firstArea.id}`));
    expect(area.getByText(firstArea.name.sv)).toBeOnTheScreen();
    expect(area.getByText('2 frågor besvarade')).toBeOnTheScreen();
    expect(area.getByText('50 % rätt i det senaste svaret')).toBeOnTheScreen();
    expect(screen.getAllByText('Inga svar ännu')).toHaveLength(
      testRelease.package.testAreas.length - 1,
    );
  });
});
