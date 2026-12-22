// A practice session through the app's real layout, router and local store,
// with the release of the test package that the development build installs.
// The system test cases TC-APP-001, TC-APP-007, TC-APP-009 and TC-APP-109
// check the same on a device.
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { parseRelease } from '@kortklar/content-schema';
import { answerEvents, recordAnswer } from '@kortklar/local-store';
import { fireEvent, renderRouter, screen, within } from 'expo-router/testing-library';

import RootLayout from '../../app/_layout';
import * as releases from '../content/releases';
import { colours, meaningColours } from '../design/tokens';
import { openStore } from '../store/StoreProvider';
import { clearStoredChoices, deleteStore, setDeviceLanguage } from '../test/device';

import { PracticeScopeScreen } from './PracticeScopeScreen';
import { PracticeSessionScreen } from './PracticeSessionScreen';
import { ProvisionScreen } from './ProvisionScreen';
import { SettingsScreen } from './SettingsScreen';
import { StartScreen } from './StartScreen';

const routes = {
  _layout: RootLayout,
  index: StartScreen,
  settings: SettingsScreen,
  'practice/index': PracticeScopeScreen,
  'practice/session': PracticeSessionScreen,
  'practice/provision': ProvisionScreen,
};

async function press(name: string | RegExp, role: 'button' | 'link' | 'radio' = 'button') {
  await fireEvent.press(screen.getByRole(role, { name }));
}

/**
 * The release of the test package alone. The development build also carries
 * the preview of the car B drafts and practises it first (WP-045), but the
 * drafts change while the test package stays the same.
 */
const testPackageOnly = releases
  .bundledReleases()
  .map(parseRelease)
  .filter((release) => release.package.id === 'test');

beforeEach(() => {
  jest.spyOn(releases, 'bundledReleases').mockReturnValue(testPackageOnly);
  clearStoredChoices();
  deleteStore();
  setDeviceLanguage('sv');
  // The first question of each group, so that the session is the same in every run.
  jest.spyOn(Math, 'random').mockReturnValue(0);
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('practice', () => {
  it('offers all test areas, each test area and the mistakes, with their questions (SWR-APP-001)', async () => {
    await renderRouter(routes, { initialUrl: '/' });
    await press(/^Övning, /);

    expect(screen.getByRole('header', { name: 'Öva' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Alla provområden, 90 frågor' })).toBeEnabled();
    for (const area of ['1', '2', '3']) {
      expect(screen.getByRole('button', { name: `Testområde ${area}, 30 frågor` })).toBeEnabled();
    }
    expect(
      screen.getByRole('button', { name: 'Mina fel, Inga fel att öva på just nu' }),
    ).toBeDisabled();
  });

  it('practises one test area: answer, feedback, explanation and the wording of the source', async () => {
    await renderRouter(routes, { initialUrl: '/practice' });
    await press('Testområde 2, 30 frågor');

    expect(screen.getByTestId('question-test-q-2-01')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Svara' })).toBeDisabled();

    await fireEvent.press(screen.getByTestId('option-b'));
    await press('Svara');

    // The answer is stored before the feedback appears (SWR-APP-077).
    expect(answerEvents(openStore(), 'test')).toEqual([
      expect.objectContaining({ questionId: 'test-q-2-01', answer: 'b', correct: false }),
    ]);
    expect(screen.getByRole('header', { name: 'Fel' })).toBeOnTheScreen();
    expect(screen.getByText('Svar B är fel enligt testregel 2.1.')).toBeOnTheScreen();
    expect(screen.getByTestId('session-counts')).toHaveTextContent('Besvarade: 1 · Rätt: 0');

    await press('Testförordningen (2026:1) 2 kap. 1 §', 'link');

    expect(
      screen.getByRole('header', { name: 'Testförordningen (2026:1) 2 kap. 1 §' }),
    ).toBeOnTheScreen();
    expect(
      screen.getByText(
        'Detta är den påhittade lydelsen av 2 kap. 1 § i Testförordningen (2026:1). Den finns bara för att testa appen.',
      ),
    ).toBeOnTheScreen();
    expect(screen.getByText('Hämtad den 2026-12-01 från example.com.')).toBeOnTheScreen();

    await press('Tillbaka');
    await press('Nästa fråga');

    const next = screen.getByTestId(/^question-test-q-2-/);
    expect(next.props.testID).not.toBe('question-test-q-2-01');
  });

  it('practises the mistakes until each has been answered right (SWR-APP-008)', async () => {
    await renderRouter(routes, { initialUrl: '/practice' });
    await press('Testområde 2, 30 frågor');
    await fireEvent.press(screen.getByTestId('option-b'));
    await press('Svara');
    await press('Avsluta');

    await press('Mina fel, 1 fråga');

    expect(screen.getByTestId('question-test-q-2-01')).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId('option-a'));
    await press('Svara');
    expect(screen.getByRole('header', { name: 'Rätt!' })).toBeOnTheScreen();

    await press('Nästa fråga');

    expect(
      screen.getByRole('header', { name: 'Bra jobbat! Du har svarat rätt på alla dina fel.' }),
    ).toBeOnTheScreen();
    await press('Tillbaka');
    expect(
      screen.getByRole('button', { name: 'Mina fel, Inga fel att öva på just nu' }),
    ).toBeDisabled();
  });

  it('TC-APP-159 flags the 14 wrong answers of Mina fel in red, and shows a wrong answer in red and a right answer in green', async () => {
    // 14 questions answered wrongly in practice yesterday.
    const [release] = testPackageOnly;
    release?.questions.slice(0, 14).forEach((question, index) => {
      const wrong = question.options.find((option) => !option.correct);
      if (wrong === undefined) throw new Error(`Question ${question.id} has no wrong option.`);
      recordAnswer(
        openStore(),
        { package: 'test', questionId: question.id, answer: wrong.id, sessionId: 'practice' },
        { now: Date.now() - (14 - index) * 60_000, random: new Uint8Array(10).fill(index + 1) },
      );
    });
    await renderRouter(routes, { initialUrl: '/practice' });

    const mistakes = screen.getByRole('button', { name: 'Mina fel, 14 frågor' });
    expect(within(mistakes).getByTestId('scope-mistakes-flag')).toBeOnTheScreen();
    expect(within(mistakes).getByText('14 frågor')).toHaveStyle({
      color: meaningColours.wrong.ink,
      fontWeight: '600',
    });
    // The counts of the other choices say no state, so they keep the muted ink.
    expect(
      within(screen.getByRole('button', { name: 'Alla provområden, 90 frågor' })).getByText(
        '90 frågor',
      ),
    ).toHaveStyle({ color: colours.mutedText });

    await press('Mina fel, 14 frågor');
    const options = (id: string) =>
      release?.questions.find((question) => question.id === id)?.options ?? [];
    const shown = () =>
      String(screen.getByTestId(/^question-test-q-/).props.testID).replace('question-', '');
    const choose = async (correct: boolean) => {
      const option = options(shown()).find((candidate) => candidate.correct === correct);
      await fireEvent.press(screen.getByTestId(`option-${option?.id ?? ''}`));
      await press('Svara');
    };
    await choose(false);
    expect(screen.getByRole('header', { name: 'Fel' })).toHaveStyle({
      color: meaningColours.wrong.ink,
    });
    await press('Nästa fråga');
    await choose(true);
    expect(screen.getByRole('header', { name: 'Rätt!' })).toHaveStyle({
      color: meaningColours.good.ink,
    });
  });

  it('shows the questions and the explanations in Arabic, right to left', async () => {
    setDeviceLanguage('ar', 'rtl');
    await renderRouter(routes, { initialUrl: '/practice' });
    await press('مجال الاختبار 2, 30 سؤالًا');

    await fireEvent.press(screen.getByTestId('option-b'));
    await press('أجب');

    expect(screen.getByRole('header', { name: 'إجابة خاطئة' })).toBeOnTheScreen();
    expect(screen.getByText('الإجابة B خاطئة وفق قاعدة الاختبار 2.1.')).toHaveStyle({
      writingDirection: 'rtl',
    });
  });
});
