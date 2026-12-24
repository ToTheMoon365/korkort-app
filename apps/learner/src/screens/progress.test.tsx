// Framsteg (S16) and a test area in its sheet (S48) through the app's real
// layout, router and local store (WP-073, D-199, D-200). The release is the
// test package with three times its questions, 90 in each of 3 test areas,
// because the chance to pass needs 150 answers (SWR-APP-033). Its exam has 12
// questions, of which 10 count, with the pass mark 8. Today is Friday 11
// December 2026.
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { parseRelease, type ContentRelease } from '@teoriproffs/content-schema';
import { readinessMinimumAnswers } from '@teoriproffs/core';
import { answerEvents, recordAnswer } from '@teoriproffs/local-store';
import { act, fireEvent, renderRouter, screen, waitFor, within } from 'expo-router/testing-library';
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';

import RootLayout from '../../app/_layout';
import * as releases from '../content/releases';
import { dateOf } from '../dates';
import { meaningColours } from '../design/tokens';
import { learnerAnswers } from '../newLearner/answers';
import { keepPlan, readKeptPlan } from '../plan/keptPlan';
import { openStore } from '../store/StoreProvider';
import { clearStoredChoices, deleteStore, setDeviceLanguage } from '../test/device';
import { takeExam } from '../test/exams';

import { ExamScreen } from './ExamScreen';
import { LessonScreen } from './LessonScreen';
import { PlanScreen } from './PlanScreen';
import { PracticeScreen } from './PracticeScreen';
import { PracticeSessionScreen } from './PracticeSessionScreen';
import { ProgressScreen } from './ProgressScreen';
import { ResultReportScreen } from './ResultReportScreen';
import { StartScreen } from './StartScreen';

const routes = {
  _layout: RootLayout,
  index: StartScreen,
  plan: PlanScreen,
  progress: ProgressScreen,
  'book/lesson': LessonScreen,
  'exam/index': ExamScreen,
  'practice/index': PracticeScreen,
  'practice/session': PracticeSessionScreen,
  'result-report': ResultReportScreen,
};

const minute = 60_000;
const day = 24 * 60 * minute;
const now = Date.UTC(2026, 11, 11, 9);

const [testRelease] = releases
  .bundledReleases()
  .map(parseRelease)
  .filter((release) => release.package.id === 'test');
if (testRelease === undefined) throw new Error('The development build has no test package.');

const [area1, area2, area3] = ['area-1', 'area-2', 'area-3'] as const;
const areas = [area1, area2, area3];

/** The test package with three times its questions, and with four moments in Testområde 1. */
const release: ContentRelease = {
  ...testRelease,
  questions: testRelease.questions.flatMap((question) => [
    question,
    { ...question, id: `${question.id}-b` },
    { ...question, id: `${question.id}-c` },
  ]),
  moments: testRelease.moments.map((moment) =>
    moment.id === 'test-moment-2-1'
      ? { ...moment, testArea: area1, knowledgePoints: ['kp-1-05'] }
      : moment.id === 'test-moment-1-1'
        ? { ...moment, knowledgePoints: moment.knowledgePoints.filter((id) => id !== 'kp-1-05') }
        : moment,
  ),
};
const byId = new Map(release.questions.map((question) => [question.id, question]));

/** The IDs of `count` questions of a test area from the place `from` on. */
function some(area: string, count: number, from = 0): string[] {
  return release.questions
    .filter((question) => question.testArea === area)
    .slice(from, from + count)
    .map((question) => question.id);
}

let answered = 0;

/** Answers the questions in practice, a minute apart, `ago` days before now, all right or all wrong. */
function answer(ids: readonly string[], right: boolean, ago: number) {
  ids.forEach((id, index) => {
    const option = byId.get(id)?.options.find((candidate) => candidate.correct === right);
    if (option === undefined) throw new Error(`No such answer to ${id}.`);
    answered += 1;
    recordAnswer(
      openStore(),
      { package: 'test', questionId: id, answer: option.id, sessionId: `day-${String(ago)}` },
      {
        now: now - ago * day - (ids.length - index) * minute,
        random: new Uint8Array(10).map((_, place) => (answered >> (8 * (place % 4))) & 255),
      },
    );
  });
}

/** A learner on the way: 20 answers ten days ago, an exam five days ago and 210 questions in all, Testområde 2 the weakest. */
function onTheWay() {
  answer(some(area1, 7), true, 10);
  answer([...some(area2, 7), ...some(area3, 6)], false, 10);
  takeExam({ right: 5, at: now - 5 * day });
  for (const area of areas) {
    const right = area === area3 ? 53 : area === area1 ? 24 : 8;
    answer(some(area, right, 7), true, 2);
    answer(some(area, 53 - right, 7 + right), false, 1);
  }
  // Testområde 3 is over the pass mark, because she has had all of its 90 questions and got them right again.
  for (let time = 0; time < 3; time += 1) answer(some(area3, 90), true, 0);
}

/** Every answer right: 60 questions are too few for the chance to pass, and 210 make the learner provklar. */
function allRight(perArea: number) {
  for (const area of areas) answer(some(area, 8), true, 6);
  takeExam({ right: 10, at: now - 3 * day });
  for (const area of areas) answer(some(area, perArea), true, 2);
  if (perArea > 50) for (const area of areas) answer(some(area, perArea), true, 1);
}

function setTest(test: string) {
  learnerAnswers.set({ name: 'Elin', test });
}

/** The page over Home, opened from its head. */
async function openFromHome() {
  await renderRouter(routes, { initialUrl: '/' });
  const home = String(screen.getByTestId('standing-open').props.accessibilityLabel);
  await fireEvent.press(screen.getByTestId('standing-open'));
  // The page grows out of the head, and then takes touches (progressOverHome.test.tsx).
  await waitFor(() => {
    expect(screen.getByTestId('progress')).toHaveProp('pointerEvents', 'auto');
  });
  expect(screen).toHavePathname('/progress');
  return home;
}

async function openPage() {
  await renderRouter(routes, { initialUrl: '/progress' });
}

/** Lets what the page does by itself take place. */
async function settle(ms = 1000) {
  await act(async () => {
    await jest.advanceTimersByTimeAsync(ms);
  });
}

async function press(name: string | RegExp) {
  await fireEvent.press(screen.getByRole('button', { name }));
}

const hidden = { includeHiddenElements: true } as const;

function label(testID: string): string {
  return String(screen.getByTestId(testID).props.accessibilityLabel);
}

/** The words on a button. */
function nameOf(testID: string): string {
  const [words] = within(screen.getByTestId(testID)).getByText(/./u).children;
  if (typeof words !== 'string') throw new Error(`${testID} has no words.`);
  return words;
}

/** What the head of the page shows. Screen readers hear it in one sentence, so its texts are hidden from them. */
function shown(testID: string) {
  return screen.getByTestId(testID, hidden);
}

function textOf(testID: string): string {
  return shown(testID)
    .children.filter((child) => typeof child === 'string')
    .join('');
}

/** The test areas of the page in their order, by ID. */
function areaOrder(): string[] {
  return screen
    .getAllByTestId(/^progress-area-area-\d$/u)
    .map((row) => String(row.props.testID).replace('progress-area-', ''));
}

beforeEach(() => {
  jest.useFakeTimers({ now });
  jest.spyOn(releases, 'bundledReleases').mockReturnValue([release]);
  jest.spyOn(Math, 'random').mockReturnValue(0);
  clearStoredChoices();
  deleteStore();
  setDeviceLanguage('sv');
  setTest('');
  // The first result shows once on Home, over its head (C44), and these learners have seen it.
  keepPlan({ ...readKeptPlan(''), firstResult: true });
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

describe('TC-APP-239 Framsteg with a likely score (SWR-APP-286 to SWR-APP-288)', () => {
  it('says what Home says, how far it is to the pass mark, and how the score has moved', async () => {
    onTheWay();
    const home = await openFromHome();

    expect(screen.getByRole('header', { name: 'Här står du' })).toBeOnTheScreen();
    const standing = label('progress-standing');
    const [, score, low, high] =
      /^Trolig poäng (\d+) av 10, troligen mellan (\d+) och (\d+)\. Godkänt är 8\. /u.exec(
        standing,
      ) ?? [];
    const sentence = `Trolig poäng ${String(score)} av 10, troligen mellan ${String(low)} och ${String(high)}. Godkänt är 8.`;
    expect(home).toContain(sentence);
    const left = 8 - Number(score);
    expect(left).toBeGreaterThan(0);
    expect(shown('progress-number')).toHaveTextContent(`${String(score)}av 10`);
    expect(shown('progress-status')).toHaveTextContent(`${String(left)} rätt kvar till godkänt`);
    expect(shown('progress-range')).toHaveTextContent(
      `Trolig poäng ${String(low)}–${String(high)} · godkänt 8`,
    );

    // The chance to pass, in words and on its ten parts.
    expect(standing).toMatch(
      / Idag skulle du klara provet (?:\d gång(?:er)?|mindre än 1 gång) av 10\.$/u,
    );
    const times = Number(/provet (\d) gång/u.exec(standing)?.[1] ?? 0);
    const done = screen.queryAllByTestId('progress-part-done', hidden);
    expect(done).toHaveLength(times);
    expect(screen.getAllByTestId('progress-part', hidden)).toHaveLength(10 - times);

    // The curve from the first day with 20 answers to today, with the exam as a dot.
    const [, first] = /^Din troliga poäng från 1 december till idag: från (\d+) till \d+\./u.exec(
      label('progress-curve'),
    ) ?? [undefined, undefined];
    expect(label('progress-curve')).toBe(
      `Din troliga poäng från 1 december till idag: från ${String(first)} till ${String(score)}. Dina prov: 5 rätt.`,
    );
    expect(screen.getByTestId('progress-gain')).toHaveTextContent(
      `Upp ${String(Number(score) - Number(first))} rätt sedan 1 december`,
    );
    expect(screen.getAllByTestId('progress-curve-exam', hidden)).toHaveLength(1);
    expect(shown('progress-curve-last')).toHaveTextContent(String(score));
    // It ends today, and never says what may come (D-167).
    expect(screen.queryByText(/prognos|kommer att/iu)).toBeNull();
  });

  it('says how many right answers the score is over the pass mark', async () => {
    allRight(20);
    await openPage();

    const score = Number(/^Trolig poäng (\d+) /u.exec(label('progress-standing'))?.[1]);
    expect(score).toBeGreaterThan(8);
    expect(shown('progress-status')).toHaveTextContent(`${String(score - 8)} rätt över godkänt`);
  });

  it('says since which day the learner is provklar, as Din plan does', async () => {
    allRight(70);
    keepPlan({ ...readKeptPlan(''), provklarSince: '2026-12-09' });
    await openPage();

    expect(shown('progress-status')).toHaveTextContent('Provklar sedan 9 dec');
    expect(label('progress-standing')).toMatch(
      /Provklar sedan 9 dec\. Idag skulle du klara provet (?:mer än )?9 gånger av 10\.$/u,
    );
    expect(screen.getAllByTestId('progress-part-done', hidden)).toHaveLength(9);
    expect(screen.getAllByTestId('progress-part', hidden)).toHaveLength(1);
    await screen.unmount();

    await renderRouter(routes, { initialUrl: '/plan' });
    expect(screen.getByText(/9 december/u, hidden)).toBeOnTheScreen();
  });

  it('says on the first day that the curve grows with each day', async () => {
    for (const area of areas) answer(some(area, 8), area !== area2, 0);
    await openPage();

    expect(screen.getByTestId('progress-gain')).toHaveTextContent(
      'Kurvan växer för varje dag du övar.',
    );
    expect(screen.queryByTestId('progress-curve-line', hidden)).toBeNull();
    expect(shown('progress-curve-last')).toBeOnTheScreen();
    expect(shown('progress-change-area-1')).toHaveTextContent('2 svar till');
  });

  it('compares with 30 days ago when the curve is longer', async () => {
    for (const area of areas) answer(some(area, 8), true, 40);
    for (const area of areas) answer(some(area, 20), false, 10);
    await openPage();

    expect(screen.getByTestId('progress-gain')).toHaveTextContent(/^Ner \d+ rätt på 30 dagar$/u);
    expect(label('progress-curve')).toMatch(/^Din troliga poäng från 1 november till idag/u);
  });
});

describe('TC-APP-026 the answers that the chance to pass needs (SWR-APP-033)', () => {
  it.each([
    { name: '149 answers', counts: [50, 50, 49], needed: 1, lacks: [] as string[] },
    { name: '150 answers but only 9 in one area', counts: [71, 70, 9], needed: 1, lacks: [area3] },
  ])('says what is missing after $name', async ({ counts, needed, lacks }) => {
    areas.forEach((area, place) => {
      answer(some(area, counts[place] ?? 0), place !== 1, 3 - place);
    });
    await openPage();

    const standing = label('progress-standing');
    expect(standing).toContain(`Svara på ${String(needed)} fråga till, så ser du din chans.`);
    expect(standing).not.toContain('Idag skulle du klara provet');
    expect(screen.queryByTestId('progress-parts', hidden)).toBeNull();
    const total = counts.reduce((sum, count) => sum + count, 0);
    const style = StyleSheet.flatten(shown('progress-answers').props.style as StyleProp<ViewStyle>);
    expect(Number.parseFloat(String(style?.width))).toBeCloseTo(
      (100 * total) / (total + needed),
      5,
    );
    // The areas that lack answers say how many. When none does, the changes stand there.
    expect(areas.filter((area) => textOf(`progress-change-${area}`).includes('svar till'))).toEqual(
      lacks,
    );
    for (const area of lacks) expect(textOf(`progress-change-${area}`)).toBe('1 svar till');
  });

  it('shows the chance after 150 answers with 10 in each area', async () => {
    const counts = [71, 69, 10];
    expect(counts.reduce((sum, count) => sum + count, 0)).toBe(readinessMinimumAnswers);
    areas.forEach((area, place) => {
      answer(some(area, counts[place] ?? 0), place !== 1, 3 - place);
    });
    await openPage();

    expect(label('progress-standing')).toContain('Idag skulle du klara provet');
    expect(shown('progress-parts')).toBeOnTheScreen();
    expect(screen.queryByTestId('progress-answers', hidden)).toBeNull();
  });
});

describe('TC-APP-025 TC-APP-168 the test areas (SWR-APP-032, SWR-APP-034, SWR-APP-212)', () => {
  it('has the shares and the order of Övning, the weakest first, against the pass mark', async () => {
    onTheWay();
    await openPage();

    expect(areaOrder()[0]).toBe(area2);
    const shares = areas.map((area) => {
      const [, share] =
        /: (\d+) % rätt\. Godkänt är 80 %\./u.exec(label(`progress-area-${area}`)) ?? [];
      return { area, share: Number(share) };
    });
    expect(shares.map(({ area }) => area).sort()).toEqual(areas);
    const order = [...shares].sort((a, b) => a.share - b.share).map(({ area }) => area);
    expect(areaOrder()).toEqual(order);
    for (const { area, share } of shares) {
      expect(shown(`progress-bar-${area}-fill`)).toHaveStyle({
        width: `${String(share)}%`,
        backgroundColor: share >= 80 ? meaningColours.good.mark : meaningColours.gap.mark,
      });
      expect(shown(`progress-bar-${area}-pass`)).toHaveStyle({ start: '80%' });
      expect(shown(`progress-area-${area}`)).toHaveTextContent(
        new RegExp(`${String(share)} %$`, 'u'),
      );
    }
    expect(shares.some(({ share }) => share >= 80)).toBe(true);
    expect(shares.some(({ share }) => share < 80)).toBe(true);

    // The change stands beside the figure, and screen readers hear it in words.
    const change = textOf(`progress-change-${area1}`);
    expect(change).toMatch(/^[+−]\d+$/u);
    expect(label(`progress-area-${area1}`)).toContain(
      `${change.startsWith('+') ? 'Upp' : 'Ner'} ${change.slice(1)} procentenhet`,
    );
    await screen.unmount();

    await renderRouter(routes, { initialUrl: '/practice' });
    for (const { area, share } of shares) {
      expect(label(`practice-area-${area}`)).toContain(`${String(share)} % rätt`);
    }
  });
});

describe('TC-APP-240 a test area in its sheet (SWR-APP-289, SWR-APP-290)', () => {
  it('shows the share, the change, the answers and the three moments with the most mistakes', async () => {
    onTheWay();
    // Testområde 1 has mistakes in four moments: 6 in the third, and fewer in the others.
    answer(some(area1, 6, 60), false, 0);
    answer(['test-q-1-01', 'test-q-1-02', 'test-q-1-01-b', 'test-q-1-09'], false, 0);
    await openPage();
    const share = /: (\d+) % rätt/u.exec(label(`progress-area-${area1}`))?.[1];
    const change = Number(textOf(`progress-change-${area1}`).replace('−', '-'));
    await fireEvent.press(screen.getByTestId(`progress-area-${area1}`));

    const sheet = within(screen.getByTestId('progress-area-sheet'));
    expect(sheet.getByRole('header', { name: 'Testområde 1' })).toBeOnTheScreen();
    expect(sheet.getByTestId('progress-area-share')).toHaveTextContent(`${String(share)} %`);
    expect(sheet.getByTestId('progress-area-bar-fill', hidden)).toHaveStyle({
      width: `${String(share)}%`,
    });
    expect(label('progress-area-change')).toBe(
      `${change > 0 ? 'Upp' : 'Ner'} från ${String(Number(share) - change)} % sedan 1 december`,
    );
    const inArea = new Set(
      answerEvents(openStore(), 'test')
        .map((event) => event.questionId)
        .filter((id) => byId.get(id)?.testArea === area1),
    );
    expect(label('progress-area-answered')).toBe(`${String(inArea.size)} av 90 frågor besvarade`);

    const rows = sheet.getAllByTestId(/^behind-test-moment-/u);
    expect(rows).toHaveLength(3);
    const mistakes = rows.map((row) =>
      Number(/(\d+) fel$/u.exec(String(row.props.accessibilityLabel))?.[1]),
    );
    expect(mistakes).toEqual([...mistakes].sort((a, b) => b - a));
    for (const row of rows) {
      expect(String(row.props.accessibilityLabel)).toMatch(/, Inte gjort, \d+ fel$/u);
    }

    // A moment opens its lesson, and back leads to the page with the sheet gone.
    const [first] = rows;
    if (first === undefined) throw new Error('The sheet has no moment.');
    await fireEvent.press(first);
    expect(screen).toHavePathname('/book/lesson');
    await press('Tillbaka');
    expect(screen).toHavePathname('/progress');
    expect(screen.queryByTestId('progress-area-sheet')).toBeNull();

    await fireEvent.press(screen.getByTestId(`progress-area-${area1}`));
    await press('Öva Testområde 1');
    expect(screen).toHavePathname('/practice/session');
    expect(screen.getByTestId(/^question-test-q-1-/)).toBeOnTheScreen();
  });

  it('says that no mistakes are left, and closes with Stäng', async () => {
    allRight(20);
    await openPage();
    await fireEvent.press(screen.getByTestId(`progress-area-${area1}`));

    const behind = within(screen.getByTestId('progress-behind'));
    expect(behind.getByText('Inga fel kvar här')).toBeOnTheScreen();
    expect(behind.queryByTestId(/^behind-/u)).toBeNull();
    await press('Stäng');
    expect(screen.queryByTestId('progress-area-sheet')).toBeNull();
  });

  it('says what an area lacks before the chance to pass can show', async () => {
    for (const area of areas) answer(some(area, 8), true, 2);
    await openPage();
    await fireEvent.press(screen.getByTestId(`progress-area-${area2}`));

    expect(label('progress-area-change')).toBe('2 svar till behövs i området');
  });
});

describe('TC-APP-241 the button of Framsteg (SWR-APP-291)', () => {
  it('practises the weakest test area, as on Övning, and Klar comes back to new figures', async () => {
    onTheWay();
    await openFromHome();
    expect(screen.getByTestId('progress-start')).toHaveTextContent('Öva Testområde 2');
    const before = label('progress-area-area-2');

    await press('Öva Testområde 2');
    expect(screen).toHavePathname('/practice/session');
    // Twenty more right answers in the area, and one in the session.
    answer(some(area2, 20, 60), true, 0);
    await fireEvent.press(screen.getByTestId('option-a'));
    await press('Svara');
    await press('Avsluta');
    await press('Klar');
    expect(screen).toHavePathname('/progress');
    await settle();
    expect(label('progress-area-area-2')).not.toBe(before);
    const button = nameOf('progress-start');
    await screen.unmount();

    await renderRouter(routes, { initialUrl: '/practice' });
    expect(button).toMatch(/^Öva Testområde \d$/u);
    expect(nameOf('practice-start')).toBe(button);
  });

  it('starts a whole exam once every test area reaches the pass mark, as on Övning', async () => {
    allRight(70);
    await openPage();
    expect(screen.getByTestId('progress-exam')).toHaveTextContent('Starta ett helt prov');
    await press('Starta ett helt prov');
    expect(screen.getByTestId('exam-sheet')).toBeOnTheScreen();
    await screen.unmount();

    await renderRouter(routes, { initialUrl: '/practice' });
    expect(screen.getByTestId('practice-exam')).toHaveTextContent('Starta ett helt prov');
  });
});

describe('TC-APP-242 Framsteg before the first picture (SWR-APP-292)', () => {
  it.each([
    { given: 0, left: '20 svar', minutes: '10 minuter' },
    { given: 6, left: '14 svar', minutes: '7 minuter' },
    { given: 19, left: '1 svar', minutes: '1 minut' },
  ])('says after $given answers what is left and what comes', async ({ given, left, minutes }) => {
    answer(some(area1, given), true, 0);
    await openPage();

    expect(label('progress-standing')).toBe(
      `${String(given)} av 20 svar. ${left} till din första bild. Ungefär ${minutes} till, så ser du var du står.`,
    );
    expect(shown('progress-answers')).toHaveStyle({ width: `${String(5 * given)}%` });
    const grow = within(screen.getByTestId('progress-grow'));
    for (const step of [
      '1. Efter 20 svar. Din troliga poäng på provet.',
      '2. Dag för dag. Din utveckling som en kurva.',
      '3. Efter 150 svar. Din chans att klara provet.',
    ]) {
      expect(grow.getByLabelText(step)).toBeOnTheScreen();
    }
    expect(areas.map((area) => label(`progress-area-${area}`))).toEqual([
      `Testområde 1, ${String(given)} svar`,
      'Testområde 2, 0 svar',
      'Testområde 3, 0 svar',
    ]);
    for (const testID of ['progress-development', 'progress-parts', 'progress-how']) {
      expect(screen.queryByTestId(testID, hidden)).toBeNull();
    }
    expect(screen.queryByText(/ %/u, hidden)).toBeNull();

    await press('Öva blandade frågor');
    expect(screen).toHavePathname('/practice/session');
  });
});

describe('TC-APP-244 the real test and how the app counts (SWR-APP-294, SWR-APP-295)', () => {
  const on = (days: number) => dateOf(new Date(now + days * day));

  it('asks how the real test went from the test day on, and without a date', async () => {
    onTheWay();
    setTest(on(1));
    await openPage();
    expect(screen.queryByTestId('report-result')).toBeNull();
    await screen.unmount();

    for (const { test, line } of [
      { test: on(0), line: 'Idag, berätta sedan hur det gick' },
      { test: on(-1), line: 'Berätta hur det gick' },
      { test: '', line: 'Berätta hur det gick' },
    ]) {
      setTest(test);
      await openPage();
      expect(label('report-result')).toBe(`Ditt riktiga prov, ${line}`);
      await fireEvent.press(screen.getByTestId('report-result'));
      expect(screen).toHavePathname('/result-report');
      await screen.unmount();
    }
  });

  it('says what the figures rest on, that they are no promise, and why nine times of ten', async () => {
    onTheWay();
    await openPage();
    await press('Så räknar vi');

    const sheet = within(screen.getByTestId('progress-how-sheet'));
    for (const text of [
      'De nyaste väger mest.',
      'De senaste 30 dagarna räknas med.',
      'Varför 9 av 10?',
      'Med trolig poäng 8 klarar du provet drygt varannan gång. Därför är du provklar först vid 9 av 10.',
      'Bilden blir säkrare för varje svar. Den är en uppskattning och inget löfte.',
    ]) {
      expect(sheet.getByText(text)).toBeOnTheScreen();
    }
    await press('Stäng');
    expect(screen.queryByTestId('progress-how-sheet')).toBeNull();
  });
});
