// AI-coachen (S45) and the ways to it, through the app's real layout, router
// and local store, with the release of the test package (WP-151, D-180). A
// development build without the API's address has the test coach, so the
// coach opens after the AI notice without an account (D-177).
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { parseRelease } from '@kortklar/content-schema';
import { saveCoachExchange } from '@kortklar/local-store';
import { router } from 'expo-router';
import { act, fireEvent, renderRouter, screen, within } from 'expo-router/testing-library';

import RootLayout from '../../app/_layout';
import * as config from '../account/config';
import { acceptNotice } from '../coach/notice';
import * as releases from '../content/releases';
import * as testServer from '../signIn/testServer';
import { openStore } from '../store/StoreProvider';
import { clearStoredChoices, deleteStore, setDeviceLanguage } from '../test/device';

import { CoachConversationsScreen } from './CoachConversationsScreen';
import { CoachScreen } from './CoachScreen';
import { ExamStartScreen } from './ExamStartScreen';
import { PracticeScreen } from './PracticeScreen';
import { SignLibraryScreen } from './SignLibraryScreen';
import { StartScreen } from './StartScreen';

jest.mock('expo/fetch', () => ({ fetch: jest.fn() }));

const routes = {
  _layout: RootLayout,
  index: StartScreen,
  'practice/index': PracticeScreen,
  'exam/index': ExamStartScreen,
  'signs/index': SignLibraryScreen,
  'coach/index': CoachScreen,
  'coach/conversations': CoachConversationsScreen,
};

const [testRelease] = releases
  .bundledReleases()
  .map(parseRelease)
  .filter((release) => release.package.id === 'test');
if (testRelease === undefined) throw new Error('The development build has no test package.');

/** The question of the test package in Swedish. */
function textOf(area: number, number: number): string {
  return `Testfråga ${String(number)} i testområde ${String(area)}: vilket svar är rätt?`;
}

/** Keeps an answered coach question about a question of the test package, as the coach does. */
function asked(questionId: string, question: string, answer: string, at: Date) {
  saveCoachExchange(openStore(), 'test', questionId, {
    question,
    answer,
    sources: [],
    preview: true,
    askedAt: at.getTime(),
  });
}

const today = new Date(2026, 11, 22, 10, 0);
const morning = new Date(2026, 11, 22, 8, 30);
const yesterday = new Date(2026, 11, 21, 15, 0);

beforeEach(() => {
  jest.spyOn(releases, 'bundledReleases').mockReturnValue([testRelease]);
  clearStoredChoices();
  deleteStore();
  setDeviceLanguage('sv');
  jest.spyOn(config, 'apiUrl').mockReturnValue(undefined);
  jest.spyOn(testServer, 'inDevelopment').mockReturnValue(true);
  acceptNotice();
  jest.useFakeTimers({ now: today });
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

async function press(name: string | RegExp) {
  await fireEvent.press(screen.getByRole('button', { name }));
}

/** The conversations on the page, each named by its question and the learner's latest question. */
function cards(): string[] {
  return screen
    .queryAllByTestId('coach-conversation')
    .map((card) => String(card.props.accessibilityLabel));
}

function dayLines(): string[] {
  return screen.queryAllByTestId('coach-day').map((line) => String(line.props.children));
}

describe('AI-coachen (SWR-APP-235)', () => {
  it('TC-APP-192 shows the conversations newest first under their day, and opens the coach with the history', async () => {
    asked('test-q-1-01', 'Varför är A rätt?', 'Testregel 1.1 säger det.', yesterday);
    asked('test-q-3-01', 'Gäller det alltid?', 'Ja, enligt testregel 3.1.', morning);
    asked('test-q-3-01', 'Och på natten?', 'Även då.', new Date(2026, 11, 22, 9, 0));
    await renderRouter(routes, { initialUrl: '/practice' });
    await press('AI-coachen, 2 samtal');

    expect(screen.getByRole('header', { name: 'AI-coachen' })).toBeOnTheScreen();
    expect(screen.getByText('Läs coachens svar igen utan att fråga på nytt.')).toBeOnTheScreen();
    expect(
      within(screen.getByTestId('coach-conversations-part')).getByText('Övning'),
    ).toBeOnTheScreen();
    expect(dayLines()).toEqual(['I dag', 'I går']);
    expect(cards()).toEqual([
      `${textOf(3, 1)}, Du: Och på natten?`,
      `${textOf(1, 1)}, Du: Varför är A rätt?`,
    ]);

    // The conversation opens the coach about its question with its questions and answers.
    await press(`${textOf(3, 1)}, Du: Och på natten?`);
    expect(screen.getByTestId('coach')).toBeOnTheScreen();
    const sent = screen.getAllByTestId('coach-sent');
    expect(sent).toHaveLength(2);
    expect(sent[0]).toHaveAccessibleName('Din fråga: Gäller det alltid?');
    expect(sent[1]).toHaveAccessibleName('Din fråga: Och på natten?');
    expect(within(screen.getByTestId('coach-part')).getByText('Övning')).toBeOnTheScreen();
  });

  it('TC-APP-193 narrows the conversations to the search, regardless of capitals (SWR-APP-236)', async () => {
    asked('test-q-1-01', 'Varför är A rätt?', 'Testregel 1.1 säger det.', yesterday);
    asked('test-q-2-03', 'Vad betyder märket?', 'Det är en huvudled.', morning);
    asked('test-q-3-01', 'Gäller det alltid?', 'Ja, enligt testregel 3.1.', today);
    await renderRouter(routes, { initialUrl: '/coach/conversations' });
    const search = screen.getByLabelText('Sök i frågor och svar');

    await fireEvent.changeText(search, 'huvudled');
    expect(cards()).toEqual([`${textOf(2, 3)}, Du: Vad betyder märket?`]);
    await fireEvent.changeText(search, 'TESTOMRÅDE 1');
    expect(cards()).toEqual([`${textOf(1, 1)}, Du: Varför är A rätt?`]);
    await fireEvent.changeText(search, 'parkering');
    expect(cards()).toEqual([]);
    expect(screen.getByText('Inget samtal innehåller ”parkering”.')).toBeOnTheScreen();

    await press('Rensa sökningen');
    expect(cards()).toHaveLength(3);
  });

  it('TC-APP-194 offers all, road signs and the test areas with conversations (SWR-APP-237)', async () => {
    // The picture of test-q-2-01 is the first road sign of the test package.
    asked('test-q-2-01', 'Vad betyder märket?', 'Det är ett testmärke.', yesterday);
    asked('test-q-1-01', 'Varför är A rätt?', 'Testregel 1.1 säger det.', morning);
    asked('test-q-3-02', 'Och B?', 'B är fel enligt testregel 3.1.', today);
    await renderRouter(routes, { initialUrl: '/coach/conversations' });

    const names = ['Alla', 'Vägmärken', 'Testområde 1', 'Testområde 2', 'Testområde 3'];
    const choices = within(screen.getByTestId('conversations-choice')).getAllByRole('button');
    expect(choices).toHaveLength(names.length);
    choices.forEach((choice, index) => {
      expect(choice).toHaveAccessibleName(names[index]);
    });
    expect(screen.getByRole('button', { name: 'Alla', selected: true })).toBeOnTheScreen();
    for (const name of ['Vägmärken', 'Testområde 1', 'Testområde 2', 'Testområde 3']) {
      expect(screen.getByRole('button', { name, selected: false })).toBeOnTheScreen();
    }
    expect(cards()).toHaveLength(3);

    await press('Vägmärken');
    expect(screen.getByRole('button', { name: 'Vägmärken', selected: true })).toBeOnTheScreen();
    expect(cards()).toEqual([`${textOf(2, 1)}, Du: Vad betyder märket?`]);
    await press('Testområde 3');
    expect(cards()).toEqual([`${textOf(3, 2)}, Du: Och B?`]);
  });
});

describe('the ways to AI-coachen (SWR-APP-239)', () => {
  it('TC-APP-196 leads from Övning, the exam start and the road sign library, which shows the conversations about road signs', async () => {
    await renderRouter(routes, { initialUrl: '/practice' });
    // Without conversations, Övning shows the way in grey, and the other two show none.
    const row = screen.getByTestId('practice-coach');
    expect(row).toHaveAccessibleName('AI-coachen, Inga samtal med coachen än');
    expect(row).toBeDisabled();
    await act(() => {
      router.push('/exam');
    });
    expect(await screen.findByRole('header', { name: 'Prov' })).toBeOnTheScreen();
    expect(screen.queryByTestId('coach-conversations-link')).toBeNull();
    await act(() => {
      router.push('/signs');
    });
    expect(await screen.findByRole('header', { name: 'Vägmärken' })).toBeOnTheScreen();
    expect(screen.queryByTestId('coach-conversations-link')).toBeNull();

    // The learner asks the coach about a question with a road sign and about another.
    asked('test-q-2-01', 'Vad betyder märket?', 'Det är ett testmärke.', morning);
    asked('test-q-1-01', 'Varför är A rätt?', 'Testregel 1.1 säger det.', today);
    await act(() => {
      router.push('/practice');
    });
    expect(await screen.findByRole('button', { name: 'AI-coachen, 2 samtal' })).toBeEnabled();
    await act(() => {
      router.push('/exam');
    });
    expect(await screen.findByRole('button', { name: 'AI-coachen, 2 samtal' })).toBeOnTheScreen();
    await act(() => {
      router.push('/signs');
    });
    await press(/^AI-coachen, 1 samtal om vägmärken$/);

    expect(
      within(screen.getByTestId('coach-conversations-part')).getByText('Vägmärken'),
    ).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Vägmärken', selected: true })).toBeOnTheScreen();
    expect(cards()).toEqual([`${textOf(2, 1)}, Du: Vad betyder märket?`]);
  });
});
