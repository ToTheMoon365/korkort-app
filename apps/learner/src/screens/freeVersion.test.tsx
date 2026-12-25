// The free version from its first start to the last thing that it has
// (SWR-APP-264 to SWR-APP-266, D-193), and the accounts of the test server,
// of which three have access (D-191), each with its own study on the phone
// (D-192). The app runs through its real layout, router and store, as a
// development build without the API's address, which has the test server.
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { parseRelease } from '@teoriproffs/content-schema';
import { lessonOf, recordAnswer, recordCheckAnswer } from '@teoriproffs/local-store';
import { act, fireEvent, renderRouter, screen } from 'expo-router/testing-library';

import * as config from '../account/config';
import { accountsWithAccess } from '../account/testPurchases';
import * as releases from '../content/releases';
import { openStore } from '../store/StoreProvider';
import {
  clearStoredChoices,
  deleteStore,
  lockAsTheApp,
  secureItems,
  setDeviceLanguage,
} from '../test/device';
import { takeExam } from '../test/exams';

/** The app's folder of routes. Jest runs in the app's folder. */
const appDirectory = './app';

const testPackage = releases
  .bundledReleases()
  .map(parseRelease)
  .find((release) => release.package.id === 'test');
const freeTier = testPackage?.package.freeTier;
if (testPackage === undefined || freeTier === undefined) {
  throw new Error('The development build has no test package with a free tier.');
}

beforeEach(() => {
  jest.useFakeTimers({ now: new Date('2027-03-10T12:00:00Z') });
  jest.spyOn(releases, 'bundledReleases').mockReturnValue([testPackage]);
  jest.spyOn(config, 'apiUrl').mockReturnValue(undefined);
  clearStoredChoices();
  deleteStore();
  setDeviceLanguage('sv');
  lockAsTheApp();
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

/** Lets the given time pass in short steps, because React runs its effects only when an act() ends. */
async function wait(ms: number) {
  for (let left = ms; left > 0; left -= 100) {
    await act(async () => {
      await jest.advanceTimersByTimeAsync(100);
    });
  }
}

async function press(name: string | RegExp) {
  await fireEvent.press(screen.getByRole('button', { name }));
}

/** Starts the app on the page, and waits until its first sync has ended and what comes by itself takes a tap. */
async function open(initialUrl = '/') {
  await renderRouter(appDirectory, { initialUrl });
  await wait(3500);
}

function signedInAs(email: string) {
  secureItems().set('session.token', `test-session:${email}`);
  secureItems().set('session.email', email);
}

/** Answers the question on the screen, and gives its ID. */
async function answer(correct = true): Promise<string> {
  const id = String(screen.getByTestId(/^question-test-q-/).props.testID).replace('question-', '');
  const options = testPackage?.questions.find((question) => question.id === id)?.options ?? [];
  const option = options.find((candidate) => candidate.correct === correct);
  await fireEvent.press(screen.getByTestId(`option-${option?.id ?? ''}`));
  await press('Svara');
  return id;
}

/** Puts an answer to each question on the device, as the learner has practised them. */
function practised(ids: readonly string[], minutesAgo = 60) {
  ids.forEach((questionId, index) => {
    const right = testPackage?.questions
      .find((question) => question.id === questionId)
      ?.options.find((option) => option.correct);
    recordAnswer(
      openStore(),
      { package: 'test', questionId, answer: right?.id ?? '', sessionId: 'earlier' },
      {
        now: Date.now() - minutesAgo * 60_000 + index,
        random: new Uint8Array(10).fill(index + 1),
      },
    );
  });
}

/** Puts a check of each moment on the device with every answer right, so that the learner has understood it. */
function understood(moments: readonly string[]) {
  const db = openStore();
  let answers = 0;
  for (const moment of moments) {
    for (const question of lessonOf(db, 'test', moment)?.check ?? []) {
      answers += 1;
      recordCheckAnswer(
        db,
        {
          package: 'test',
          moment,
          question: question.id,
          answer: question.options.find((option) => option.correct)?.id ?? '',
          checkId: `check-${moment}`,
        },
        // Yesterday, so that today begins with nothing done.
        { now: Date.now() - 24 * 60 * 60_000, random: new Uint8Array(10).fill(answers) },
      );
    }
  }
}

describe('TC-APP-221 what the free version holds, once on Home (SWR-APP-265)', () => {
  it('says so in a popup without an account, with the ways on and to sign in, and never again', async () => {
    await open();

    expect(screen.getByRole('header', { name: 'Du provar Teoriproffs gratis' })).toBeOnTheScreen();
    for (const held of [
      '5 övningsfrågor',
      'Ett prov med 10 frågor',
      '3 moment i Teorikunskap',
      '6 vägmärken',
    ]) {
      expect(screen.getByText(held)).toBeOnTheScreen();
    }
    expect(screen.queryByText(/till AI-coachen/)).toBeNull();
    expect(screen.getByText('Med ett konto får du framsteg och AI-coachen.')).toBeOnTheScreen();

    await press('Fortsätt');
    await wait(500);
    expect(screen.queryByTestId('free-version')).toBeNull();
    // Home has no notice of its own any more: the next step stands there.
    expect(screen.queryByRole('button', { name: 'Logga in' })).toBeNull();
    expect(screen.getByTestId('next-step')).toBeOnTheScreen();
    await screen.unmount();

    await open();
    expect(screen.queryByTestId('free-version')).toBeNull();
  });

  it('leads to the sign-in from its second way', async () => {
    await open();
    await press('Logga in');
    expect(screen).toHavePathname('/sign-in');
  });

  it('says it once more to an account, with the coach and the way to the offer', async () => {
    signedInAs('amina@exempel.se');
    await open();

    expect(screen.getByRole('header', { name: 'Du har gratisversionen' })).toBeOnTheScreen();
    expect(screen.getByText('3 frågor om dagen till AI-coachen')).toBeOnTheScreen();
    expect(screen.getByText('Med Hela vägen öppnas alla delar helt.')).toBeOnTheScreen();
    await press('Se Hela vägen');
    expect(screen).toHavePathname('/purchase');
    await press('Tillbaka');
    await wait(1500);
    expect(screen.queryByTestId('free-version')).toBeNull();
  });

  it('takes no tap in its first moment, because it comes by itself', async () => {
    await renderRouter(appDirectory, { initialUrl: '/' });
    for (let steps = 0; screen.queryByTestId('free-version') === null && steps < 30; steps += 1) {
      await wait(100);
    }
    await press('Fortsätt');
    expect(screen.getByTestId('free-version')).toBeOnTheScreen();
    await wait(600);
    await press('Fortsätt');
    await wait(500);
    expect(screen.queryByTestId('free-version')).toBeNull();
  });
});

describe('TC-APP-222 the free version used up (SWR-APP-264)', () => {
  it('asks each free question once, and says after the last that they are used up', async () => {
    await open('/practice');
    expect(screen.getByRole('button', { name: /^Gratisfrågorna|^Öva på/ })).toBeOnTheScreen();
    await press('Öva på gratisfrågorna');

    const asked: string[] = [];
    for (let question = 1; question <= 5; question += 1) {
      asked.push(await answer());
      if (question < 5) await press('Nästa fråga');
    }
    expect([...asked].sort()).toEqual([...freeTier.practiceQuestions].sort());

    // No question follows, so the button leads to the result, which stands alone for a moment.
    expect(screen.queryByRole('button', { name: 'Nästa fråga' })).toBeNull();
    await press('Se resultatet');
    expect(screen.getByRole('header', { name: 'Passet är klart' })).toBeOnTheScreen();
    expect(screen.queryByTestId('lock-sheet')).toBeNull();
    await wait(2000);
    expect(screen.getByRole('header', { name: 'Gratisfrågorna är slut' })).toBeOnTheScreen();
    expect(screen.getByTestId('lock-text')).toHaveTextContent('Med Hela vägen får du många fler.');

    await press('Inte nu');
    await wait(500);

    // The same questions stay free, and a learner who asks for more is offered them.
    await press('Öva vidare');
    await press('Öva på dem igen');
    expect(screen).toHavePathname('/practice/session');
    expect(freeTier.practiceQuestions).toContain(await answer());
  });

  it('goes on with the questions that are left, and says so again before the next session, but not before one of the mistakes', async () => {
    signedInAs('amina@exempel.se');
    practised(freeTier.practiceQuestions.slice(1));
    await open('/practice');
    await press('Öva på gratisfrågorna');
    expect(await answer(false)).toBe(freeTier.practiceQuestions[0]);
    await press('Se resultatet');
    await wait(2000);
    expect(screen.getByTestId('lock-text')).toHaveTextContent('Med Hela vägen får du många fler.');
    await press('Inte nu');
    await wait(500);
    await press('Klar');

    await press('Blandade frågor, 5 frågor från alla områden');
    expect(screen.getByRole('header', { name: 'Gratisfrågorna är slut' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Öva på dem igen' })).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId('lock-sheet-scrim', { includeHiddenElements: true }));
    await wait(500);
    await press(/^Dina fel, 1 fråga/);
    expect(screen).toHavePathname('/practice/session');
  });

  it('says that the free exam is taken, and lets the learner take it once more', async () => {
    takeExam({ right: 9, at: Date.now() - 60_000, free: true });
    signedInAs('amina@exempel.se');
    await open('/exam');
    await press('Starta gratisprovet');

    expect(screen.getByRole('header', { name: 'Gratisprovet är gjort' })).toBeOnTheScreen();
    expect(screen.getByTestId('lock-text')).toHaveTextContent(
      'Med Hela vägen får du nya frågor varje gång.',
    );
    await press('Gör om gratisprovet');
    await wait(1000);
    expect(screen.getByRole('button', { name: 'Starta provet' })).toBeOnTheScreen();
  });
});

describe('TC-APP-223 the pages count what the free version has, and lead on to the rest (SWR-APP-263)', () => {
  it('counts the free questions on the card of Övning, out of the free ones', async () => {
    signedInAs('amina@exempel.se');
    await open('/practice');
    expect(screen.getByRole('button', { name: 'Öva på gratisfrågorna' })).toBeOnTheScreen();
    expect(screen.getByLabelText(/^Börja här: Gratisfrågorna\. 0 av 5 svar\./)).toBeOnTheScreen();
    await screen.unmount();

    practised(freeTier.practiceQuestions.slice(0, 2));
    await open('/practice');
    expect(screen.getByLabelText(/^Öva härnäst: Gratisfrågorna\. 2 av 5 svar\./)).toBeOnTheScreen();
  });

  it('leads from the result of a free exam on to the whole exam, but not with access', async () => {
    const { id } = takeExam({ right: 9, at: Date.now() - 60_000, free: true });
    signedInAs('amina@exempel.se');
    await open(`/exam/result?id=${id}`);
    await fireEvent.press(screen.getByTestId('exam-unlock'));
    expect(screen.getByRole('header', { name: 'Hela provet' })).toBeOnTheScreen();
    await screen.unmount();

    signedInAs('haidar@test.se');
    await open(`/exam/result?id=${id}`);
    expect(screen.queryByTestId('exam-unlock')).toBeNull();
  });
});

describe('TC-APP-243 Framsteg in the free version (SWR-APP-293)', () => {
  const areas = testPackage.package.testAreas.map(({ id }) => id);
  const rowOf = (area: string) =>
    String(screen.getByTestId(`progress-area-${area}`).props.accessibilityLabel);

  it('says that Hela vägen shows the score, and how many of the free questions were right', async () => {
    signedInAs('amina@exempel.se');
    await open('/progress');

    expect(screen.getByRole('header', { name: 'Här står du' })).toBeOnTheScreen();
    expect(screen.getByTestId('progress-lock', { includeHiddenElements: true })).toBeOnTheScreen();
    expect(areas.map(rowOf)).toEqual([
      'Testområde 1, Inga svar än',
      'Testområde 2, Inga svar än',
      'Testområde 3, Inga svar än',
    ]);
    // It never counts down to a score that the free questions cannot give (D-193).
    expect(screen.queryByText(/av 20|kvar till/u, { includeHiddenElements: true })).toBeNull();
    for (const testID of ['progress-development', 'progress-grow', 'progress-how']) {
      expect(screen.queryByTestId(testID)).toBeNull();
    }
    await screen.unmount();

    // The free exam gets one answer wrong, and the practice questions of Testområde 2 are right.
    const { missed } = takeExam({ right: 9, at: Date.now() - 60_000, free: true });
    practised(freeTier.practiceQuestions.filter((id) => id.startsWith('test-q-2-')));
    await open('/progress');
    const wrongIn = (area: string) =>
      missed.filter((id) => id.startsWith(`test-q-${area.slice(-1)}-`)).length;
    // 1 + 4 free questions in Testområde 1, 3 + 3 in Testområde 2 and 1 + 3 in Testområde 3.
    expect(rowOf('area-1')).toBe(`Testområde 1, ${String(4 - wrongIn('area-1'))} av 5 rätt`);
    expect(rowOf('area-2')).toBe(`Testområde 2, ${String(6 - wrongIn('area-2'))} av 6 rätt`);
    expect(rowOf('area-3')).toBe(`Testområde 3, ${String(3 - wrongIn('area-3'))} av 4 rätt`);
  });

  it('opens the popup of the lock, with the questions of both versions, and leads to the offer', async () => {
    signedInAs('amina@exempel.se');
    await open('/progress');
    await press(/^Med Hela vägen ser du hur nära godkänt du är\. Du ser också hur ofta/u);

    expect(screen.getByRole('header', { name: 'Din troliga poäng' })).toBeOnTheScreen();
    expect(screen.getByText('Den kräver fler svar än gratisfrågorna ger.')).toBeOnTheScreen();
    expect(screen.getByLabelText(/^Gratis.*15/u)).toBeOnTheScreen();
    expect(screen.getByLabelText(/^Hela vägen.*90/u)).toBeOnTheScreen();
    await press('Se Hela vägen');
    await wait(500);
    expect(screen).toHavePathname('/purchase');
  });

  it('keeps the page of a learner whose access has ended', async () => {
    signedInAs('amina@exempel.se');
    practised(testPackage.questions.slice(0, 60).map((question) => question.id));
    await open('/progress');

    expect(screen.queryByTestId('progress-unlock')).toBeNull();
    expect(String(screen.getByTestId('progress-standing').props.accessibilityLabel)).toMatch(
      /^Trolig poäng \d+ av 10, troligen mellan/u,
    );
    expect(screen.getByTestId('progress-development')).toBeOnTheScreen();
    expect(areas.map(rowOf).every((row) => row.includes('% rätt'))).toBe(true);
    // Its button starts what the learner may start now, as on Övning.
    expect(screen.getByTestId('progress-exam')).toHaveTextContent('Starta gratisprovet');
  });
});

describe('TC-APP-224 the plan leads through the free version before it meets a lock (SWR-APP-266)', () => {
  /** The next step in the foot of Home, as a screen reader hears it. */
  const nextStep = () => String(screen.getByTestId('next-step').props.accessibilityLabel);

  /** Closes the popup of the free version, which comes the first time on Home. */
  async function openHome() {
    await open();
    await press('Fortsätt');
    await wait(500);
  }

  it('practises the mistakes of the free exam, from Home and from Övning', async () => {
    const { missed } = takeExam({ right: 9, at: Date.now() - 60_000, free: true });
    await openHome();
    expect(nextStep()).toMatch(/^Nästa steg\. Felen från provet idag\. 1 fel · /);

    await press('Börja');
    expect(screen).toHavePathname('/practice/session');
    expect([await answer()]).toEqual(missed);
    // It was the only mistake, and the free questions are still new.
    await press('Se resultatet');
    await wait(2000);
    expect(screen.queryByTestId('lock-sheet')).toBeNull();
  });

  it('offers the free questions, then the free exam, and at last says what comes with Hela vägen', async () => {
    // The learner has understood the three free moments.
    const free = [...testPackage.moments].sort((a, b) => a.plan - b.plan).slice(0, 3);
    understood(free.map((moment) => moment.id));
    await openHome();
    expect(nextStep()).toMatch(/Frågor från alla områden\. 5 frågor · /);
    await screen.unmount();

    practised(freeTier.practiceQuestions);
    await open();
    expect(nextStep()).toMatch(/Gratisprovet\. 10 frågor · 7 min\. Så vet du/);
    await screen.unmount();

    takeExam({ right: 10, at: Date.now() - 60_000, free: true });
    await open();
    expect(nextStep()).toMatch(/Testmoment 2 i testområde 1\. Ingår i Hela vägen\. Med Hela vägen/);
    await press('Lås upp');
    expect(screen.getByRole('header', { name: 'Alla 9 moment' })).toBeOnTheScreen();
    await press('Inte nu');
    await wait(500);

    // Din plan says the same, on the step, on the road and on its button.
    await press(/^Din plan, /);
    expect(
      screen.getAllByRole('button', { name: /^Testmoment 2 i testområde 1\. Låst/ }),
    ).toHaveLength(2);
    await press('Lås upp');
    expect(screen.getByRole('header', { name: 'Alla 9 moment' })).toBeOnTheScreen();
  });
});

/** Signs in through the app with the code of the test server. */
async function signIn(email: string) {
  await fireEvent.changeText(screen.getByTestId('sign-in-email'), email);
  await fireEvent.press(screen.getByTestId('accept-terms'));
  await fireEvent.press(screen.getByTestId('send-code'));
  await wait(1000);
  await fireEvent.changeText(screen.getByTestId('sign-in-code'), '123456');
  await wait(3500);
}

/** Leaves the questions to a new learner for later, which opens Home. */
async function answerLater() {
  expect(screen.getByRole('header', { name: 'Kul att ha dig här.' })).toBeOnTheScreen();
  await press('Svara senare');
  await fireEvent.press(screen.getByTestId('why-leave'));
  await wait(1500);
  expect(screen).toHavePathname('/');
}

describe('TC-APP-226 the accounts of the test server (D-191)', () => {
  it.each(accountsWithAccess)(
    'opens the whole package to %s with the code 123456, after the questions to a new learner',
    async (email) => {
      await open('/sign-in');
      await signIn(email);
      await answerLater();

      expect(screen.queryByTestId('free-version')).toBeNull();
      await press(/^Övning, /);
      expect(
        screen.getByRole('button', { name: 'Blandade frågor, 90 frågor från alla områden' }),
      ).toBeOnTheScreen();
      expect(screen.queryByTestId('practice-unlock')).toBeNull();
    },
  );

  it('gives every other address the free version, and asks a known account nothing again', async () => {
    await open('/sign-in');
    await signIn('amina@exempel.se');
    await answerLater();
    expect(screen.getByRole('header', { name: 'Du har gratisversionen' })).toBeOnTheScreen();
    await press('Fortsätt');
    await wait(500);
    await fireEvent.press(screen.getByTestId('settings'));
    await wait(2000);
    await fireEvent.press(screen.getByTestId('settings-sign-out'));
    await fireEvent.press(screen.getByTestId('sign-out-confirm'));
    await wait(1000);
    await press('Logga in');

    await signIn('amina@exempel.se');
    expect(screen.queryByRole('header', { name: 'Kul att ha dig här.' })).toBeNull();
    await screen.unmount();
    await open('/practice');
    expect(screen.getByTestId('practice-unlock')).toBeOnTheScreen();
  });

  it('TC-APP-218 shows each account its own study, also when the two share a phone (D-192)', async () => {
    const practice = async () => {
      await open('/practice');
      return screen.getByRole('button', { name: /^Dina fel, / }).props.accessibilityLabel as string;
    };
    signedInAs('haidar@test.se');
    await open('/practice');
    await press('Testområde 2, 30 frågor');
    await answer(false);
    await screen.unmount();
    expect(await practice()).toBe('Dina fel, 1 fråga');
    await screen.unmount();

    signedInAs('saif@test.se');
    expect(await practice()).toBe('Dina fel, Inga fel att öva på just nu');
    await screen.unmount();

    signedInAs('haidar@test.se');
    expect(await practice()).toBe('Dina fel, 1 fråga');
  });
});
