// The coach through the app's real layout, router and local store, with the
// release of the test package (WP-022). A stand-in for the API's coach route
// answers with the events that the gateway streams (services/api/src/coach.ts).
// The system test cases check the same against the gateway with recorded
// model responses (WP-038).
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import type { CoachEvent } from '@teoriproffs/coach/protocol';
import { parseRelease } from '@teoriproffs/content-schema';
import { fetch as streamingFetch } from 'expo/fetch';
import { act, fireEvent, renderRouter, screen, waitFor, within } from 'expo-router/testing-library';

import { AppState, type AppStateStatus } from 'react-native';
import * as Reanimated from 'react-native-reanimated';

import RootLayout from '../../app/_layout';
import * as config from '../account/config';
import { thinkingTime, wordTime } from '../coach/testCoach';
import { writeHaptics } from '../design/haptics';
import * as releases from '../content/releases';
import { languageStore } from '../i18n/languageStore';
import * as testServer from '../account/testServer';
import { eventLines, streamedResponse, type CoachCall, type StreamPart } from '../test/coach';
import { openStore } from '../store/StoreProvider';
import {
  clearStoredChoices,
  deleteStore,
  grantAccess,
  lockAsTheApp,
  secureItems,
  setDeviceLanguage,
} from '../test/device';
import { takeHaptics } from '../test/haptics';

import { CoachScreen } from './CoachScreen';
import { ExamResultScreen } from './ExamResultScreen';
import { ExamReviewScreen } from './ExamReviewScreen';
import { ExamSessionScreen } from './ExamSessionScreen';
import { ExamScreen } from './ExamScreen';
import { PracticeScreen } from './PracticeScreen';
import { PracticeSessionScreen } from './PracticeSessionScreen';
import { ProgressScreen } from './ProgressScreen';
import { ProvisionScreen } from './ProvisionScreen';
import { PurchaseScreen } from './PurchaseScreen';
import { SignInScreen } from './SignInScreen';
import { StartScreen } from './StartScreen';

jest.mock('expo/fetch', () => ({ fetch: jest.fn() }));

const routes = {
  _layout: RootLayout,
  index: StartScreen,
  coach: CoachScreen,
  progress: ProgressScreen,
  purchase: PurchaseScreen,
  'sign-in': SignInScreen,
  'practice/index': PracticeScreen,
  'practice/session': PracticeSessionScreen,
  'practice/provision': ProvisionScreen,
  'exam/index': ExamScreen,
  'exam/session': ExamSessionScreen,
  'exam/result': ExamResultScreen,
  'exam/review': ExamReviewScreen,
};

const [testRelease] = releases
  .bundledReleases()
  .map(parseRelease)
  .filter((release) => release.package.id === 'test');
if (testRelease === undefined) throw new Error('The development build has no test package.');

const unavailable =
  'Coachen är inte tillgänglig just nu. Försök igen senare. Allt annat i appen fungerar som vanligt.';
const limitReached = 'Du har ställt dagens alla frågor till coachen. Du kan fråga igen imorgon.';

let calls: CoachCall[];
let signals: AbortSignal[];
/** The answers of the stand-in, one per question, in turn: a response, or no network. */
let answers: ({ status: number; parts: StreamPart[] } | 'offline')[];

function respond(status: number, parts: StreamPart[] = []) {
  answers.push({ status, parts });
}

function answerWith(events: CoachEvent[]) {
  respond(200, [{ data: eventLines(events) }]);
}

beforeEach(() => {
  jest.spyOn(releases, 'bundledReleases').mockReturnValue([testRelease]);
  clearStoredChoices();
  deleteStore();
  setDeviceLanguage('sv');
  jest.spyOn(Math, 'random').mockReturnValue(0);
  jest.spyOn(config, 'apiUrl').mockReturnValue('https://api.teoriproffs.test');
  secureItems().set('session.token', 'session-token');
  secureItems().set('session.email', 'learner@example.org');
  grantAccess();
  calls = [];
  signals = [];
  answers = [];
  // The sync of the app (WP-026) finds no API, as when the device is offline,
  // and study goes on without it.
  globalThis.fetch = jest.fn(() => Promise.reject(new TypeError('Network request failed')));
  jest.mocked(streamingFetch).mockImplementation((url, init) => {
    const headers = (init?.headers ?? {}) as Record<string, string>;
    calls.push({
      url: typeof url === 'string' ? url : 'not a string',
      authorization: headers.authorization,
      body: typeof init?.body === 'string' ? (JSON.parse(init.body) as unknown) : init?.body,
    });
    if (init?.signal) signals.push(init.signal);
    const next = answers.shift() ?? 'offline';
    if (next === 'offline') return Promise.reject(new TypeError('Network request failed'));
    return Promise.resolve(
      streamedResponse(next.status, next.parts) as unknown as Awaited<
        ReturnType<typeof streamingFetch>
      >,
    );
  });
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

async function press(name: string | RegExp, role: 'button' | 'link' = 'button') {
  await fireEvent.press(screen.getByRole(role, { name }));
}

/** Lets the given time pass on the device's clock and its timers. */
async function wait(ms: number) {
  await act(async () => {
    await jest.advanceTimersByTimeAsync(ms);
  });
}

/** Answers the first question of test area 2 in practice, which shows its explanation. */
async function practiseOneQuestion(initialUrl = '/practice') {
  await renderRouter(routes, { initialUrl });
  if (initialUrl === '/') await press(/^Övning, /);
  await press('Testområde 2, 30 frågor');
  await fireEvent.press(screen.getByTestId('option-b'));
  await press('Svara');
}

/** Opens the coach from the explanation and acknowledges the AI notice. */
async function openCoach() {
  await press('Fråga coachen');
  await press('Jag förstår');
}

async function ask(text: string) {
  await fireEvent.changeText(screen.getByLabelText('Vad undrar du om frågan?'), text);
  await press('Skicka');
}

/** The question on the screen. */
function shownQuestion(): string {
  const card = screen.getByTestId(/^question-test-q-/);
  return String(card.props.testID).replace(/^question-/, '');
}

describe("the coach's question and scope (SWR-APP-222)", () => {
  it('TC-APP-178 says what the coach answers about, and shows the question with its right answer', async () => {
    await practiseOneQuestion();
    await press('Fråga coachen');

    expect(screen.getByTestId('coach-part')).toHaveTextContent('Övning');
    expect(screen.getByRole('header', { name: 'Fråga coachen' })).toBeOnTheScreen();
    expect(screen.getByTestId('coach-scope')).toHaveTextContent(
      'Coachen svarar bara om frågan och teorin för körkortet.',
    );
    const subject = within(screen.getByTestId('coach-subject'));
    expect(subject.getByText('Frågan')).toBeOnTheScreen();
    expect(subject.getByText('Testfråga 1 i testområde 2: vilket svar är rätt?')).toBeOnTheScreen();
    expect(subject.getByLabelText('Rätt svar: Svar A')).toBeOnTheScreen();
    await press('Jag förstår');
    // The question and its right answer stay over the conversation.
    expect(screen.getByLabelText('Rätt svar: Svar A')).toBeOnTheScreen();
    const field = screen.getByLabelText('Vad undrar du om frågan?');
    expect(field).toHaveProp('placeholder', 'Vad undrar du om frågan?');
    // The count of characters shows while the learner writes.
    expect(screen.queryByTestId('coach-characters')).toBeNull();
    await fireEvent.changeText(field, 'Varför?');
    expect(screen.getByTestId('coach-characters')).toHaveTextContent('7 av 500 tecken');
  });

  it("takes the exam's tag when the exam review opens it", async () => {
    await renderRouter(routes, { initialUrl: '/' });
    await press(/^Prov, /);
    await press('Starta ett helt prov');
    await press('Starta provet');
    await fireEvent.press(screen.getByTestId('open-overview'));
    await press('Lämna in provet');
    await fireEvent.press(screen.getByTestId('confirm-submit'));
    await press(/^Fel svar, /);
    await press('Fråga coachen');

    expect(screen.getByTestId('coach-part')).toHaveTextContent('Prov');
    expect(screen.getByTestId('coach-scope')).toBeOnTheScreen();
  });
});

describe('asking the coach (SWR-APP-035, SWR-APP-036)', () => {
  it('TC-APP-028 asks about a practice question in the content language shown, with at most 500 characters', async () => {
    languageStore.writeSecondary('ar');
    answerWith([
      { type: 'text', text: 'لأن القاعدة تنطبق هنا.' },
      { type: 'end', questionsLeft: 19 },
    ]);
    await practiseOneQuestion();
    await fireEvent.press(screen.getByTestId('question-language-ar'));
    await openCoach();

    // The question that the coach is about, in Arabic.
    expect(
      screen.getByText('سؤال الاختبار 1 في مجال الاختبار 2: ما الإجابة الصحيحة؟'),
    ).toBeOnTheScreen();
    const field = screen.getByLabelText('Vad undrar du om frågan?');
    expect(field).toHaveProp('maxLength', 500);
    await fireEvent.changeText(field, 'x'.repeat(500));
    expect(screen.getByTestId('coach-characters')).toHaveTextContent('500 av 500 tecken');
    await ask('  لماذا لا تنطبق قاعدة اليمين هنا؟  ');

    expect(await screen.findByText('لأن القاعدة تنطبق هنا.')).toBeOnTheScreen();
    expect(calls).toEqual([
      {
        url: 'https://api.teoriproffs.test/api/coach',
        authorization: 'Bearer session-token',
        body: {
          packageId: 'test',
          release: testRelease.number,
          questionId: 'test-q-2-01',
          language: 'ar',
          text: 'لماذا لا تنطبق قاعدة اليمين هنا؟',
        },
      },
    ]);
  });

  it('TC-APP-028 asks about a question in the review of an exam in the content language shown', async () => {
    languageStore.writeSecondary('ar');
    answerWith([
      { type: 'text', text: 'لأن القاعدة تنطبق هنا.' },
      { type: 'end', questionsLeft: 19 },
    ]);
    await renderRouter(routes, { initialUrl: '/' });
    await press(/^Prov, /);
    await press('Starta ett helt prov');
    await press('Starta provet');
    await fireEvent.press(screen.getByTestId('open-overview'));
    await press('Lämna in provet');
    await fireEvent.press(screen.getByTestId('confirm-submit'));
    await press(/^Fel svar, /);
    const questionId = shownQuestion();
    await fireEvent.press(screen.getByTestId('question-language-ar'));
    await openCoach();
    await ask('لماذا؟');

    expect(await screen.findByText('لأن القاعدة تنطبق هنا.')).toBeOnTheScreen();
    expect(calls.map((call) => call.body)).toEqual([
      expect.objectContaining({ questionId, language: 'ar', text: 'لماذا؟' }),
    ]);
  });

  it('asks a signed-out learner to sign in first', async () => {
    // Practice needs a signed-in account (SWR-APP-001), so the coach is
    // opened for a question directly, as after a sign-out on the way.
    secureItems().clear();
    await renderRouter(routes, {
      initialUrl: '/coach?package=test&question=test-q-2-01&language=sv',
    });

    expect(screen.getByText('Logga in för att fråga coachen.')).toBeOnTheScreen();
    expect(screen.queryByLabelText('Vad undrar du om frågan?')).toBeNull();
    await press('Logga in');
    expect(screen.getByLabelText('E-postadress')).toBeOnTheScreen();
  });

  it("TC-APP-185 says in a release build without the API's address that the coach opens with the pilot's server (D-116)", async () => {
    jest.spyOn(config, 'apiUrl').mockReturnValue(undefined);
    jest.spyOn(testServer, 'inDevelopment').mockReturnValue(false);
    await practiseOneQuestion();
    await press('Fråga coachen');

    expect(screen.getByText('Coachen öppnar när pilotens server är i drift.')).toBeOnTheScreen();
    expect(screen.queryByLabelText('Vad undrar du om frågan?')).toBeNull();
  });
});

describe('the answer (SWR-APP-037, SWR-APP-038)', () => {
  it('TC-APP-029 shows the first part of the answer when it arrives and adds each further part', async () => {
    jest.useFakeTimers();
    const parts = ['Högerregeln', ' gäller', ' i korsningar', ' utan', ' vägmärken.'];
    respond(200, [
      ...parts.map((text) => ({ data: eventLines([{ type: 'text', text }]), pauseMs: 500 })),
      { data: eventLines([{ type: 'end', questionsLeft: 19 }]) },
    ]);
    await practiseOneQuestion();
    await openCoach();
    await ask('Varför gäller högerregeln här?');

    await wait(499);
    expect(screen.queryByTestId('coach-text')).toBeNull();
    expect(screen.getByLabelText('Coachen svarar …')).toBeOnTheScreen();
    for (let count = 1; count <= parts.length; count += 1) {
      await wait(count === 1 ? 1 : 500);
      expect(screen.getByTestId('coach-text')).toHaveTextContent(parts.slice(0, count).join(''));
    }
    await wait(0);
    expect(screen.queryByLabelText('Coachen svarar …')).toBeNull();
  });

  it('TC-APP-030 shows the provisions that the answer cites, and opens the wording of each', async () => {
    answerWith([
      { type: 'text', text: 'Läs de här bestämmelserna.' },
      { type: 'source', provisionId: 'testforordningen-1-1' },
      { type: 'source', provisionId: 'testforordningen-1-2' },
      { type: 'end', questionsLeft: 19 },
    ]);
    await practiseOneQuestion();
    await openCoach();
    await ask('Vilken regel gäller?');
    await screen.findByText('Läs de här bestämmelserna.');

    for (const section of ['1 kap. 1 §', '1 kap. 2 §']) {
      await press(`Testförordningen (2026:1) ${section}`, 'link');
      expect(
        screen.getByText(
          `Detta är den påhittade lydelsen av ${section} i Testförordningen (2026:1). Den finns bara för att testa appen.`,
        ),
      ).toBeOnTheScreen();
      await press('Tillbaka');
    }
  });

  it('drops an answer that the coach declines, and keeps the question', async () => {
    answerWith([
      { type: 'text', text: 'Det här' },
      { type: 'error', error: 'declined', questionsLeft: 19 },
    ]);
    await practiseOneQuestion();
    await openCoach();
    await ask('En fråga som coachen avböjer');

    expect(
      await screen.findByText(
        'Coachen kan inte svara på den frågan. Försök att fråga på ett annat sätt.',
      ),
    ).toBeOnTheScreen();
    expect(screen.queryByText('Det här')).toBeNull();
    expect(screen.getByLabelText('Vad undrar du om frågan?')).toHaveProp(
      'value',
      'En fråga som coachen avböjer',
    );
  });
});

describe('the AI notice and label (SWR-APP-039, SWR-APP-040)', () => {
  it('TC-APP-031 asks a new learner to acknowledge the AI notice once, and labels every answer', async () => {
    answerWith([
      { type: 'text', text: 'Svar ett.' },
      { type: 'end', questionsLeft: 19 },
    ]);
    answerWith([
      { type: 'text', text: 'Svar två.' },
      { type: 'end', questionsLeft: 18 },
    ]);
    await practiseOneQuestion();
    await press('Fråga coachen');

    expect(screen.getByRole('header', { name: 'Svaren skapas av AI' })).toBeOnTheScreen();
    expect(screen.queryByLabelText('Vad undrar du om frågan?')).toBeNull();
    await press('Jag förstår');
    await ask('Första frågan?');
    await screen.findByText('Svar ett.');
    await ask('Andra frågan?');
    await screen.findByText('Svar två.');

    expect(screen.getAllByText('Svar skapat av AI')).toHaveLength(2);
    await press('Tillbaka');
    await press('Fråga coachen');
    expect(screen.queryByText('Svaren skapas av AI')).toBeNull();
    expect(screen.getByLabelText('Vad undrar du om frågan?')).toBeOnTheScreen();
  });
});

describe('coach questions left (SWR-APP-041)', () => {
  it('TC-APP-032 counts down the questions left and says when the daily limit is reached', async () => {
    for (const left of [2, 1, 0]) {
      answerWith([
        { type: 'text', text: `Svar med ${String(left)} kvar.` },
        { type: 'end', questionsLeft: left },
      ]);
    }
    answerWith([{ type: 'error', error: 'daily-limit', questionsLeft: 0 }]);
    await practiseOneQuestion();
    await openCoach();

    for (const [left, count] of [
      [2, '2 frågor kvar idag'],
      [1, '1 fråga kvar idag'],
      [0, '0 frågor kvar idag'],
    ] as const) {
      expect(screen.queryByText(limitReached)).toBeNull();
      await ask('Varför?');
      await screen.findByText(`Svar med ${String(left)} kvar.`);
      expect(screen.getByTestId('questions-left')).toHaveTextContent(count);
    }
    expect(screen.getByText(limitReached)).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Skicka' })).toBeDisabled();

    // A new visit the same day learns of the limit from the gateway.
    await press('Tillbaka');
    await press('Fråga coachen');
    await ask('En fjärde fråga?');
    expect(await screen.findByText(limitReached)).toBeOnTheScreen();
    expect(screen.getByTestId('questions-left')).toHaveTextContent('0 frågor kvar idag');
  });
});

describe('the typing dots (SWR-APP-230)', () => {
  /** The three dots in the coach's bubble, which the screen reader does not read. */
  function dots() {
    return screen.getAllByTestId('coach-typing-dot', { includeHiddenElements: true });
  }

  it('TC-APP-187 shows three dots that rise in turn until the first part of the answer arrives', async () => {
    jest.useFakeTimers();
    respond(200, [
      { data: eventLines([{ type: 'text', text: 'Högerregeln gäller.' }]), pauseMs: 800 },
      { data: eventLines([{ type: 'end', questionsLeft: 19 }]) },
    ]);
    await practiseOneQuestion();
    await openCoach();
    await ask('Varför?');

    await wait(799);
    expect(screen.getByTestId('coach-typing')).toHaveAccessibleName('Coachen svarar …');
    expect(dots()).toHaveLength(3);
    // They move, from faint at the bottom.
    for (const dot of dots()) expect(dot).toHaveStyle({ opacity: 0.35 });
    expect(screen.queryByTestId('coach-text')).toBeNull();

    await wait(1);
    expect(screen.queryByTestId('coach-typing')).toBeNull();
    expect(screen.getByTestId('coach-text')).toHaveTextContent('Högerregeln gäller.');
  });

  it('TC-APP-187 keeps the dots still with reduced motion', async () => {
    jest.useFakeTimers();
    jest.spyOn(Reanimated, 'useReducedMotion').mockReturnValue(true);
    respond(200, [
      { data: eventLines([{ type: 'text', text: 'Högerregeln gäller.' }]), pauseMs: 800 },
      { data: eventLines([{ type: 'end', questionsLeft: 19 }]) },
    ]);
    await practiseOneQuestion();
    await openCoach();
    await ask('Varför?');

    await wait(400);
    expect(dots()).toHaveLength(3);
    for (const dot of dots())
      expect(dot).toHaveStyle({ opacity: 0.7, transform: [{ translateY: -0 }] });
  });
});

describe('the haptics of the coach (SWR-APP-232)', () => {
  it('TC-APP-189 gives Skicka the haptic of a button and a whole answer the success haptic, unless Vibrationer is off', async () => {
    for (let count = 0; count < 2; count += 1) {
      respond(200, [
        { data: eventLines([{ type: 'text', text: 'Högerregeln gäller.' }]), pauseMs: 300 },
        { data: eventLines([{ type: 'end', questionsLeft: 19 }]) },
      ]);
    }
    jest.useFakeTimers();
    await practiseOneQuestion();
    await openCoach();
    takeHaptics();

    await ask('Varför?');
    expect(takeHaptics()).toEqual(['soft']);
    await wait(300);
    expect(screen.getByTestId('questions-left')).toHaveTextContent('19 frågor kvar idag');
    expect(takeHaptics()).toEqual(['success']);

    writeHaptics(false);
    await ask('Och sedan?');
    await wait(300);
    expect(screen.getAllByTestId('coach-answer')).toHaveLength(2);
    expect(takeHaptics()).toEqual([]);
  });
});

describe('the history of the coach (SWR-APP-233)', () => {
  /** The lines with the days in the conversation, from the top. */
  function dayLines(): string[] {
    return screen.getAllByTestId('coach-day').map((line) => String(line.props.children));
  }

  it('TC-APP-190 shows the earlier questions and answers of the question under their day, without asking again', async () => {
    answerWith([
      { type: 'text', text: 'Läs bestämmelsen.' },
      { type: 'source', provisionId: 'testforordningen-1-1' },
      { type: 'end', questionsLeft: 19 },
    ]);
    answerWith([
      { type: 'text', text: 'Sedan gäller högerregeln.' },
      { type: 'end', questionsLeft: 18 },
    ]);
    jest.useFakeTimers({ now: new Date(2026, 11, 22, 10, 0) });
    await practiseOneQuestion();
    await openCoach();
    await ask('Vilken regel gäller?');
    await wait(0);
    await ask('Och sedan?');
    await wait(0);
    expect(dayLines()).toEqual(['Idag']);

    // The coach opens again for the question, with the answers kept on the phone.
    await press('Tillbaka');
    await press('Fråga coachen');
    const sent = screen.getAllByTestId('coach-sent');
    expect(sent).toHaveLength(2);
    expect(sent[0]).toHaveAccessibleName('Din fråga: Vilken regel gäller?');
    expect(sent[1]).toHaveAccessibleName('Din fråga: Och sedan?');
    const [first, second] = screen.getAllByTestId('coach-answer');
    if (first === undefined || second === undefined) throw new Error('The answers are missing.');
    expect(first).toHaveTextContent(/Svar skapat av AI.*Läs bestämmelsen\./);
    expect(
      within(first).getByRole('link', { name: 'Testförordningen (2026:1) 1 kap. 1 §' }),
    ).toBeOnTheScreen();
    expect(second).toHaveTextContent(/Svar skapat av AI.*Sedan gäller högerregeln\./);
    expect(dayLines()).toEqual(['Idag']);
    // Opening the coach asks nothing, so no question of the day is spent.
    expect(calls).toHaveLength(2);

    await press('Tillbaka');
    jest.setSystemTime(new Date(2026, 11, 23, 9, 0));
    await press('Fråga coachen');
    expect(dayLines()).toEqual(['Igår']);
    expect(screen.getAllByTestId('coach-answer')).toHaveLength(2);
    expect(calls).toHaveLength(2);
  });
});

describe('the notification of a coach answer (SWR-APP-234)', () => {
  const notifications = jest.requireMock<{
    getPermissionsAsync: jest.Mock<() => Promise<{ granted: boolean; canAskAgain: boolean }>>;
    requestPermissionsAsync: jest.Mock<() => Promise<{ granted: boolean; canAskAgain: boolean }>>;
    scheduleNotificationAsync: jest.Mock;
  }>('expo-notifications');
  const denied = () => Promise.resolve({ granted: false, canAskAgain: false });
  // The stand-in of React Native has no state of the app, so the tests set it.
  const appState = AppState.currentState;
  function setAppState(state: AppStateStatus) {
    AppState.currentState = state;
  }

  afterEach(() => {
    AppState.currentState = appState;
    notifications.getPermissionsAsync.mockImplementation(denied);
    notifications.requestPermissionsAsync.mockImplementation(denied);
  });

  it('TC-APP-191 asks for leave at the first question, and notifies without the text when an answer arrives in the background', async () => {
    let granted = false;
    notifications.getPermissionsAsync.mockImplementation(() =>
      Promise.resolve({ granted, canAskAgain: !granted }),
    );
    notifications.requestPermissionsAsync.mockImplementation(() => {
      granted = true;
      return Promise.resolve({ granted, canAskAgain: true });
    });
    notifications.requestPermissionsAsync.mockClear();
    notifications.scheduleNotificationAsync.mockClear();
    for (const left of [19, 18, 17]) {
      respond(200, [
        {
          data: eventLines([{ type: 'text', text: `Svar med ${String(left)} kvar.` }]),
          pauseMs: 300,
        },
        { data: eventLines([{ type: 'end', questionsLeft: left }]) },
      ]);
    }
    jest.useFakeTimers();
    // The app is in the foreground, as the phone says when it shows the app.
    setAppState('active');
    await practiseOneQuestion();
    await openCoach();

    await ask('Varför?');
    await wait(300);
    expect(screen.getByText('Svar med 19 kvar.')).toBeOnTheScreen();
    expect(notifications.requestPermissionsAsync).toHaveBeenCalledTimes(1);
    expect(notifications.scheduleNotificationAsync).not.toHaveBeenCalled();

    // The learner leaves the app while the second answer arrives.
    await ask('Och sedan?');
    setAppState('background');
    await wait(300);
    expect(notifications.scheduleNotificationAsync).toHaveBeenCalledTimes(1);
    expect(notifications.scheduleNotificationAsync).toHaveBeenCalledWith({
      content: { title: 'Coachen har svarat', body: 'Öppna appen för att läsa svaret.' },
      trigger: { channelId: 'coach' },
    });

    // In the foreground the answer shows on the screen, and nothing is notified.
    setAppState('active');
    await ask('Något mer?');
    await wait(300);
    expect(screen.getByText('Svar med 17 kvar.')).toBeOnTheScreen();
    expect(notifications.scheduleNotificationAsync).toHaveBeenCalledTimes(1);
    expect(notifications.requestPermissionsAsync).toHaveBeenCalledTimes(1);
  });
});

describe('the test coach of a development build (D-177)', () => {
  const preview =
    'Jag är AI-coachen, men jag är inte igång än och kan därför inte svara på din fråga. När jag är igång svarar jag här, kort och med stöd i förklaringen och lagtexten.';
  const words = preview.split(' ');
  const answerTime = thinkingTime + words.length * wordTime;

  beforeEach(() => {
    // The test server answers for an account without access to the package.
    openStore().runSync('DELETE FROM entitlements', []);
    jest.spyOn(config, 'apiUrl').mockReturnValue(undefined);
    lockAsTheApp();
    secureItems().set('session.token', 'test-session:amina@exempel.se');
    secureItems().set('session.email', 'amina@exempel.se');
  });

  /** Answers one of the free version's questions, which shows its explanation. */
  async function practiseFreeQuestion() {
    await renderRouter(routes, { initialUrl: '/practice' });
    await press('Öva på gratisfrågorna');
    await fireEvent.press(screen.getByTestId('option-b'));
    await press('Svara');
  }

  /** The popup comes a moment after the last answer, and then takes no tap for a moment (C52). */
  async function untilPopup() {
    await wait(900);
    await wait(500);
    await wait(500);
  }

  /** Asks the test coach and waits until its whole answer has arrived. */
  async function askAndRead(text: string) {
    await ask(text);
    await wait(answerTime);
  }

  it('TC-APP-185 answers after a wait, word by word, under the label Förhandsvisning', async () => {
    jest.useFakeTimers();
    await practiseFreeQuestion();
    await openCoach();
    await ask('Varför?');

    expect(screen.getByTestId('coach-sent')).toHaveTextContent('Varför?');
    await wait(thinkingTime - 1);
    expect(screen.getByLabelText('Coachen svarar …')).toBeOnTheScreen();
    expect(screen.queryByTestId('coach-text')).toBeNull();

    await wait(1);
    expect(screen.getByTestId('coach-text')).toHaveTextContent('Jag');
    await wait(wordTime);
    expect(screen.getByTestId('coach-text')).toHaveTextContent('Jag är');
    await wait(words.length * wordTime);
    expect(screen.getByTestId('coach-text')).toHaveTextContent(preview);
    expect(
      within(screen.getByTestId('coach-answer')).getByText('Förhandsvisning'),
    ).toBeOnTheScreen();
    expect(screen.queryByText('Svar skapat av AI')).toBeNull();
    // It never reaches the network.
    expect(calls).toHaveLength(0);
  });

  it('TC-APP-186 allows 3 questions a day, counted on the phone, and shows the count from the start', async () => {
    jest.useFakeTimers({ now: new Date(2026, 11, 22, 10, 0) });
    await practiseFreeQuestion();
    await openCoach();

    expect(screen.getByTestId('questions-left')).toHaveTextContent('3 frågor kvar idag');
    for (const count of ['2 frågor kvar idag', '1 fråga kvar idag', '0 frågor kvar idag']) {
      await askAndRead('Varför?');
      expect(screen.getByTestId('questions-left')).toHaveTextContent(count);
    }
    await untilPopup();
    await press('Inte nu');
    expect(screen.getByLabelText('Vad undrar du om frågan?')).toHaveProp('editable', false);
    expect(screen.getByText(limitReached)).toBeOnTheScreen();

    // Another visit the same day knows the count from the start.
    await press('Tillbaka');
    await press('Fråga coachen');
    expect(screen.getByTestId('questions-left')).toHaveTextContent('0 frågor kvar idag');
    expect(screen.getByLabelText('Vad undrar du om frågan?')).toHaveProp('editable', false);

    // The next day has its 3 questions again.
    await press('Tillbaka');
    jest.setSystemTime(new Date(2026, 11, 23, 0, 1));
    await press('Fråga coachen');
    expect(screen.getByTestId('questions-left')).toHaveTextContent('3 frågor kvar idag');
    expect(screen.getByLabelText('Vad undrar du om frågan?')).toHaveProp('editable', true);
  });

  it('TC-APP-188 says in a popup that the questions of the day are used up, once the last has its answer', async () => {
    jest.useFakeTimers({ now: new Date(2026, 11, 22, 10, 0) });
    await practiseFreeQuestion();
    await openCoach();

    await askAndRead('Varför?');
    await askAndRead('Och sedan?');
    await wait(5000);
    expect(screen.queryByText('Dagens frågor är slut')).toBeNull();

    await askAndRead('En sista fråga?');
    // The last answer stays in view for a moment first.
    expect(screen.queryByText('Dagens frågor är slut')).toBeNull();
    await untilPopup();
    expect(screen.getByRole('header', { name: 'Dagens frågor är slut' })).toBeOnTheScreen();
    expect(screen.getByTestId('lock-text')).toHaveTextContent(
      'Nya frågor imorgon, och fler med premium.',
    );
    expect(screen.getByLabelText('Gratis, 3 om dagen')).toBeOnTheScreen();
    expect(screen.getByLabelText('Premium, 20 om dagen')).toBeOnTheScreen();

    await press('Inte nu');
    expect(screen.queryByText('Dagens frågor är slut')).toBeNull();
    expect(screen.getByLabelText('Vad undrar du om frågan?')).toHaveProp('editable', false);
    expect(screen.getByRole('button', { name: 'Skicka' })).toBeDisabled();
    // The box of the limit keeps the way to premium.
    await press('Se premium');
    expect(screen.getByRole('header', { name: 'Premium' })).toBeOnTheScreen();
  });

  it('TC-APP-188 says to a learner with premium only that new questions come tomorrow', async () => {
    jest.useFakeTimers({ now: new Date(2026, 11, 22, 10, 0) });
    // The test server answers for one of the premium accounts (D-191).
    secureItems().set('session.token', 'test-session:haidar@test.se');
    secureItems().set('session.email', 'haidar@test.se');
    grantAccess();
    await practiseOneQuestion();
    await openCoach();
    expect(screen.getByTestId('questions-left')).toHaveTextContent('20 frågor kvar idag');
    for (let asked = 0; asked < 20; asked += 1) await askAndRead('Varför?');
    await untilPopup();

    expect(screen.getByTestId('lock-text')).toHaveTextContent('Du får nya frågor imorgon.');
    expect(screen.queryByTestId('lock-versions')).toBeNull();
    expect(screen.queryByTestId('lock-premium')).toBeNull();
    await press('OK');
    expect(screen.queryByText('Dagens frågor är slut')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Se premium' })).toBeNull();
  });
});

describe('the coach unavailable (SWR-APP-042)', () => {
  it('TC-APP-033 says that the coach is unavailable without a network, on a gateway error, at the cap and on an AI timeout, and the rest of the app keeps working', async () => {
    // Flight mode: the request does not get through.
    answers.push('offline');
    // A gateway error.
    respond(502);
    // The monthly cap is reached: the gateway answers before the model.
    answerWith([{ type: 'error', error: 'unavailable', questionsLeft: 20 }]);
    // The model times out during the answer.
    answerWith([
      { type: 'text', text: 'Därför att' },
      { type: 'error', error: 'unavailable', questionsLeft: 19 },
    ]);
    await practiseOneQuestion('/');
    await openCoach();

    for (let attempt = 0; attempt < 4; attempt += 1) {
      await ask('Varför?');
      expect(await screen.findByText(unavailable)).toBeOnTheScreen();
      expect(screen.queryByText('Därför att')).toBeNull();
      expect(screen.getByLabelText('Vad undrar du om frågan?')).toHaveProp('value', 'Varför?');
    }
    expect(calls).toHaveLength(4);

    // Practice goes on.
    await press('Tillbaka');
    await press('Nästa fråga');
    await fireEvent.press(screen.getByTestId('option-a'));
    await press('Svara');
    expect(screen.getByTestId('session-tally')).toHaveTextContent(/ av 2 rätt$/u);
    // Progress and the exam open.
    await press('Avsluta');
    await press('Klar');
    await press('Tillbaka');
    await press(/^Hej/);
    // Framsteg grows out of the head of Home and goes back into it, and takes touches in between (C57).
    await waitFor(
      () => {
        expect(screen.getByTestId('progress')).toHaveProp('pointerEvents', 'auto');
      },
      { timeout: 5000 },
    );
    expect(screen.getByRole('header', { name: 'Här står du' })).toBeOnTheScreen();
    await press('Tillbaka');
    await waitFor(
      () => {
        expect(screen).toHavePathname('/');
      },
      { timeout: 5000 },
    );
    await press(/^Prov, /);
    await press('Starta ett helt prov');
    await press('Starta provet');
    expect(screen.getByTestId(/^question-test-q-/)).toBeOnTheScreen();
  });

  it('says when the session has ended, and when the account has no access to the package', async () => {
    respond(401);
    respond(403);
    await practiseOneQuestion();
    await openCoach();

    await ask('Varför?');
    expect(
      await screen.findByText(
        'Din inloggning gäller inte längre. Logga in igen för att fråga coachen.',
      ),
    ).toBeOnTheScreen();
    await ask('Varför?');
    expect(
      await screen.findByText('Ditt konto har inte tillgång till coachen för det här paketet.'),
    ).toBeOnTheScreen();
  });

  it('ends an answer that is still arriving when the learner leaves the coach', async () => {
    jest.useFakeTimers();
    respond(200, [
      { data: eventLines([{ type: 'text', text: 'Först' }]), pauseMs: 500 },
      { data: eventLines([{ type: 'text', text: ' sedan' }]), pauseMs: 5000 },
      { data: eventLines([{ type: 'end', questionsLeft: 19 }]) },
    ]);
    await practiseOneQuestion();
    await openCoach();
    await ask('Varför?');
    await wait(500);
    expect(screen.getByTestId('coach-text')).toHaveTextContent('Först');

    await press('Tillbaka');
    expect(signals.map((signal) => signal.aborted)).toEqual([true]);
    await wait(5000);
    expect(screen.getByRole('button', { name: 'Nästa fråga' })).toBeOnTheScreen();
  });
});
