// The haptics of the app's pages (D-176, D-186, D-190): the thud of every
// button, the click of every choice, those of Svara and of an exam, and the
// setting that turns them off, through the app's router and store with the
// test package.
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { parseRelease } from '@teoriproffs/content-schema';
import { act, fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import Storage from 'expo-sqlite/kv-store';
import { Platform } from 'react-native';

import RootLayout from '../../app/_layout';
import * as releases from '../content/releases';
import { languageStore } from '../i18n/languageStore';
import { clearStoredChoices, deleteStore, setDeviceLanguage } from '../test/device';
import { beginExam } from '../test/exams';
import { takeHaptics } from '../test/haptics';

import { BookScreen } from './BookScreen';
import { ExamResultScreen } from './ExamResultScreen';
import { ExamReviewScreen } from './ExamReviewScreen';
import { ExamScreen } from './ExamScreen';
import { ExamSessionScreen } from './ExamSessionScreen';
import { PlanScreen } from './PlanScreen';
import { PracticeScreen } from './PracticeScreen';
import { PracticeSessionScreen } from './PracticeSessionScreen';
import { SettingsScreen } from './SettingsScreen';
import { SignGroupScreen } from './SignGroupScreen';
import { SignRoundScreen } from './SignRoundScreen';
import { SignSearchScreen } from './SignSearchScreen';
import { SignsScreen } from './SignsScreen';
import { StartScreen } from './StartScreen';

const routes = {
  _layout: RootLayout,
  index: StartScreen,
  settings: SettingsScreen,
  plan: PlanScreen,
  'book/index': BookScreen,
  'exam/index': ExamScreen,
  'exam/session': ExamSessionScreen,
  'exam/result': ExamResultScreen,
  'exam/review': ExamReviewScreen,
  'practice/index': PracticeScreen,
  'practice/session': PracticeSessionScreen,
  'signs/index': SignsScreen,
  'signs/group': SignGroupScreen,
  'signs/practice': SignRoundScreen,
  'signs/search': SignSearchScreen,
};

/** The release of the test package alone, as in the tests of practice. */
const testPackageOnly = releases
  .bundledReleases()
  .map(parseRelease)
  .filter((release) => release.package.id === 'test');

beforeEach(() => {
  jest.spyOn(releases, 'bundledReleases').mockReturnValue(testPackageOnly);
  clearStoredChoices();
  deleteStore();
  setDeviceLanguage('sv');
  jest.spyOn(Math, 'random').mockReturnValue(0);
  takeHaptics();
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

/** Selects the right or a wrong option of the question on the screen. */
async function choose(correct: boolean) {
  const id = String(screen.getByTestId(/^question-test-q-/).props.testID).replace('question-', '');
  const option = testPackageOnly[0]?.questions
    .find((question) => question.id === id)
    ?.options.find((candidate) => candidate.correct === correct);
  await fireEvent.press(screen.getByTestId(`option-${option?.id ?? ''}`));
}

/** Selects the right or a wrong option of the question on the screen and taps Svara. */
async function answerShown(correct: boolean) {
  await choose(correct);
  await fireEvent.press(screen.getByRole('button', { name: 'Svara' }));
}

async function press(name: string | RegExp) {
  await fireEvent.press(screen.getByRole('button', { name }));
}

/** Presses the button and returns the haptics that it gave. */
async function feelOf(testID: string) {
  takeHaptics();
  await fireEvent.press(screen.getByTestId(testID));
  return takeHaptics();
}

/** Starts a whole exam from Prov. */
async function startExam() {
  await renderRouter(routes, { initialUrl: '/exam' });
  await fireEvent.press(screen.getByRole('button', { name: 'Starta ett helt prov' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Starta provet' }));
  takeHaptics();
}

describe('haptics', () => {
  it('TC-APP-183 gives Svara its own haptic for a right and for a wrong answer', async () => {
    await renderRouter(routes, { initialUrl: '/practice/session' });

    // The click of the choice, and then that of the answer in place of a button's thud.
    await answerShown(true);
    expect(takeHaptics()).toEqual(['rigid', 'success']);

    await fireEvent.press(screen.getByRole('button', { name: 'Nästa fråga' }));
    expect(takeHaptics()).toEqual(['soft']);
    await answerShown(false);
    expect(takeHaptics()).toEqual(['rigid', 'warning']);
  });

  it('TC-APP-184 turns the haptics off in Inställningar and keeps the choice', async () => {
    await renderRouter(routes, { initialUrl: '/settings' });
    expect(screen.getByRole('switch', { name: /^Vibrationer, / })).toBeChecked();

    expect(await feelOf('settings-haptics')).toEqual([]);

    expect(screen.getByTestId('settings-haptics')).not.toBeChecked();
    expect(Storage.getItemSync('haptics')).toBe('off');
    expect(await feelOf('settings-speed')).toEqual([]);
    expect(await feelOf('speed-0.75')).toEqual([]);
    expect(await feelOf('speed-sheet-done')).toEqual([]);

    // The first haptic comes with the press that turns them on.
    expect(await feelOf('settings-haptics')).toEqual(['rigid']);
    expect(screen.getByTestId('settings-haptics')).toBeChecked();
    expect(await feelOf('settings-speed')).toEqual(['soft']);
    expect(await feelOf('speed-1')).toEqual(['rigid']);
  });

  it('TC-APP-184 gives no haptic for Svara or Spara once the haptics are off', async () => {
    Storage.setItemSync('haptics', 'off');
    await renderRouter(routes, { initialUrl: '/practice/session' });

    await fireEvent.press(screen.getByRole('togglebutton', { name: 'Spara frågan' }));
    await answerShown(true);

    expect(takeHaptics()).toEqual([]);
  });

  it('TC-APP-212 gives every answer of an exam the same click, and Nästa, Föregående and Hoppa över the same thud', async () => {
    await startExam();

    await choose(true);
    expect(takeHaptics()).toEqual(['rigid']);
    // The same option again changes nothing, and a wrong one feels the same as the right one.
    await choose(true);
    expect(takeHaptics()).toEqual([]);
    await choose(false);
    expect(takeHaptics()).toEqual(['rigid']);

    await press('Nästa');
    expect(takeHaptics()).toEqual(['soft']);
    await press('Föregående');
    expect(takeHaptics()).toEqual(['soft']);
    // After a right answer, Nästa feels as it does after a wrong one.
    await choose(true);
    takeHaptics();
    await press('Nästa');
    await press('Hoppa över');
    expect(takeHaptics()).toEqual(['soft', 'soft']);
    // Föregående waits on the first question, and gives none there.
    await press('Föregående');
    await press('Föregående');
    takeHaptics();
    await press('Föregående');
    expect(takeHaptics()).toEqual([]);
  });

  it('TC-APP-212 uses the haptics of the phone on Android', async () => {
    jest.replaceProperty(Platform, 'OS', 'android');
    await startExam();

    await choose(false);
    await press('Nästa');
    await press('Hoppa över');
    await press('Föregående');

    expect(takeHaptics()).toEqual(['keyboard-tap', 'long-press', 'long-press', 'long-press']);
  });

  it('TC-APP-212 gives an exam no haptic once the haptics are off', async () => {
    Storage.setItemSync('haptics', 'off');
    await startExam();

    await choose(true);
    await press('Nästa');
    await press('Hoppa över');
    await press('Föregående');

    expect(takeHaptics()).toEqual([]);
  });

  it('TC-APP-212 gives every other button of an exam the same thud', async () => {
    languageStore.writeSecondary('en');
    await startExam();

    for (const button of [
      // The round tools at the top, and the way back from the overview.
      'question-language-en',
      'mark-question',
      'read-aloud',
      'open-overview',
      'back-button',
      // A question on the overview, the buttons at its foot, and the sheet that asks to submit.
      'open-overview',
      'sheet-3',
      'open-overview',
      'answer-left',
      'open-overview',
      'submit-exam',
      'back-to-overview',
      'back-button',
      // The close button and its sheet.
      'close-button',
      'stay-in-exam',
      'close-button',
      'leave-exam',
    ]) {
      expect([button, await feelOf(button)]).toEqual([button, ['soft']]);
    }
  });

  it('TC-APP-212 gives every button in the review of an exam the same thud', async () => {
    languageStore.writeSecondary('en');
    await startExam();
    await press('Översikt');
    await press('Lämna in provet');
    expect(await feelOf('confirm-submit')).toEqual(['soft']);
    await press(/^Fel svar, /);

    for (const button of [
      'next',
      'previous',
      'question-language-en',
      'save-question',
      'read-aloud',
      'open-overview',
      'sheet-3',
      'back-button',
      'review-missed',
      'back-button',
    ]) {
      expect([button, await feelOf(button)]).toEqual([button, ['soft']]);
    }
  });

  it('TC-APP-212 gives both buttons of the popup of an exam that the learner left the same thud', async () => {
    jest.useFakeTimers();
    for (const button of ['left-exam-later', 'left-exam-go']) {
      deleteStore();
      beginExam({ at: Date.now() - 60_000, answered: 1 });
      await renderRouter(routes, { initialUrl: '/' });
      // It comes after half a second, and takes a tap half a second later.
      for (let step = 0; step < 2; step += 1) {
        await act(async () => {
          await jest.advanceTimersByTimeAsync(500);
        });
      }
      expect([button, await feelOf(button)]).toEqual([button, ['soft']]);
      await screen.unmount();
    }
  });

  // One test for each page. The last control of a row leaves its page.
  it.each([
    { page: '/', controls: ['settings'] },
    { page: '/', controls: ['standing-open'] },
    { page: '/', controls: ['door-practice'] },
    { page: '/', controls: ['start'] },
    {
      page: '/plan',
      controls: ['plan-step-0', 'step-sheet-not-now', 'plan-road-next-0', 'plan-start'],
    },
    {
      page: '/book',
      controls: ['chapter-head-area-2', 'moment-state-test-moment-2-1', 'state-dialog-close'],
    },
    { page: '/book', controls: ['book-read'] },
    { page: '/practice', controls: ['practice-mixed'] },
    {
      page: '/practice/session',
      controls: ['question-language-en', 'save-question', 'read-aloud', 'close-button'],
    },
    { page: '/exam', controls: ['exam-page-start', 'exam-time', 'exam-not-now', 'back-button'] },
    { page: '/signs', controls: ['signs-search'] },
    { page: '/signs', controls: ['sign-group-sign-category-1'] },
    { page: '/signs', controls: ['signs-start'] },
    {
      page: '/signs/group?id=sign-category-2',
      controls: [
        'sign-test-sign-07',
        'read-aloud',
        'sign-look-alike-test-sign-11',
        'sign-beside-done',
        'sign-next',
        'previous',
      ],
    },
    { page: '/signs/group?id=sign-category-2', controls: ['sign-group-start'] },
    {
      page: '/signs/practice',
      controls: ['question-language-en', 'read-aloud', 'close-button'],
    },
    {
      page: '/settings',
      controls: ['settings-language', 'language-sheet-done', 'settings-version', 'version-action'],
    },
    { page: '/settings', controls: ['settings-tour'] },
    { page: '/settings', controls: ['back-button'] },
  ])(
    'TC-APP-217 gives the buttons, rows and tools of every part the same thud: $page $controls',
    async ({ page, controls }) => {
      languageStore.writeSecondary('en');
      await renderRouter(routes, { initialUrl: page });
      for (const control of controls) {
        expect([control, await feelOf(control)]).toEqual([control, ['soft']]);
      }
    },
  );

  it('TC-APP-217 gives a round of road signs the click of a choice and the haptic of Svara', async () => {
    await renderRouter(routes, { initialUrl: '/signs/practice' });
    const id = String(screen.getByTestId(/^round-test-sign-/).props.testID).slice('round-'.length);
    const wrong = screen.getAllByRole('radio').find(({ props }) => props.testID !== `option-${id}`);
    expect(await feelOf(String(wrong?.props.testID))).toEqual(['rigid']);
    expect(await feelOf(`option-${id}`)).toEqual(['rigid']);
    expect(await feelOf('answer')).toEqual(['success']);
    expect(await feelOf('next')).toEqual(['soft']);
  });

  it('TC-APP-217 gives the choices of every part the same click', async () => {
    await renderRouter(routes, { initialUrl: '/settings' });
    for (const [row, choices] of [
      ['settings-secondary', ['secondary-en', 'secondary-none']],
      ['settings-speed', ['speed-0.75']],
    ] as const) {
      await feelOf(row);
      for (const choice of choices) {
        expect([choice, await feelOf(choice)]).toEqual([choice, ['rigid']]);
        // Chosen already, it changes nothing.
        expect([choice, await feelOf(choice)]).toEqual([choice, []]);
      }
      await feelOf(`${row.replace('settings-', '')}-sheet-done`);
    }
  });
});
