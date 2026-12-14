// The home screen (S01) through the app's real layout, routes and local
// store, with the release of the test package: 90 questions in 3 test areas.
// The welcome sign, for a learner who is not signed in, is in welcome.test.tsx.
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { parseRelease } from '@kortklar/content-schema';
import { recordAnswer } from '@kortklar/local-store';
import { render } from '@testing-library/react-native';
import { fireEvent, renderRouter, screen } from 'expo-router/testing-library';

import * as releases from '../content/releases';
import { ReadinessPanel } from '../home/ReadinessPanel';
import { LanguageProvider } from '../i18n/LanguageProvider';
import { openStore } from '../store/StoreProvider';
import { clearStoredChoices, deleteStore, setDeviceLanguage } from '../test/device';

/** The app's folder of routes. Jest runs in the app's folder. */
const appDirectory = './app';

const [testRelease] = releases
  .bundledReleases()
  .map(parseRelease)
  .filter((release) => release.package.id === 'test');
if (testRelease === undefined) throw new Error('The development build has no test package.');

/** Answers a question of the test package rightly, as practice does. */
function answer(index: number) {
  const question = testRelease?.questions[index];
  const option = question?.options.find((candidate) => candidate.correct);
  if (question === undefined || option === undefined)
    throw new Error(`No question ${String(index)}.`);
  recordAnswer(
    openStore(),
    { package: 'test', questionId: question.id, answer: option.id, sessionId: 'practice' },
    { now: Date.now(), random: new Uint8Array(10).fill(index + 1) },
  );
}

beforeEach(() => {
  jest.spyOn(releases, 'bundledReleases').mockReturnValue([testRelease]);
  clearStoredChoices();
  deleteStore();
  setDeviceLanguage('sv');
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('the home screen (S01)', () => {
  it('shows the product name as a header', async () => {
    await renderRouter(appDirectory, { initialUrl: '/' });

    expect(screen.getByRole('header', { name: 'Kortklar' })).toBeOnTheScreen();
  });

  it('leads to the settings with the gear, whose name the screen reader says', async () => {
    await renderRouter(appDirectory, { initialUrl: '/' });
    await fireEvent.press(screen.getByRole('button', { name: 'Inställningar' }));

    expect(screen.getByRole('header', { name: 'Inställningar' })).toBeOnTheScreen();
  });

  it('names the package, and offers practice, the exam and the road signs (SWR-APP-001)', async () => {
    await renderRouter(appDirectory, { initialUrl: '/' });

    expect(screen.getByText('Kunskapsprovet för Testpaketet')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Öva' })).toHaveProp(
      'accessibilityHint',
      'Appen väljer de frågor du behöver öva mest.',
    );
    expect(screen.getByRole('button', { name: 'Gör ett prov' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Vägmärken' })).toBeOnTheScreen();
  });

  it('shows how many answers the readiness estimate still needs (SWR-APP-033)', async () => {
    await renderRouter(appDirectory, { initialUrl: '/' });

    expect(screen.getByText('Inga svar ännu')).toBeOnTheScreen();
    expect(
      screen.getByText('Svara på 150 frågor till, så ser du din chans att klara provet.'),
    ).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Framsteg' })).toHaveProp(
      'accessibilityHint',
      'Inga svar ännu. Svara på 150 frågor till, så ser du din chans att klara provet.',
    );
  });

  it('reads the answers again when the learner comes back to it', async () => {
    await renderRouter(appDirectory, { initialUrl: '/' });
    await fireEvent.press(screen.getByRole('button', { name: 'Inställningar' }));
    answer(0);
    answer(1);
    await fireEvent.press(screen.getByRole('button', { name: 'Tillbaka' }));

    expect(screen.getByText('2 frågor besvarade')).toBeOnTheScreen();
    expect(
      screen.getByText('Svara på 148 frågor till, så ser du din chans att klara provet.'),
    ).toBeOnTheScreen();
  });

  it('opens the progress screen from the readiness panel', async () => {
    await renderRouter(appDirectory, { initialUrl: '/' });
    await fireEvent.press(screen.getByRole('button', { name: 'Framsteg' }));

    expect(screen.getByRole('header', { name: 'Framsteg' })).toBeOnTheScreen();
  });
});

describe('the readiness panel (C21, SWR-APP-031)', () => {
  it('shows the estimate with its note once the learner has answered enough', async () => {
    await render(
      <LanguageProvider>
        <ReadinessPanel
          facts={{ answered: 412, needed: 0, probability: 0.724 }}
          onPress={jest.fn()}
        />
      </LanguageProvider>,
    );

    expect(screen.getByText('Chans att klara provet i dag: 72 %')).toBeOnTheScreen();
    expect(
      screen.getByText(
        'En uppskattning från dina svar och dina prov de senaste 30 dagarna. Den är ingen garanti.',
      ),
    ).toBeOnTheScreen();
  });
});
