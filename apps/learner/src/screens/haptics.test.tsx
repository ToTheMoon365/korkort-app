// The haptic of Svara, those of an exam and the setting that turns the app's
// haptics off (D-176, D-186), through the app's router and store with the
// test package.
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { parseRelease } from '@kortklar/content-schema';
import { act, fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import Storage from 'expo-sqlite/kv-store';
import { Platform } from 'react-native';

import RootLayout from '../../app/_layout';
import * as releases from '../content/releases';
import { languageStore } from '../i18n/languageStore';
import { clearStoredChoices, deleteStore, setDeviceLanguage } from '../test/device';
import { beginExam } from '../test/exams';

import { ExamResultScreen } from './ExamResultScreen';
import { ExamReviewScreen } from './ExamReviewScreen';
import { ExamScreen } from './ExamScreen';
import { ExamSessionScreen } from './ExamSessionScreen';
import { PracticeScreen } from './PracticeScreen';
import { PracticeSessionScreen } from './PracticeSessionScreen';
import { SettingsScreen } from './SettingsScreen';
import { StartScreen } from './StartScreen';

jest.mock('expo-haptics', () => ({
  __esModule: true,
  notificationAsync: jest.fn(() => Promise.resolve()),
  selectionAsync: jest.fn(() => Promise.resolve()),
  impactAsync: jest.fn(() => Promise.resolve()),
  performAndroidHapticsAsync: jest.fn(() => Promise.resolve()),
  NotificationFeedbackType: { Success: 'success', Warning: 'warning', Error: 'error' },
  ImpactFeedbackStyle: { Light: 'light', Rigid: 'rigid', Soft: 'soft' },
  AndroidHaptics: { Keyboard_Tap: 'keyboard-tap', Long_Press: 'long-press' },
}));

const haptics = jest.requireMock<{
  notificationAsync: jest.Mock;
  selectionAsync: jest.Mock;
  impactAsync: jest.Mock;
  performAndroidHapticsAsync: jest.Mock;
}>('expo-haptics');

const routes = {
  _layout: RootLayout,
  index: StartScreen,
  settings: SettingsScreen,
  'exam/index': ExamScreen,
  'exam/session': ExamSessionScreen,
  'exam/result': ExamResultScreen,
  'exam/review': ExamReviewScreen,
  'practice/index': PracticeScreen,
  'practice/session': PracticeSessionScreen,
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
  haptics.notificationAsync.mockClear();
  haptics.selectionAsync.mockClear();
  haptics.impactAsync.mockClear();
  haptics.performAndroidHapticsAsync.mockClear();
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
  haptics.impactAsync.mockClear();
  haptics.selectionAsync.mockClear();
  await fireEvent.press(screen.getByTestId(testID));
  return [
    ...haptics.impactAsync.mock.calls.map(([style]) => style),
    ...haptics.selectionAsync.mock.calls.map(() => 'tick'),
  ];
}

/** Starts a whole exam from Prov. */
async function startExam() {
  await renderRouter(routes, { initialUrl: '/exam' });
  await fireEvent.press(screen.getByRole('button', { name: 'Starta ett helt prov' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Starta provet' }));
}

describe('haptics', () => {
  it('TC-APP-183 gives Svara its own haptic for a right and for a wrong answer', async () => {
    await renderRouter(routes, { initialUrl: '/practice/session' });

    await answerShown(true);
    expect(haptics.notificationAsync).toHaveBeenLastCalledWith('success');

    await fireEvent.press(screen.getByRole('button', { name: 'Nästa fråga' }));
    await answerShown(false);
    expect(haptics.notificationAsync).toHaveBeenLastCalledWith('warning');
    expect(haptics.notificationAsync).toHaveBeenCalledTimes(2);
  });

  it('TC-APP-184 turns the haptics off in Inställningar and keeps the choice', async () => {
    await renderRouter(routes, { initialUrl: '/settings' });
    expect(screen.getByTestId('haptics-on')).toBeChecked();

    await fireEvent.press(screen.getByTestId('haptics-off'));

    expect(screen.getByTestId('haptics-off')).toBeChecked();
    expect(Storage.getItemSync('haptics')).toBe('off');
    expect(haptics.selectionAsync).not.toHaveBeenCalled();
  });

  it('TC-APP-184 gives no haptic for Svara or Spara once the haptics are off', async () => {
    Storage.setItemSync('haptics', 'off');
    await renderRouter(routes, { initialUrl: '/practice/session' });

    await fireEvent.press(screen.getByRole('togglebutton', { name: 'Spara frågan' }));
    await answerShown(true);

    expect(haptics.selectionAsync).not.toHaveBeenCalled();
    expect(haptics.notificationAsync).not.toHaveBeenCalled();
  });

  it('TC-APP-212 gives every answer of an exam the same click, and Nästa, Föregående and Hoppa över the same thud', async () => {
    await startExam();

    await choose(true);
    expect(haptics.impactAsync.mock.calls).toEqual([['rigid']]);
    // The same option again changes nothing, and a wrong one feels the same as the right one.
    await choose(true);
    expect(haptics.impactAsync).toHaveBeenCalledTimes(1);
    await choose(false);
    expect(haptics.impactAsync.mock.calls).toEqual([['rigid'], ['rigid']]);

    haptics.impactAsync.mockClear();
    await press('Nästa');
    expect(haptics.impactAsync.mock.calls).toEqual([['soft']]);
    await press('Föregående');
    expect(haptics.impactAsync.mock.calls).toEqual([['soft'], ['soft']]);
    // After a right answer, Nästa feels as it does after a wrong one.
    await choose(true);
    haptics.impactAsync.mockClear();
    await press('Nästa');
    await press('Hoppa över');
    expect(haptics.impactAsync.mock.calls).toEqual([['soft'], ['soft']]);
    // Föregående waits on the first question, and gives none there.
    await press('Föregående');
    await press('Föregående');
    haptics.impactAsync.mockClear();
    await press('Föregående');
    expect(haptics.impactAsync).not.toHaveBeenCalled();
    // Neither of the haptics of a right and of a wrong answer in practice.
    expect(haptics.notificationAsync).not.toHaveBeenCalled();
  });

  it('TC-APP-212 uses the haptics of the phone on Android', async () => {
    jest.replaceProperty(Platform, 'OS', 'android');
    await startExam();

    await choose(false);
    await press('Nästa');
    await press('Hoppa över');
    await press('Föregående');

    expect(haptics.performAndroidHapticsAsync.mock.calls).toEqual([
      ['keyboard-tap'],
      ['long-press'],
      ['long-press'],
      ['long-press'],
    ]);
    expect(haptics.impactAsync).not.toHaveBeenCalled();
  });

  it('TC-APP-212 gives an exam no haptic once the haptics are off', async () => {
    Storage.setItemSync('haptics', 'off');
    await startExam();

    await choose(true);
    await press('Nästa');
    await press('Hoppa över');
    await press('Föregående');

    expect(haptics.impactAsync).not.toHaveBeenCalled();
    expect(haptics.selectionAsync).not.toHaveBeenCalled();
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

  it('gives the round tools of practice a light tick', async () => {
    languageStore.writeSecondary('en');
    await renderRouter(routes, { initialUrl: '/practice/session' });

    for (const tool of ['question-language-en', 'save-question', 'read-aloud']) {
      expect([tool, await feelOf(tool)]).toEqual([tool, ['tick']]);
    }
  });
});
