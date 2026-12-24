// What the learner does shows on every page at once (D-201): each answer
// counts, also a new one to a question answered before, and a page that the
// learner comes back to shows what the app would show if it started now.
// Through the app's real routes, layout and local store, with the release of
// the test package: 90 questions, 9 moments and 12 signs. Today is Thursday
// 24 December 2026.
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { parseRelease } from '@teoriproffs/content-schema';
import { seededRandom } from '@teoriproffs/core';
import {
  addStudyTime,
  answerEvents,
  lessonOf,
  recordAnswer,
  recordCheckAnswer,
  recordSignAnswer,
  toggleSaved,
} from '@teoriproffs/local-store';
import { router } from 'expo-router';
import { act, fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import { AppState, type AppStateStatus } from 'react-native';

import * as releases from '../content/releases';
import { dateOf } from '../dates';
import { learnerAnswers } from '../newLearner/answers';
import { keepPlan, readKeptPlan } from '../plan/keptPlan';
import { openStore } from '../store/StoreProvider';
import { noteBehindPages } from '../sync/changes';
import { clearStoredChoices, deleteStore, setDeviceLanguage } from '../test/device';
import { takeExam } from '../test/exams';

const appDirectory = './app';
const minute = 60_000;
const day = 24 * 60 * minute;
const now = new Date(2026, 11, 24, 18).getTime();

const [release] = releases
  .bundledReleases()
  .map(parseRelease)
  .filter((candidate) => candidate.package.id === 'test');
if (release === undefined) throw new Error('The development build has no test package.');
const byId = new Map(release.questions.map((question) => [question.id, question]));

/** Lets what the pages do by themselves take place. */
async function settle(ms = 1500) {
  await act(async () => {
    await jest.advanceTimersByTimeAsync(ms);
  });
}

/** Goes to another page or back, as a link on a page does. */
async function go(navigate: () => void) {
  await act(async () => {
    navigate();
    await jest.advanceTimersByTimeAsync(1500);
  });
}

async function press(name: string | RegExp, ms = 1500) {
  await fireEvent.press(screen.getByRole('button', { name }));
  await settle(ms);
}

/** Everything that the parts of a page say, in their order: the texts and what a screen reader hears. */
function words(...pages: readonly string[]): string[] {
  type Part = ReturnType<typeof screen.getByTestId> | string;
  const said = (part: Part): string[] =>
    typeof part === 'string'
      ? [part]
      : [
          ...(typeof part.props.accessibilityLabel === 'string'
            ? [part.props.accessibilityLabel]
            : []),
          ...part.children.flatMap(said),
        ];
  return pages.flatMap((page) => said(screen.getByTestId(page, hidden)));
}

const hidden = { includeHiddenElements: true } as const;

beforeEach(() => {
  jest.useFakeTimers({ now });
  jest.spyOn(releases, 'bundledReleases').mockReturnValue([release]);
  jest.spyOn(Math, 'random').mockImplementation(seededRandom(24));
  clearStoredChoices();
  deleteStore();
  setDeviceLanguage('sv');
  learnerAnswers.set({ name: 'Elin', test: '' });
  // The first result shows once on Home, over its head (C44), and this learner has seen it.
  keepPlan({ ...readKeptPlan(''), firstResult: true });
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

/** What the head of Framsteg says to a screen reader. */
const standing = () => String(screen.getByTestId('progress-standing').props.accessibilityLabel);

describe('TC-APP-245 every answer counts on every page (SWR-APP-175, SWR-APP-213, SWR-APP-286)', () => {
  /** Practises `count` questions from Framsteg, every third one wrong, goes back, and gives the questions. */
  async function practise(count: number): Promise<string[]> {
    await fireEvent.press(screen.getByTestId('progress-start'));
    await settle();
    const ids: string[] = [];
    for (let index = 0; index < count; index += 1) {
      const id = String(screen.getByTestId(/^question-test-q-/u).props.testID).slice(
        'question-'.length,
      );
      ids.push(id);
      const option = byId.get(id)?.options.find(({ correct }) => correct === (index % 3 !== 0));
      await fireEvent.press(screen.getByTestId(`option-${String(option?.id)}`));
      await press('Svara', 100);
      if (index < count - 1) await press('Nästa fråga', 400);
    }
    await press('Avsluta');
    await press('Klar');
    return ids;
  }

  it('goes on from 11 answers to 16 and to 20 when the learner goes out and in again, also with questions answered before', async () => {
    await renderRouter(appDirectory, { initialUrl: '/' });
    await fireEvent.press(screen.getByTestId('standing-open'));
    await waitFor(() => {
      expect(screen.getByTestId('progress')).toHaveProp('pointerEvents', 'auto');
    });
    expect(standing()).toMatch(/^0 av 20 svar\. 20 svar till din första bild\./u);

    const first = await practise(11);
    expect(standing()).toMatch(/^11 av 20 svar\. 9 svar till din första bild\./u);
    const second = await practise(5);
    expect(standing()).toMatch(/^16 av 20 svar\. 4 svar till din första bild\./u);
    // In one sitting no question comes back so soon, although the learner went out and in again.
    expect(new Set([...first, ...second]).size).toBe(16);

    // The next day a mistake comes back among the new questions, and it counts too.
    jest.setSystemTime(now + day);
    const third = await practise(3);
    expect(third.filter((id) => [...first, ...second].includes(id))).toHaveLength(1);
    expect(standing()).toMatch(/^19 av 20 svar\. 1 svar till din första bild\./u);
    await practise(1);
    expect(standing()).toMatch(/^Trolig poäng \d+ av 10, /u);
    expect(answerEvents(openStore(), 'test')).toHaveLength(20);
  }, 60_000);
});

describe('TC-APP-250 every page shows what the learner has just done (SWR-APP-300)', () => {
  let made = 0;
  /** The time and the random bytes of the next answer, `ago` minutes before now. */
  function at(ago: number) {
    made += 1;
    return {
      now: now - ago * minute,
      random: new Uint8Array(10).map((_, place) => (made >> (8 * (place % 4))) & 255),
    };
  }

  /** Answers the questions from the place `from` to `to`, every `wrong`th one wrong. */
  function answer(from: number, to: number, wrong: number, sessionId: string) {
    release?.questions.slice(from, to).forEach((question, index) => {
      const option = question.options.find(({ correct }) => correct === (index % wrong !== 0));
      recordAnswer(
        openStore(),
        { package: 'test', questionId: question.id, answer: option?.id ?? '', sessionId },
        at(60 - index),
      );
    });
  }

  /** What the learner may do on another page: practice, an exam, a moment with its check, a round of signs and a saved question. */
  function doOfEverything() {
    answer(10, 50, 4, 'practice');
    takeExam({ right: 6, at: now - 10 * minute });
    const moment = release?.moments[0]?.id ?? '';
    for (const question of lessonOf(openStore(), 'test', moment)?.check ?? []) {
      const option = question.options.find(({ correct }) => correct);
      recordCheckAnswer(
        openStore(),
        { package: 'test', moment, question: question.id, answer: option?.id ?? '', checkId: 'c' },
        at(9),
      );
    }
    for (const { id: signId } of release?.roadSigns.slice(0, 4) ?? []) {
      for (const direction of ['sign-to-name', 'name-to-sign'] as const) {
        const sign = { signId, chosenId: signId, direction, roundId: `round-${direction}` };
        recordSignAnswer(openStore(), { package: 'test', ...sign }, at(8));
      }
    }
    toggleSaved(openStore(), 'test', release?.questions[70]?.id ?? '', now);
    for (const [activity, minutes] of [
      ['practice', 14],
      ['exam', 7],
      ['lesson', 3],
    ] as const) {
      addStudyTime(openStore(), {
        package: 'test',
        activityId: activity,
        activity,
        day: dateOf(new Date(now)),
        from: now - minutes * minute,
        to: now,
        questions: 10,
      });
    }
  }

  const pages = [
    ['Home', '/', 'home', 'standing-open'],
    ['Framsteg', '/progress', 'progress'],
    ['Övning', '/practice', 'practice'],
    ['Din plan', '/plan', 'plan'],
    ['Prov', '/exam', 'exam-page'],
    ['Teorikunskap', '/book', 'book'],
    ['Vägmärken', '/signs', 'signs'],
  ] as const;

  /** Opens the page anew and expects it to say the same as `shown`. */
  async function expectAsNew(shown: readonly string[], url: string, parts: readonly string[]) {
    await screen.unmount();
    await renderRouter(appDirectory, { initialUrl: url });
    await settle();
    expect(shown).toEqual(words(...parts));
  }

  it.each(pages)(
    '%s says the same when the learner comes back to it as when the app starts on it',
    async (_name, url, ...parts) => {
      answer(0, 10, 3, 'before');
      await renderRouter(appDirectory, { initialUrl: url });
      await settle();
      const before = words(...parts);

      await go(() => {
        router.push('/settings');
      });
      doOfEverything();
      await go(() => {
        router.back();
      });
      const after = words(...parts);
      expect(after).not.toEqual(before);
      await expectAsNew(after, url, parts);
    },
    30_000,
  );

  it.each(pages)(
    '%s says it while it shows, when a sync brings what the learner did on another device',
    async (_name, url, ...parts) => {
      answer(0, 10, 3, 'before');
      await renderRouter(appDirectory, { initialUrl: url });
      await settle();
      const before = words(...parts);

      doOfEverything();
      await go(noteBehindPages);
      const after = words(...parts);
      expect(after).not.toEqual(before);
      await expectAsNew(after, url, parts);
    },
    30_000,
  );

  it.each([
    ['Home', '/', 'home', 'standing-open'],
    ['Din plan', '/plan', 'plan'],
  ] as const)(
    '%s begins the new day when the learner comes back to an app left open since yesterday',
    async (_name, url, ...parts) => {
      const listeners = new Set<(state: AppStateStatus) => void>();
      jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, listener) => {
        listeners.add(listener);
        return { remove: () => listeners.delete(listener) };
      });
      const change = (state: AppStateStatus) =>
        go(() => {
          for (const listener of listeners) listener(state);
        });
      doOfEverything();
      await renderRouter(appDirectory, { initialUrl: url });
      await settle();
      const yesterday = words(...parts);

      await change('background');
      jest.setSystemTime(now + day);
      await change('active');
      const today = words(...parts);
      expect(today).not.toEqual(yesterday);
      await expectAsNew(today, url, parts);
    },
    30_000,
  );
});
