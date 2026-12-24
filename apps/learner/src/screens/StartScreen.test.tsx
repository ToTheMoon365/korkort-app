// Home (S01) as a hub through the app's real layout, router and local store,
// with the release of the test package: 90 questions and 9 moments in 3 test
// areas, a lesson for every moment, and an exam of 12 questions, 10 scored,
// with the pass mark 8.
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { parseRelease } from '@teoriproffs/content-schema';
import type { MomentState, PlanStep, StudyActivity } from '@teoriproffs/core';
import { addStudyTime, lessonOf, recordAnswer, recordCheckAnswer } from '@teoriproffs/local-store';
import { router } from 'expo-router';
import { act, fireEvent, renderRouter, screen, within } from 'expo-router/testing-library';

import RootLayout from '../../app/_layout';
import * as releases from '../content/releases';
import { dateOf } from '../dates';
import { meaningColours } from '../design/tokens';
import { learnerAnswers } from '../newLearner/answers';
import * as planFacts from '../plan/planFacts';
import type { PlanFacts } from '../plan/planFacts';
import { openStore } from '../store/StoreProvider';
import { expectAccessible } from '../test/accessibility';
import { clearStoredChoices, deleteStore, setDeviceLanguage } from '../test/device';
import { takeExam } from '../test/exams';

import { CheckScreen } from './CheckScreen';
import { PartUnderDevelopmentScreen } from './PartUnderDevelopmentScreen';
import { PlanScreen } from './PlanScreen';
import { PracticeScreen } from './PracticeScreen';
import { StartScreen } from './StartScreen';

const routes = {
  _layout: RootLayout,
  index: StartScreen,
  soon: PartUnderDevelopmentScreen,
  plan: PlanScreen,
  'practice/index': PracticeScreen,
  'book/check': CheckScreen,
};

const minute = 60_000;
const start = Date.UTC(2026, 11, 11, 9);

const [testRelease] = releases
  .bundledReleases()
  .map(parseRelease)
  .filter((release) => release.package.id === 'test');
if (testRelease === undefined) throw new Error('The development build has no test package.');

/** Answers the first `count` questions of the package in practice, the first `wrong` of them wrongly. */
function answer(count: number, wrong = 0) {
  testRelease?.questions.slice(0, count).forEach((question, index) => {
    const option = question.options.find((candidate) => candidate.correct === index >= wrong);
    if (option === undefined) throw new Error(`Question ${question.id} has no correct option.`);
    recordAnswer(
      openStore(),
      { package: 'test', questionId: question.id, answer: option.id, sessionId: 'practice' },
      { now: start - (count - index) * minute, random: new Uint8Array(10).fill(index + 1) },
    );
  });
}

async function openHome() {
  await renderRouter(routes, { initialUrl: '/' });
}

/** Adds `minutes` of study time to an activity today, from the start of the test. */
function study(activity: StudyActivity, minutes: number) {
  addStudyTime(openStore(), {
    package: 'test',
    activityId: `${activity}-today`,
    activity,
    day: dateOf(new Date(start)),
    from: start,
    to: start + minutes * minute,
  });
}

/** The plan of today as `change` makes it from the one that the store gives. */
function planWith(change: (facts: PlanFacts) => PlanFacts) {
  const actual = planFacts.planOfToday;
  jest.spyOn(planFacts, 'planOfToday').mockImplementation((...request) => {
    const facts = actual(...request);
    return facts && change(facts);
  });
}

/** Today's session as the given steps, in place of those that the plan gives. */
function sessionOfSteps(steps: PlanStep[], change: (facts: PlanFacts) => PlanFacts = (f) => f) {
  planWith((facts) => change({ ...facts, plan: { ...facts.plan, session: steps } }));
}

/** The plan ranking its moments by the test areas, with these expected shares, and today's session. */
function byAreas(shares: readonly (readonly [string, number])[], steps: PlanStep[]) {
  sessionOfSteps(steps, (facts) => ({
    ...facts,
    plan: {
      ...facts.plan,
      order: { ...facts.plan.order, byArea: true },
      likely: {
        ...facts.plan.likely,
        areas: shares.map(([testArea, expectedShare]) => ({ testArea, expectedShare })),
      },
    },
  }));
}

const shares = [
  ['area-1', 0.4],
  ['area-2', 0.7],
  ['area-3', 0.8],
] as const;

beforeEach(() => {
  jest.useFakeTimers({ now: start });
  jest.spyOn(releases, 'bundledReleases').mockReturnValue([testRelease]);
  clearStoredChoices();
  deleteStore();
  setDeviceLanguage('sv');
  learnerAnswers.begin('');
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

describe('Home as a hub (D-148, D-161, D-163)', () => {
  it('greets the learner by name with the days to the test, and has a door to each part in order', async () => {
    learnerAnswers.set({ name: 'Elin', test: '2027-01-17' });
    await openHome();

    expect(screen.getByText('Hej Elin')).toBeOnTheScreen();
    expect(screen.getByText('37 dagar till provet')).toBeOnTheScreen();
    const doors = screen
      .getAllByTestId(/^door-[a-z]+$/u)
      .map((door) => door.props.testID as string);
    expect(doors).toEqual([
      'door-plan',
      'door-book',
      'door-signs',
      'door-practice',
      'door-exam',
      'door-sim',
      'door-drive',
    ]);
    expect(screen.getByRole('button', { name: 'Din plan, Idag 0 av 20 min' })).toBeOnTheScreen();
    expect(
      screen.getByRole('button', { name: 'Teorikunskap, Teorin bakom svaren' }),
    ).toBeOnTheScreen();
    expect(
      screen.getByRole('button', { name: 'Övning, Hitta dina starka och svaga sidor' }),
    ).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Prov, 12 frågor på 10 minuter' })).toBeOnTheScreen();
  });

  it('TC-APP-207 says on the door of Prov in one word how the latest exam went', async () => {
    const hour = 60 * minute;
    for (const [right, word, meaning] of [
      [5, 'underkänd', 'gap'],
      [8, 'godkänd', 'good'],
      [7, 'underkänd', 'gap'],
    ] as const) {
      takeExam({ right, at: Date.now() - minute });
      await openHome();

      expect(
        screen.getByRole('button', { name: `Prov, Senaste provet: ${word}` }),
      ).toBeOnTheScreen();
      expect(within(screen.getByTestId('door-exam')).getByText(word)).toHaveStyle({
        color: meaningColours[meaning].ink,
      });
      await screen.unmount();
      jest.setSystemTime(Date.now() + hour);
    }
  });

  it('names the test area where the learner is weakest on the door of Övning, and opens the practice', async () => {
    answer(20);
    await openHome();

    expect(screen.getByTestId('door-practice-line')).toHaveTextContent(
      /^Svagast just nu: Testområde \d$/u,
    );

    await fireEvent.press(screen.getByTestId('door-practice'));

    expect(screen.getByTestId('practice')).toBeOnTheScreen();
  });

  it('opens Din plan (S32) from its door', async () => {
    await openHome();

    await fireEvent.press(screen.getByTestId('door-plan'));

    expect(screen.getByTestId('plan')).toBeOnTheScreen();
    expect(screen.getByTestId('plan-title')).toHaveTextContent('Inget provdatum än');
  });

  it('says that no test is booked, and greets without a name when there is none', async () => {
    await openHome();

    expect(screen.getByText('Hej!')).toBeOnTheScreen();
    expect(screen.getByText('Inget prov bokat än')).toBeOnTheScreen();
  });

  it('opens S42 for a part that the app has nothing of yet, and goes back to Home', async () => {
    await openHome();

    await fireEvent.press(screen.getByTestId('door-sim'));

    expect(screen.getByRole('header', { name: 'Under utveckling' })).toBeOnTheScreen();
    expect(screen.getByText('Simulator')).toBeOnTheScreen();
    expect(screen.getByTestId('under-development-line')).toHaveTextContent(
      'Här kommer trafiksituationer som du löser själv, och du ser vad som händer.',
    );

    await fireEvent.press(screen.getByRole('button', { name: 'Tillbaka' }));

    expect(screen.getByTestId('home')).toBeOnTheScreen();
  });
});

describe('TC-APP-138 where the learner stands (SWR-APP-175)', () => {
  it('says how many answers are left before the 20th answer, and shows no score', async () => {
    answer(19);
    await openHome();

    expect(screen.getByTestId('standing-first')).toHaveTextContent(
      'Din första bild kommer efter 1 fråga till.',
    );
    expect(screen.queryByTestId('standing-score')).toBeNull();
  });

  it('shows the likely score with its range from the 20th answer, and the pass mark on the ring', async () => {
    answer(20);
    await openHome();

    expect(screen.getByTestId('standing-score')).toHaveTextContent(/^\d+ av 10$/u);
    // The ring is a picture, which TalkBack skips: the score says the same in words.
    expect(screen.getByTestId('card-ring-mark', { includeHiddenElements: true })).toBeOnTheScreen();
    expect(screen.getByTestId('standing-range')).toHaveTextContent(
      /^Trolig poäng \d+–\d+ · godkänt 8$/u,
    );
    expect(screen.queryByTestId('standing-first')).toBeNull();
  });
});

describe('TC-APP-124 the first step from the level (SWR-APP-158)', () => {
  it('offers the plan’s first moment to a learner who has just begun, and to one who skipped the question', async () => {
    learnerAnswers.set({ level: 'begun' });
    await openHome();

    expect(screen.getByTestId('next-step-title')).toHaveTextContent('Testmoment 1 i testområde 1');
    expect(screen.getByTestId('next-step-why')).toHaveTextContent('Här börjar planen.');
  });

  it('offers questions from all test areas to a learner who has studied some', async () => {
    learnerAnswers.set({ level: 'some' });
    await openHome();

    expect(screen.getByTestId('next-step-title')).toHaveTextContent('Frågor från alla områden');
  });

  it('offers an exam simulation to a learner whose test is soon', async () => {
    learnerAnswers.set({ level: 'soon' });
    await openHome();

    expect(screen.getByTestId('next-step-title')).toHaveTextContent('Ett helt prov');
  });

  it('TC-APP-134 offers the plan’s next moment once the learner has answered, in the plan’s order', async () => {
    learnerAnswers.set({ level: 'some' });
    answer(1);
    await openHome();

    expect(screen.getByTestId('next-step-title')).toHaveTextContent('Testmoment 1 i testområde 1');
    expect(screen.getByTestId('next-step-why')).toHaveTextContent('Nästa moment i planen.');
  });
});

describe('TC-APP-134 the reason for the next step (SWR-APP-170, D-172)', () => {
  it('TC-APP-134 names the weakest test area for the moment of now, with what it holds and its minutes', async () => {
    answer(1);
    byAreas(shares, [{ kind: 'moment', moment: 'test-moment-1-1', lesson: false }]);
    await openHome();

    expect(screen.getByTestId('next-step')).toHaveProp(
      'accessibilityLabel',
      'Nästa steg. Testmoment 1 i testområde 1. Kontroll och 6\u00a0skyltar · 7 min. Testområde 1 är ditt svagaste område.',
    );
    expect(screen.queryByTestId('next-step-bring')).not.toBeOnTheScreen();
  });

  it('TC-APP-134 says that the plan takes the weakest areas first for a moment of another area', async () => {
    answer(1);
    byAreas(shares, [{ kind: 'moment', moment: 'test-moment-2-1', lesson: false }]);
    await openHome();

    expect(screen.getByTestId('next-step-title')).toHaveTextContent('Testmoment 1 i testområde 2');
    expect(screen.getByTestId('next-step-why')).toHaveTextContent(
      'Planen tar dina svagaste områden först.',
    );
  });

  it('TC-APP-134 says that the check showed a gap for a moment not understood, with its lesson', async () => {
    answer(1);
    sessionOfSteps([{ kind: 'moment', moment: 'test-moment-1-1', lesson: true }], (facts) => ({
      ...facts,
      states: new Map<string, MomentState>([['test-moment-1-1', 'not understood']]),
    }));
    await openHome();

    expect(screen.getByTestId('next-step')).toHaveProp(
      'accessibilityLabel',
      'Nästa steg. Testmoment 1 i testområde 1. Lektion, kontroll och 6\u00a0skyltar · 13 min. Kontrollen visade en lucka. Läs igen.',
    );
  });

  it('TC-APP-134 names the test area of most mistakes of the latest exam', async () => {
    answer(1);
    sessionOfSteps(
      [
        {
          kind: 'mistakes',
          questions: ['test-q-1-01', 'test-q-2-01', 'test-q-2-02', 'test-q-2-03', 'test-q-1-02'],
        },
      ],
      (facts) => ({ ...facts, latestExamDay: facts.today - 1 }),
    );
    await openHome();

    expect(screen.getByTestId('next-step-title')).toHaveTextContent('Felen från provet igår');
    expect(screen.getByTestId('next-step')).toHaveProp(
      'accessibilityLabel',
      expect.stringMatching(/\. 5 fel · \d+ min\. Mest Testområde 2, från gårdagens prov\.$/u),
    );
  });

  it('TC-APP-134 says that the checks are of the moments behind the mistakes of the exam', async () => {
    answer(1);
    sessionOfSteps(
      [{ kind: 'checks', moments: ['test-moment-1-1', 'test-moment-2-1'] }],
      (facts) => ({ ...facts, latestExamDay: facts.today - 1 }),
    );
    await openHome();

    expect(screen.getByTestId('next-step-title')).toHaveTextContent('Momenten bakom felen');
    expect(screen.getByTestId('next-step-why')).toHaveTextContent('Momenten bakom felen i provet.');
  });

  it('TC-APP-134 says that the learner now practises with whole exams', async () => {
    answer(1);
    sessionOfSteps([{ kind: 'exam' }]);
    await openHome();

    expect(screen.getByTestId('next-step-title')).toHaveTextContent('Ett helt prov');
    expect(screen.getByTestId('next-step-why')).toHaveTextContent('Nu övar du på hela prov.');
  });

  it('TC-APP-134 says that it is time to book the test to a provklar learner without a test date', async () => {
    answer(1);
    sessionOfSteps([{ kind: 'repetition', questions: 10 }]);
    await openHome();

    expect(screen.getByTestId('next-step-title')).toHaveTextContent('Repetition');
    expect(screen.getByTestId('next-step-why')).toHaveTextContent(
      'Du är provklar. Dags att boka provet.',
    );
  });

  it('TC-APP-134 keeps the knowledge of a provklar learner with a test date warm', async () => {
    learnerAnswers.set({ test: '2027-01-17' });
    answer(1);
    sessionOfSteps([{ kind: 'repetition', questions: 10 }]);
    await openHome();

    expect(screen.getByTestId('next-step-why')).toHaveTextContent(
      'Du är provklar. Håll kunskapen varm.',
    );
  });

  it('TC-APP-134 welcomes the learner back with a warm-up, without what to bring', async () => {
    answer(1);
    sessionOfSteps([{ kind: 'warm-up', questions: 10 }]);
    await openHome();

    expect(screen.getByTestId('next-step-title')).toHaveTextContent('Uppvärmning');
    expect(screen.getByTestId('next-step-why')).toHaveTextContent(
      'Välkommen tillbaka. Vi börjar med det du kunde.',
    );
    expect(screen.queryByTestId('next-step-bring')).not.toBeOnTheScreen();
  });

  it('TC-APP-134 gives the weak questions their reason', async () => {
    answer(1);
    const weak = testRelease.questions.slice(0, 10).map((question) => question.id);
    sessionOfSteps([{ kind: 'weak', questions: weak }]);
    await openHome();

    expect(screen.getByTestId('next-step-title')).toHaveTextContent('Dina svaga frågor');
    expect(screen.getByTestId('next-step-why')).toHaveTextContent(
      'Frågor du har svarat fel på eller är osäker på.',
    );
  });

  it('TC-APP-134 starts with Börja the same step as Din plan’s Börja', async () => {
    learnerAnswers.set({ level: 'some' });
    answer(1);
    await openHome();

    const title = 'Testmoment 1 i testområde 1';
    expect(screen.getByTestId('next-step-title')).toHaveTextContent(title);
    await fireEvent.press(screen.getByTestId('door-plan'));
    expect(within(screen.getByTestId('plan-step-0')).getByText(title)).toBeOnTheScreen();

    await act(() => {
      router.back();
    });
    await fireEvent.press(screen.getByTestId('start'));
    expect(screen.getByTestId('check')).toBeOnTheScreen();
  });
});

describe('TC-APP-167 today’s minutes on Home (SWR-APP-211, SWR-APP-181)', () => {
  it('TC-APP-167 shows the minutes of today against the daily goal on Din plan’s door', async () => {
    answer(1);
    study('practice', 7);
    await openHome();

    expect(screen.getByTestId('door-plan-line')).toHaveTextContent('Idag 7 av 15 min');
    expect(screen.getByTestId('door-plan-track')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Din plan, Idag 7 av 15 min' })).toBeOnTheScreen();
    expect(screen.getByTestId('next-step-label')).toHaveTextContent('Nästa steg');
  });

  it('TC-APP-167 says that the day is done once the goal is reached, and asks Mer idag?', async () => {
    answer(1);
    study('practice', 16);
    await openHome();

    expect(screen.getByTestId('door-plan-line')).toHaveTextContent('Klart för idag · 16 min');
    expect(screen.getByTestId('next-step-label')).toHaveTextContent('Mer idag?');
    expect(screen.getByTestId('next-step-why')).toHaveTextContent('Om du vill göra mer idag.');
  });

  it('TC-APP-167 says that the test is today, with a warm-up and what to bring', async () => {
    learnerAnswers.set({ test: '2026-12-11' });
    answer(1);
    await openHome();

    expect(screen.getByTestId('door-plan-line')).toHaveTextContent('Provet idag');
    expect(screen.queryByTestId('door-plan-track')).not.toBeOnTheScreen();
    expect(screen.getByTestId('next-step-title')).toHaveTextContent('Uppvärmning');
    expect(screen.getByTestId('next-step-why')).toHaveTextContent(
      'Lycka till idag. Bara frågor du kan.',
    );
    expect(screen.getByTestId('next-step-bring')).toHaveTextContent(
      'Ta med giltig legitimation till provet.',
    );
    expectAccessible();
  });
});

/** Opens Din plan from Home and goes back, so that Home reads the device again as it comes into view. */
async function awayAndBack() {
  await fireEvent.press(screen.getByTestId('door-plan'));
  await act(() => {
    router.back();
  });
}

/** Lets the half second pass after which a window that comes by itself shows (windowTurn.ts). */
async function windowsRest() {
  await act(async () => {
    await jest.advanceTimersByTimeAsync(500);
  });
}

describe('TC-APP-141 the first result (SWR-APP-182, D-172)', () => {
  it('TC-APP-141 shows Här står du once after the 20th answer, and not again after the 40th', async () => {
    learnerAnswers.set({ level: 'some' });
    answer(19, 3);
    await openHome();
    await windowsRest();
    expect(screen.queryByTestId('first-result')).not.toBeOnTheScreen();

    answer(20, 3);
    await awayAndBack();
    await windowsRest();

    const sheet = screen.getByTestId('first-result');
    expect(within(sheet).getByRole('header', { name: 'Här står du' })).toBeOnTheScreen();
    expect(
      within(sheet).getByText(
        'Efter dina första 20 frågor. Bilden blir skarpare för varje fråga du svarar på.',
      ),
    ).toBeOnTheScreen();
    expect(within(sheet).getByTestId('first-result-score')).toHaveProp(
      'accessibilityLabel',
      expect.stringMatching(
        /^Trolig poäng \d+ av 10, troligen mellan \d+ och \d+\. Godkänt är 8\.$/u,
      ),
    );
    for (const area of ['1', '2', '3']) {
      expect(within(sheet).getByTestId(`first-result-area-area-${area}`)).toHaveProp(
        'accessibilityLabel',
        expect.stringMatching(
          new RegExp(`^Testområde ${area}: \\d+ % rätt\\. Godkänt är 80 %\\.$`, 'u'),
        ),
      );
    }
    // Of the first 20 questions, two to each rule, the first three are wrong: one rule is uneven.
    expect(within(sheet).getByTestId('first-result-uneven')).toHaveProp(
      'accessibilityLabel',
      'Regler du svarar ojämnt på, 1',
    );
    expect(within(sheet).getByTestId('first-result-goal')).toHaveProp(
      'accessibilityLabel',
      'Ditt mål, 15 min om dagen',
    );
    expectAccessible();

    await fireEvent.press(within(sheet).getByRole('button', { name: 'Fortsätt' }));
    expect(screen.queryByTestId('first-result')).not.toBeOnTheScreen();
    expect(screen.getByTestId('next-step')).toBeOnTheScreen();

    await awayAndBack();
    await windowsRest();
    expect(screen.queryByTestId('first-result')).not.toBeOnTheScreen();

    answer(40, 3);
    await awayAndBack();
    await windowsRest();
    expect(screen.queryByTestId('first-result')).not.toBeOnTheScreen();
  });
});

describe("TC-APP-159 the flag of Teorikunskap's door (SWR-APP-203, D-173)", () => {
  /** Takes the check of a moment today with the given answers, right or wrong, in its order. */
  function takeCheck(moment: string, rights: readonly boolean[]) {
    const db = openStore();
    const check = lessonOf(db, 'test', moment)?.check ?? [];
    check.forEach((question, index) => {
      const option = question.options.find(
        (candidate) => candidate.correct === (rights[index] ?? true),
      );
      if (option === undefined) throw new Error(`Question ${question.id} has too few options.`);
      recordCheckAnswer(
        db,
        {
          package: 'test',
          moment,
          question: question.id,
          answer: option.id,
          checkId: `check-${moment}`,
        },
        { now: start - 30 * minute + index * 1000, random: new Uint8Array(10).fill(index + 1) },
      );
    });
  }

  it('flags the two moments to read again in orange after the moment understood, and reads them out', async () => {
    takeCheck('test-moment-1-1', [true, true, true]);
    takeCheck('test-moment-1-2', [true, false, true]);
    takeCheck('test-moment-1-3', [false, false, false]);
    await openHome();

    expect(screen.getByTestId('door-book-line')).toHaveTextContent('1 förstådd');
    const flag = screen.getByTestId('door-book-flag');
    expect(within(flag).getByText('2 att läsa igen')).toHaveStyle({
      color: meaningColours.gap.ink,
      fontWeight: '600',
    });
    expect(screen.getByTestId('door-book')).toHaveProp(
      'accessibilityLabel',
      'Teorikunskap, 1 förstådd, 2 att läsa igen',
    );
  });

  it('gives the flag alone when no moment is understood, and no flag when none is to be read again', async () => {
    takeCheck('test-moment-1-2', [true, false, true]);
    await openHome();

    expect(screen.queryByTestId('door-book-line')).not.toBeOnTheScreen();
    expect(screen.getByTestId('door-book-flag')).toHaveTextContent('1 att läsa igen');
    expect(screen.getByTestId('door-book')).toHaveProp(
      'accessibilityLabel',
      'Teorikunskap, 1 att läsa igen',
    );
  });

  it('says how many moments are understood, with no flag, when none is to be read again', async () => {
    takeCheck('test-moment-1-1', [true, true, true]);
    await openHome();

    expect(screen.getByTestId('door-book-line')).toHaveTextContent('1 förstådd');
    expect(screen.queryByTestId('door-book-flag')).not.toBeOnTheScreen();
  });
});
