// The readiness view (SWR-APP-031 to SWR-APP-033) and the progress per test
// area (SWR-APP-034), rendered from the core's estimates for made-up
// learners in a package of 240 questions in three test areas.
import { beforeEach, describe, expect, it } from '@jest/globals';
import {
  estimateReadiness,
  type AnswerEvent,
  type ExamFormat,
  type ExamQuestion,
} from '@kortklar/core';
import { render, screen, within } from '@testing-library/react-native';

import { meaningColours } from '../design/tokens';
import { LanguageProvider } from '../i18n/LanguageProvider';
import { clearStoredChoices, setDeviceLanguage } from '../test/device';

import { AreaProgressList } from './AreaProgressList';
import { ReadinessView } from './ReadinessView';
import { percentOf, progressSummary, readinessOn, type ProgressInput } from './summary';
import type { TestAreas } from './TestArea';

const minute = 60_000;
const day = 24 * 60 * minute;
const now = Date.UTC(2026, 11, 11, 12);

const areaIds = ['vehicle', 'rules', 'safety'] as const;
type AreaId = (typeof areaIds)[number];

const testAreas: TestAreas = [
  { id: 'vehicle', name: { sv: 'Fordonet', en: 'The vehicle', ar: 'المركبة', so: 'Gaariga' } },
  {
    id: 'rules',
    name: { sv: 'Trafikregler', en: 'Traffic rules', ar: 'قواعد المرور', so: 'Xeerarka' },
  },
  { id: 'safety', name: { sv: 'Säkerhet', en: 'Safety', ar: 'السلامة', so: 'Nabadgelyada' } },
];

/** 80 questions in each test area, each with a knowledge point of its own. */
const questions: ExamQuestion[] = areaIds.flatMap((testArea) =>
  Array.from({ length: 80 }, (_, index) => ({
    id: `${testArea}-${String(index)}`,
    testArea,
    knowledgePoint: `${testArea}-${String(index)}`,
  })),
);

/** An exam of 12 questions, 4 from each area, of which 10 are scored and 8 pass. */
const format: ExamFormat = {
  questions: 12,
  scored: 10,
  passMark: 8,
  timeLimitMinutes: 10,
  questionsPerTestArea: { vehicle: 4, rules: 4, safety: 4 },
};

/**
 * One answer two days ago to each of the first questions of each area, as
 * many as `counts` gives, of which the share in `correct` is right.
 */
function answers(
  counts: Record<AreaId, number>,
  correct: Partial<Record<AreaId, number>> = {},
): AnswerEvent[] {
  let time = now - 2 * day;
  return areaIds.flatMap((area) => {
    const count = counts[area];
    const right = Math.round((correct[area] ?? 1) * count);
    return questions
      .filter((question) => question.testArea === area)
      .slice(0, count)
      .map((question, index) => {
        time += minute;
        return {
          questionId: question.id,
          correct: index < right,
          sessionId: 'practice',
          answeredAt: time,
        };
      });
  });
}

function inputFor(events: AnswerEvent[]): ProgressInput {
  return { questions, events, examSessionIds: new Set(), format, now };
}

async function renderReadiness(events: AnswerEvent[]) {
  await render(
    <LanguageProvider>
      <ReadinessView summary={progressSummary(inputFor(events))} testAreas={testAreas} />
    </LanguageProvider>,
  );
}

async function renderProgress(events: AnswerEvent[]) {
  const summary = progressSummary(inputFor(events));
  await render(
    <LanguageProvider>
      <AreaProgressList areas={summary.areas} testAreas={testAreas} pass={summary.pass} />
    </LanguageProvider>,
  );
}

/** The bar of a test area's row and its parts, which screen readers skip. */
function barOf(row: string) {
  const bar = (testID: string) =>
    within(screen.getByTestId(row)).getByTestId(testID, { includeHiddenElements: true });
  return { bar: bar('area-bar'), fill: bar('area-bar-fill'), pass: bar('area-bar-pass') };
}

/** Expects the bar of a test area's row in the colour of its meaning, with the pass mark at 80 %. */
function expectBar(row: string, meaning: 'good' | 'gap', percent: number) {
  const { bar, fill, pass } = barOf(row);
  expect(fill).toHaveStyle({
    backgroundColor: meaningColours[meaning].mark,
    width: `${String(percent)}%`,
  });
  expect(pass).toHaveStyle({ start: '80%' });
  // Screen readers hear the share and the pass mark in words, and skip the bar.
  expect(bar).toHaveProp('accessibilityElementsHidden', true);
  expect(bar).toHaveProp('importantForAccessibility', 'no-hide-descendants');
}

beforeEach(() => {
  clearStoredChoices();
  setDeviceLanguage('sv');
});

describe('the readiness estimate (SWR-APP-032, SWR-APP-033)', () => {
  it.each([
    { learner: '149 answers', counts: { vehicle: 50, rules: 50, safety: 49 } },
    { learner: '150 answers with 9 in one area', counts: { vehicle: 71, rules: 70, safety: 9 } },
  ])(
    'TC-APP-026 shows the answers still needed, not the estimate, for $learner',
    async ({ counts }) => {
      await renderReadiness(answers(counts));

      expect(
        screen.getByText('Svara på 1 fråga till, så ser du din chans att klara provet.'),
      ).toBeOnTheScreen();
      expect(
        screen.getByText(
          'Uppskattningen kräver svar på minst 150 frågor, varav minst 10 i varje provområde.',
        ),
      ).toBeOnTheScreen();
      expect(screen.queryByTestId('readiness-estimate')).not.toBeOnTheScreen();
    },
  );

  it('TC-APP-026 shows the estimate for 150 answers with at least 10 in each area', async () => {
    await renderReadiness(answers({ vehicle: 50, rules: 50, safety: 50 }));

    expect(screen.getByTestId('readiness-estimate')).toBeOnTheScreen();
    expect(screen.queryByTestId('readiness-needed')).not.toBeOnTheScreen();
  });

  it('TC-APP-025 shows the expected share of correct answers in each test area next to the overall estimate', async () => {
    const events = answers(
      { vehicle: 50, rules: 50, safety: 50 },
      { vehicle: 1, rules: 0.6, safety: 0.2 },
    );
    const { probability, areas } = estimateReadiness({
      ...inputFor(events),
      examSessionIds: new Set(),
    });
    const share = (area: AreaId) =>
      areas.find((candidate) => candidate.testArea === area)?.expectedShare ?? NaN;
    expect(share('vehicle')).toBeGreaterThan(share('rules'));
    expect(share('rules')).toBeGreaterThan(share('safety'));

    await renderReadiness(events);

    expect(screen.getByTestId('readiness-probability')).toHaveTextContent(
      `${String(Math.round(100 * probability))} %`,
    );
    expect(
      screen.getByRole('header', { name: 'Väntat resultat per provområde' }),
    ).toBeOnTheScreen();
    for (const [area, name] of [
      ['vehicle', 'Fordonet'],
      ['rules', 'Trafikregler'],
      ['safety', 'Säkerhet'],
    ] as const) {
      const row = within(screen.getByTestId(`expected-${area}`));
      expect(row.getByText(name)).toBeOnTheScreen();
      expect(
        row.getByText(`${String(Math.round(100 * share(area)))} % rätt väntas`),
      ).toBeOnTheScreen();
    }
    expect(screen.getAllByTestId(/^expected-/).map((row) => String(row.props.testID))).toEqual([
      'expected-vehicle',
      'expected-rules',
      'expected-safety',
    ]);
  });

  it("TC-APP-168 colours each area's expected share against the pass mark, which it marks on the bar and says in words", async () => {
    const events = answers(
      { vehicle: 50, rules: 50, safety: 50 },
      { vehicle: 1, rules: 0.6, safety: 0.2 },
    );
    const { areas } = estimateReadiness({ ...inputFor(events), examSessionIds: new Set() });
    const percent = (area: AreaId) =>
      percentOf(areas.find((candidate) => candidate.testArea === area)?.expectedShare ?? NaN);
    // Fordonet is at or over the pass mark of 8 of 10, and Säkerhet under it.
    expect(percent('vehicle')).toBeGreaterThanOrEqual(80);
    expect(percent('safety')).toBeLessThan(80);

    await renderReadiness(events);

    expect(screen.getByTestId('pass-line-expected')).toHaveTextContent(
      'Strecket visar gränsen för godkänt: 80 % rätt.',
    );
    expectBar('expected-vehicle', 'good', percent('vehicle'));
    expectBar('expected-safety', 'gap', percent('safety'));
  });

  it('counts the answers still needed with the plural forms of Arabic', async () => {
    setDeviceLanguage('ar', 'rtl');
    await renderReadiness(answers({ vehicle: 50, rules: 50, safety: 48 }));

    expect(
      screen.getByText('أجب عن سؤالين آخرين لترى فرصتك في النجاح في الاختبار.'),
    ).toBeOnTheScreen();
  });
});

describe('the progress per test area (SWR-APP-034)', () => {
  it('shows the questions answered, the share right in the latest answer, and the change since 30 days earlier', async () => {
    const event = (questionId: string, correct: boolean, answeredAt: number): AnswerEvent => ({
      questionId,
      correct,
      sessionId: 'practice',
      answeredAt,
    });
    await renderProgress([
      // Then 1 of 2 right, now 2 of 2: up 50 points.
      event('vehicle-0', false, now - 40 * day),
      event('vehicle-1', true, now - 40 * day + minute),
      event('vehicle-0', true, now - day),
      // Then 1 of 1 right, now 0 of 1: down 100 points.
      event('rules-0', true, now - 40 * day + 2 * minute),
      event('rules-0', false, now - day + minute),
    ]);

    const vehicle = within(screen.getByTestId('progress-vehicle'));
    expect(vehicle.getByText('2 frågor besvarade')).toBeOnTheScreen();
    expect(vehicle.getByText('100 % rätt i det senaste svaret')).toBeOnTheScreen();
    expect(vehicle.getByText('Upp 50 procentenheter på 30 dagar')).toBeOnTheScreen();

    const rules = within(screen.getByTestId('progress-rules'));
    expect(rules.getByText('1 fråga besvarad')).toBeOnTheScreen();
    expect(rules.getByText('0 % rätt i det senaste svaret')).toBeOnTheScreen();
    expect(rules.getByText('Ned 100 procentenheter på 30 dagar')).toBeOnTheScreen();

    expect(
      within(screen.getByTestId('progress-safety')).getByText('Inga svar ännu'),
    ).toBeOnTheScreen();
  });

  it("TC-APP-168 colours each area's share right against the pass mark, which it marks on the bar and says in words", async () => {
    await renderProgress([
      { questionId: 'vehicle-0', correct: true, sessionId: 'practice', answeredAt: now - day },
      { questionId: 'rules-0', correct: true, sessionId: 'practice', answeredAt: now - day },
      { questionId: 'rules-1', correct: false, sessionId: 'practice', answeredAt: now - day },
    ]);

    expect(screen.getByTestId('pass-line-progress')).toHaveTextContent(
      'Strecket visar gränsen för godkänt: 80 % rätt.',
    );
    expectBar('progress-vehicle', 'good', 100);
    expectBar('progress-rules', 'gap', 50);
  });

  it('shows no change before the learner has answers from 30 days earlier, and says when the share is unchanged', async () => {
    await renderProgress([
      { questionId: 'vehicle-0', correct: true, sessionId: 'practice', answeredAt: now - day },
      { questionId: 'rules-0', correct: true, sessionId: 'practice', answeredAt: now - 40 * day },
    ]);

    const vehicle = within(screen.getByTestId('progress-vehicle'));
    expect(vehicle.getByText('1 fråga besvarad')).toBeOnTheScreen();
    expect(vehicle.queryByText(/på 30 dagar/)).not.toBeOnTheScreen();
    expect(
      within(screen.getByTestId('progress-rules')).getByText('Oförändrat på 30 dagar'),
    ).toBeOnTheScreen();
  });
});

describe('the readiness estimate on the date of an official test (SWR-APP-056)', () => {
  it('TC-APP-043 counts only the answers given until the end of the test date', () => {
    const endOfTestDay = now - day;
    // 150 answers two days ago, of which 80% are right, and the same
    // questions answered wrong after the test.
    const before = answers(
      { vehicle: 50, rules: 50, safety: 50 },
      { vehicle: 0.8, rules: 0.8, safety: 0.8 },
    );
    const after = before.map((event, index) => ({
      ...event,
      correct: false,
      answeredAt: endOfTestDay + (index + 1) * minute,
    }));
    const input = { questions, examSessionIds: new Set<string>(), format };

    const sent = readinessOn({ ...input, events: [...before, ...after] }, endOfTestDay);

    expect(sent).toBe(
      percentOf(estimateReadiness({ ...input, events: before, now: endOfTestDay }).probability),
    );
    expect(sent).not.toBe(readinessOn({ ...input, events: [...before, ...after] }, now));
    // With one answer less, the learner had too few answers on the test date.
    expect(readinessOn({ ...input, events: before.slice(1) }, endOfTestDay)).toBeNull();
  });
});
