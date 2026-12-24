// The secondary language and the switch on a question (D-117), through the
// app's real layout, router and local store, with the release of the test
// package, whose questions have all four languages. TC-APP-047 also runs on
// a device (WP-038).
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { parseRelease } from '@teoriproffs/content-schema';
import { within } from '@testing-library/react-native';
import { fireEvent, renderRouter, screen } from 'expo-router/testing-library';

import RootLayout from '../../app/_layout';
import * as releases from '../content/releases';
import { languageStore } from '../i18n/languageStore';
import { clearStoredChoices, deleteStore, setDeviceLanguage } from '../test/device';

import { ExamResultScreen } from './ExamResultScreen';
import { ExamReviewScreen } from './ExamReviewScreen';
import { ExamScreen } from './ExamScreen';
import { ExamSessionScreen } from './ExamSessionScreen';
import { PracticeScreen } from './PracticeScreen';
import { PracticeSessionScreen } from './PracticeSessionScreen';
import { SettingsScreen } from './SettingsScreen';
import { StartScreen } from './StartScreen';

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

async function press(name: string | RegExp) {
  await fireEvent.press(screen.getByRole('button', { name }));
}

const [testRelease] = releases
  .bundledReleases()
  .map(parseRelease)
  .filter((release) => release.package.id === 'test');
if (testRelease === undefined) throw new Error('The development build has no test package.');

function secondaryLanguages() {
  return within(screen.getByTestId('secondary-languages'));
}

function isChecked(name: string | RegExp): boolean {
  const radio = secondaryLanguages().getByRole('radio', { name });
  return (radio.props.accessibilityState as { checked?: boolean } | undefined)?.checked === true;
}

/** The release as the PO's bank is for now: its questions are in Swedish only. */
const swedishOnly = {
  ...testRelease,
  questions: testRelease.questions.map((question) => ({
    ...question,
    text: { sv: question.text.sv },
  })),
};
const notTranslated = 'Frågan finns inte översatt än, så den visas på svenska.';

/** The question on the screen, in one language. */
function textShown(language: 'sv' | 'ar'): string | undefined {
  const id = String(screen.getByTestId(/^question-test-q-/).props.testID).replace('question-', '');
  return testRelease?.questions.find((question) => question.id === id)?.text[language];
}

/** Starts a whole exam from Prov. */
async function startExam() {
  await renderRouter(routes, { initialUrl: '/exam' });
  await press('Starta ett helt prov');
  await press('Starta provet');
}

/** From the settings to the first question of test area 1. */
async function practiseFromSettings() {
  await press('Tillbaka');
  await press(/^Övning, /);
  await press('Testområde 1, 30 frågor');
}

beforeEach(() => {
  jest.spyOn(releases, 'bundledReleases').mockReturnValue([testRelease]);
  clearStoredChoices();
  deleteStore();
  setDeviceLanguage('sv');
  jest.spyOn(Math, 'random').mockReturnValue(0);
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('the secondary language (SWR-APP-145, SWR-APP-062)', () => {
  it('TC-APP-111 TC-APP-172 offers one secondary language other than the primary one, or none, with one button that names the other language', async () => {
    await renderRouter(routes, { initialUrl: '/settings' });

    expect(isChecked('Inget')).toBe(true);
    expect(
      secondaryLanguages()
        .getAllByRole('radio')
        .map((radio) => String(radio.props.testID)),
    ).toEqual(['secondary-none', 'secondary-en', 'secondary-ar', 'secondary-so']);

    await practiseFromSettings();
    expect(screen.getByTestId(/^question-test-q-1-/)).toBeOnTheScreen();
    expect(screen.queryByTestId(/^question-language-/)).not.toBeOnTheScreen();

    await press('Avsluta');
    await press('Tillbaka');
    await fireEvent.press(screen.getByTestId('settings'));
    await fireEvent.press(secondaryLanguages().getByRole('radio', { name: /English/ }));
    expect(isChecked(/English/)).toBe(true);
    await fireEvent.press(secondaryLanguages().getByRole('radio', { name: /العربية/ }));
    expect(isChecked(/العربية/)).toBe(true);
    expect(isChecked(/English/)).toBe(false);
    expect(isChecked('Inget')).toBe(false);

    await practiseFromSettings();
    // One round button names the other language: AR while the question shows in Swedish (SWR-APP-216).
    expect(screen.getByRole('button', { name: 'العربية' })).toHaveProp(
      'testID',
      'question-language-ar',
    );
    expect(screen.queryByTestId('question-language-sv')).not.toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId('question-language-ar'));
    expect(screen.getByTestId('question-language-sv')).toBeOnTheScreen();
  });

  it('TC-APP-172 keeps the language button on a question without the secondary language, and says that it is not translated', async () => {
    languageStore.writeSecondary('ar');
    jest.mocked(releases.bundledReleases).mockReturnValue([swedishOnly]);
    await renderRouter(routes, { initialUrl: '/practice' });
    await press('Testområde 2, 30 frågor');
    const swedish = testRelease.questions.find((question) => question.id === 'test-q-2-01')?.text
      .sv;

    await fireEvent.press(screen.getByTestId('question-language-ar'));

    expect(screen.getByText(notTranslated)).toBeOnTheScreen();
    expect(screen.getByRole('header', { name: swedish })).toBeOnTheScreen();
    expect(screen.getByTestId('question-language-ar')).toBeOnTheScreen();
  });

  it('TC-APP-172 switches a question of an exam with the same button, and keeps the answer', async () => {
    languageStore.writeSecondary('ar');
    await startExam();
    await fireEvent.press(screen.getByTestId('option-a'));

    await fireEvent.press(screen.getByTestId('question-language-ar'));

    expect(screen.getByRole('header', { name: textShown('ar') })).toBeOnTheScreen();
    expect(screen.getByTestId('question-language-sv')).toBeOnTheScreen();
    expect(screen.getByTestId('option-a')).toBeChecked();
    // The next question starts in Swedish again.
    await press('Nästa');
    expect(screen.getByRole('header', { name: textShown('sv') })).toBeOnTheScreen();
  });

  it('TC-APP-172 keeps the language button on every question of an exam and of its review', async () => {
    languageStore.writeSecondary('ar');
    jest.mocked(releases.bundledReleases).mockReturnValue([swedishOnly]);
    await startExam();

    await fireEvent.press(screen.getByTestId('question-language-ar'));
    expect(screen.getByText(notTranslated)).toBeOnTheScreen();
    expect(screen.getByRole('header', { name: textShown('sv') })).toBeOnTheScreen();
    await press('Hoppa över');
    expect(screen.queryByText(notTranslated)).toBeNull();
    expect(screen.getByTestId('question-language-ar')).toBeOnTheScreen();

    await press('Översikt');
    await press('Lämna in provet');
    await fireEvent.press(screen.getByTestId('confirm-submit'));
    await press(/^Fel svar, /);
    await fireEvent.press(screen.getByTestId('question-language-ar'));
    expect(screen.getByText(notTranslated)).toBeOnTheScreen();
    await press('Nästa');
    expect(screen.queryByText(notTranslated)).toBeNull();
    expect(screen.getByTestId('question-language-ar')).toBeOnTheScreen();
  });

  it('TC-APP-172 shows no language button in an exam without a secondary language', async () => {
    await startExam();
    expect(screen.getByTestId('mark-question')).toBeOnTheScreen();
    expect(screen.queryByTestId(/^question-language-/)).toBeNull();
  });

  it('TC-APP-047 switches the question and its explanation to Somali and back, keeping the answer', async () => {
    languageStore.writeSecondary('so');
    const question = testRelease.questions.find((candidate) => candidate.id === 'test-q-2-01');
    if (question === undefined) throw new Error('The test package has no question test-q-2-01.');
    const optionB = question.options.find((option) => option.id === 'b');
    const swedish = question.text.sv;
    const somali = question.text.so;
    if (optionB?.explanation?.so === undefined || somali === undefined) {
      throw new Error('test-q-2-01 needs Somali texts and an explanation of option b.');
    }

    await renderRouter(routes, { initialUrl: '/practice' });
    await press('Testområde 2, 30 frågor');
    expect(screen.getByRole('header', { name: swedish })).toBeOnTheScreen();

    await fireEvent.press(screen.getByTestId('option-b'));
    await press('Svara');
    const answered = () =>
      screen.getAllByTestId(/^option-b-(right|wrong)$/, { includeHiddenElements: true });
    expect(answered()).toHaveLength(1);

    await fireEvent.press(screen.getByTestId('question-language-so'));
    expect(screen.getByRole('header', { name: somali })).toBeOnTheScreen();
    expect(screen.getByText(optionB.explanation.so)).toBeOnTheScreen();
    expect(answered()).toHaveLength(1);

    await fireEvent.press(screen.getByTestId('question-language-sv'));
    expect(screen.getByRole('header', { name: swedish })).toBeOnTheScreen();
    expect(answered()).toHaveLength(1);
  });
});
