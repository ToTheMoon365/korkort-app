// The options and the exams change from time to time, so that the learner has
// to know the answer and not where it stood (D-202). Through the app's real
// routes, layout and local store, with the release of the test package: 90
// questions with two about each rule, and an exam of 12.
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { parseRelease } from '@teoriproffs/content-schema';
import { seededRandom } from '@teoriproffs/core';
import { ongoingExam, recordAnswer, submitExam } from '@teoriproffs/local-store';
import { act, fireEvent, renderRouter, screen } from 'expo-router/testing-library';

import * as releases from '../content/releases';
import { readReview } from '../exam/review';
import { learnerAnswers } from '../newLearner/answers';
import { openStore } from '../store/StoreProvider';
import { clearStoredChoices, deleteStore, setDeviceLanguage } from '../test/device';

const appDirectory = './app';
const now = Date.UTC(2026, 11, 24, 9);

const [release] = releases
  .bundledReleases()
  .map(parseRelease)
  .filter((candidate) => candidate.package.id === 'test');
if (release === undefined) throw new Error('The development build has no test package.');

/** Lets what the pages do by themselves take place. */
async function settle(ms = 1000) {
  await act(async () => {
    await jest.advanceTimersByTimeAsync(ms);
  });
}

async function press(name: string | RegExp) {
  await fireEvent.press(screen.getByRole('button', { name }));
  await settle();
}

async function tap(testID: string) {
  await fireEvent.press(screen.getByTestId(testID));
  await settle();
}

/** The IDs of the options in the order that the screen shows them. */
function shownOptions(prefix = 'option'): string[] {
  return screen
    .getAllByTestId(new RegExp(`^${prefix}-[a-z]$`, 'u'))
    .map((option) => String(option.props.testID).slice(prefix.length + 1));
}

let made = 0;
function randomBytes(count: number): Uint8Array {
  made += 1;
  return new Uint8Array(count).map((_, place) => (made >> (8 * (place % 4))) & 255);
}

beforeEach(() => {
  jest.useFakeTimers({ now });
  jest.spyOn(releases, 'bundledReleases').mockReturnValue([release]);
  jest.spyOn(Math, 'random').mockImplementation(seededRandom(24));
  clearStoredChoices();
  deleteStore();
  setDeviceLanguage('sv');
  learnerAnswers.set({ name: 'Elin', test: '' });
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

describe('TC-APP-248 the options stand in a new order each time (SWR-APP-298)', () => {
  const question = release.questions[0];
  const right = question?.options.find(({ correct }) => correct)?.id ?? '';
  const wrong = question?.options.find(({ correct }) => !correct)?.id ?? '';

  it('in practice, with the right one at another place, and as they were while the answer shows', async () => {
    const places: number[] = [];
    for (let time = 0; time < 4; time += 1) {
      const id = question?.id ?? '';
      const address = `/practice/session?scope=step&step=weak&questions=${id}`;
      await renderRouter(appDirectory, { initialUrl: address });
      await settle();
      const asked = shownOptions();
      expect([...asked].sort()).toEqual(question?.options.map((option) => option.id).sort());
      await tap(`option-${wrong}`);
      await press('Svara');
      expect(shownOptions()).toEqual(asked);
      places.push(asked.indexOf(right));
      await screen.unmount();
    }
    places.slice(1).forEach((place, index) => {
      expect(place).not.toBe(places[index]);
    });
  });

  it('in the check of a moment that the learner takes again', async () => {
    const moment = release.moments[0]?.id ?? '';
    const asked: string[][] = [];
    for (let time = 0; time < 2; time += 1) {
      await renderRouter(appDirectory, { initialUrl: `/book/check?moment=${moment}` });
      await settle();
      asked.push(shownOptions('check-option'));
      await tap(`check-option-${asked.at(-1)?.[0] ?? ''}`);
      await tap('check-answer');
      expect(shownOptions('check-option')).toEqual(asked.at(-1));
      await screen.unmount();
    }
    expect(asked[1]).not.toEqual(asked[0]);
  });

  it('but as they stood in the exam when the learner looks through it, however much the learner practised since', async () => {
    await renderRouter(appDirectory, { initialUrl: '/exam' });
    await settle();
    await press('Starta ett helt prov');
    await press('Starta provet');
    const exam = ongoingExam(openStore());
    const first = exam?.questionIds[0] ?? '';
    const inExam = shownOptions();
    submitExam(openStore(), exam?.id ?? '', { now: Date.now(), randomBytes });
    const stored = release.questions.find(({ id }) => id === first);
    for (const { id } of stored?.options ?? []) {
      recordAnswer(
        openStore(),
        { package: 'test', questionId: first, answer: id, sessionId: 'later' },
        { now: Date.now() + 1000, random: randomBytes(10) },
      );
    }

    const review = readReview(openStore(), exam?.id ?? '');
    expect(review?.items[0]?.question?.options.map(({ id }) => id)).toEqual(inExam);
  });
});

describe('TC-APP-247 a new exam asks what the learner has not met (SWR-APP-297)', () => {
  /** Starts a whole exam from Prov, hands it in without an answer, and gives its questions. */
  async function takeWithoutAnswer(): Promise<readonly string[]> {
    await renderRouter(appDirectory, { initialUrl: '/exam' });
    await settle();
    await press('Starta ett helt prov');
    await press('Starta provet');
    const exam = ongoingExam(openStore());
    if (exam === undefined) throw new Error('No exam began.');
    submitExam(openStore(), exam.id, { now: Date.now(), randomBytes });
    await screen.unmount();
    await settle(60_000);
    return exam.questionIds;
  }

  it('so exams in a row share no question, also when the learner left the questions without an answer', async () => {
    // The learner has practised 30 questions, 10 in each area.
    const practised = release.questions.filter(({ id }) => Number(id.slice(-2)) <= 10);
    practised.forEach((question, index) => {
      recordAnswer(
        openStore(),
        { package: 'test', questionId: question.id, answer: 'a', sessionId: 'earlier' },
        { now: now - 60 * 60_000 + index * 1000, random: randomBytes(10) },
      );
    });
    const asked = practised.map(({ id }) => id);
    // Each area has 20 questions that the learner has not met, and an exam takes four of them.
    for (let exam = 0; exam < 4; exam += 1) {
      const questions = await takeWithoutAnswer();
      expect(questions).toHaveLength(12);
      expect(questions.filter((id) => asked.includes(id))).toEqual([]);
      asked.push(...questions);
    }
  }, 30_000);
});
