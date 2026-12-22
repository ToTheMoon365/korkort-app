// Error reports and official results through the app's real layout, router
// and local store, with the release of the test package (WP-024). The
// reports wait in the outbox until a sync sends them, which sync.test.tsx
// checks; the system test cases TC-APP-041 and TC-APP-043 check the sending
// on emulators against the pilot's server (WP-038).
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { parseRelease } from '@kortklar/content-schema';
import { waitingReports } from '@kortklar/local-store';
import { fireEvent, renderRouter, screen, within } from 'expo-router/testing-library';

import RootLayout from '../../app/_layout';
import * as releases from '../content/releases';
import { languageStore } from '../i18n/languageStore';
import { openStore } from '../store/StoreProvider';
import { clearStoredChoices, deleteStore, setDeviceLanguage } from '../test/device';

import { PracticeScreen } from './PracticeScreen';
import { PracticeSessionScreen } from './PracticeSessionScreen';
import { ProgressScreen } from './ProgressScreen';
import { ReportScreen } from './ReportScreen';
import { isTestDate, ResultReportScreen } from './ResultReportScreen';
import { StartScreen } from './StartScreen';

const routes = {
  _layout: RootLayout,
  index: StartScreen,
  progress: ProgressScreen,
  'practice/index': PracticeScreen,
  'practice/session': PracticeSessionScreen,
  report: ReportScreen,
  'result-report': ResultReportScreen,
};

/** The reports that the learner made, without the app's own session starts (WP-034). */
function learnerReports() {
  return waitingReports(openStore()).filter((report) => report.kind !== 'app-session');
}

async function press(name: string | RegExp) {
  await fireEvent.press(screen.getByRole('button', { name }));
}

const [testRelease] = releases
  .bundledReleases()
  .map(parseRelease)
  .filter((release) => release.package.id === 'test');
if (testRelease === undefined) throw new Error('The development build has no test package.');

/** A date such as 2027-03-31, some days from today in the device's time zone. */
function daysFromToday(days: number): string {
  const time = new Date();
  time.setDate(time.getDate() + days);
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${String(time.getFullYear())}-${pad(time.getMonth() + 1)}-${pad(time.getDate())}`;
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

describe('error report (SWR-APP-053, SWR-APP-054)', () => {
  it('TC-APP-041 TC-APP-177 keeps a report with the category, the comment and the content language shown, from a sheet over the answer', async () => {
    languageStore.writeSecondary('so');
    await renderRouter(routes, { initialUrl: '/practice' });
    await press('Testområde 2, 30 frågor');
    await fireEvent.press(screen.getByTestId('question-language-so'));
    await fireEvent.press(screen.getByTestId('option-b'));
    await press('Svara');
    await press('Rapportera fel');

    expect(screen.getByRole('header', { name: 'Rapportera ett fel' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Skicka' })).toBeDisabled();
    const sheet = screen.getByTestId('report-sheet');
    expect(within(sheet).getAllByRole('radio')).toHaveLength(5);
    await fireEvent.press(within(sheet).getByRole('radio', { name: 'Rätt svar är fel' }));
    const comment = screen.getByLabelText('Kommentar (valfri)');
    expect(comment).toHaveProp('maxLength', 500);
    await fireEvent.changeText(comment, 'x'.repeat(500));
    expect(screen.getByTestId('report-characters')).toHaveTextContent('500 av 500 tecken');
    await fireEvent.changeText(comment, '  Alternativ b borde vara rätt.  ');
    await press('Skicka');

    expect(screen.queryByTestId('report-sheet')).toBeNull();
    expect(screen.getByTestId('report-sent')).toHaveTextContent(
      'Tack! Rapporten skickas när appen är ansluten.',
    );
    const question = testRelease.questions.find((candidate) => candidate.id === 'test-q-2-01');
    expect(learnerReports()).toEqual([
      expect.objectContaining({
        kind: 'error-report',
        report: {
          questionId: 'test-q-2-01',
          contentVersion: question?.version,
          contentLanguage: 'so',
          category: 'wrong-answer',
          comment: 'Alternativ b borde vara rätt.',
        },
      }),
    ]);
  });
});

describe('official result (SWR-APP-056)', () => {
  it('TC-APP-043 keeps the date, licence category, attempt, result and readiness estimate', async () => {
    await renderRouter(routes, { initialUrl: '/progress' });
    await press('Rapportera provresultat');

    const yesterday = daysFromToday(-1);
    await fireEvent.changeText(screen.getByLabelText('Datum för provet (ÅÅÅÅ-MM-DD)'), yesterday);
    expect(
      screen.getByText(`Behörighet: ${testRelease.package.licenceCategory}`),
    ).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Minska försöksnumret' })).toBeDisabled();
    await press('Öka försöksnumret');
    await press('Minska försöksnumret');
    expect(screen.getByTestId('attempt')).toHaveTextContent('Försök nummer 1');
    expect(screen.getByRole('button', { name: 'Skicka' })).toBeDisabled();
    await fireEvent.press(screen.getByRole('radio', { name: 'Underkänd' }));
    await press('Skicka');

    expect(screen.getByText('Tack! Resultatet skickas när appen är ansluten.')).toBeOnTheScreen();
    expect(learnerReports()).toEqual([
      expect.objectContaining({
        kind: 'official-result',
        report: {
          testDate: yesterday,
          licenceCategory: testRelease.package.licenceCategory,
          attempt: 1,
          passed: false,
          // The learner has answered too few questions for an estimate.
          readiness: null,
        },
      }),
    ]);
  });

  it('refuses a test date in the future or one that is not a date', async () => {
    await renderRouter(routes, { initialUrl: '/result-report' });
    await fireEvent.press(screen.getByRole('radio', { name: 'Godkänd' }));

    await fireEvent.changeText(
      screen.getByLabelText('Datum för provet (ÅÅÅÅ-MM-DD)'),
      daysFromToday(1),
    );
    expect(
      screen.getByText('Skriv ett datum som 2027-03-31, idag eller tidigare.'),
    ).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Skicka' })).toBeDisabled();
  });

  it('takes only real dates of today or earlier', () => {
    expect(isTestDate('2026-12-11', '2026-12-12')).toBe(true);
    expect(isTestDate('2026-12-12', '2026-12-12')).toBe(true);
    expect(isTestDate('2026-12-13', '2026-12-12')).toBe(false);
    expect(isTestDate('2026-02-30', '2026-12-12')).toBe(false);
    expect(isTestDate('12/11/2026', '2026-12-12')).toBe(false);
  });
});
