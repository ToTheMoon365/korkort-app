// A practice session through the app's real layout, router and local store,
// with the release of the test package that the development build installs.
// The system test cases TC-APP-001, TC-APP-007, TC-APP-009 and TC-APP-109
// check the same on a device.
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { parseRelease } from '@teoriproffs/content-schema';
import { answerEvents, recordAnswer } from '@teoriproffs/local-store';
import { router } from 'expo-router';
import { act, fireEvent, renderRouter, screen, within } from 'expo-router/testing-library';

import RootLayout from '../../app/_layout';
import * as releases from '../content/releases';
import { colours, meaningColours } from '../design/tokens';
import { openStore } from '../store/StoreProvider';
import { clearStoredChoices, deleteStore, setDeviceLanguage } from '../test/device';

import { ExamScreen } from './ExamScreen';
import { PracticeScreen } from './PracticeScreen';
import { PracticeSessionScreen } from './PracticeSessionScreen';
import { ProvisionScreen } from './ProvisionScreen';
import { SettingsScreen } from './SettingsScreen';
import { StartScreen } from './StartScreen';

const routes = {
  _layout: RootLayout,
  index: StartScreen,
  settings: SettingsScreen,
  'practice/index': PracticeScreen,
  'practice/session': PracticeSessionScreen,
  'practice/provision': ProvisionScreen,
  'exam/index': ExamScreen,
};

async function press(name: string | RegExp, role: 'button' | 'link' | 'radio' = 'button') {
  await fireEvent.press(screen.getByRole(role, { name }));
}

/**
 * The release of the test package alone. The development build also carries
 * the preview of the car B drafts and practises it first (WP-045), but the
 * drafts change while the test package stays the same.
 */
const testPackageOnly = releases
  .bundledReleases()
  .map(parseRelease)
  .filter((release) => release.package.id === 'test');

beforeEach(() => {
  jest.spyOn(releases, 'bundledReleases').mockReturnValue(testPackageOnly);
  clearStoredChoices();
  deleteStore();
  setDeviceLanguage('sv');
  // The first question of each group, so that the session is the same in every run.
  jest.spyOn(Math, 'random').mockReturnValue(0);
});

afterEach(() => {
  jest.restoreAllMocks();
});

let answers = 0;

/** The test package's questions of a test area. */
function questionsOf(testArea: string) {
  return (testPackageOnly[0]?.questions ?? []).filter((question) => question.testArea === testArea);
}

/** Answers each question `times` times in practice, right or wrong, a minute apart, up to now. */
function answer(questions: ReturnType<typeof questionsOf>, correct: boolean, times = 1) {
  const all = Array.from({ length: times }, () => questions).flat();
  all.forEach((question, index) => {
    const option = question.options.find((candidate) => candidate.correct === correct);
    if (option === undefined) throw new Error(`Question ${question.id} has no such option.`);
    answers += 1;
    recordAnswer(
      openStore(),
      { package: 'test', questionId: question.id, answer: option.id, sessionId: 'earlier' },
      {
        now: Date.now() - (all.length - index) * 60_000,
        random: new Uint8Array(10).map((_, place) => (answers >> (8 * (place % 4))) & 255),
      },
    );
  });
}

/** 40 answers: Testområde 1 and 3 right, and Testområde 2 wrong. */
function answerForty() {
  answer(questionsOf('area-1').slice(0, 15), true);
  answer(questionsOf('area-3').slice(0, 15), true);
  answer(questionsOf('area-2').slice(0, 10), false);
}

/** Answers the question on the screen, right or wrong. */
async function chooseShown(correct: boolean) {
  const id = String(screen.getByTestId(/^question-test-q-/).props.testID).replace('question-', '');
  const option = testPackageOnly[0]?.questions
    .find((question) => question.id === id)
    ?.options.find((candidate) => candidate.correct === correct);
  await fireEvent.press(screen.getByTestId(`option-${option?.id ?? ''}`));
  await press('Svara');
}

/** What screen readers hear for each test area of Dina områden, in the order of the page. */
function areaRows(): string[] {
  return screen
    .getAllByTestId(/^practice-area-area-\d$/u)
    .map((row) => String(row.props.accessibilityLabel));
}

describe('practice', () => {
  it('TC-APP-169 starts with questions from every test area before the 20th answer', async () => {
    await renderRouter(routes, { initialUrl: '/' });
    await press(/^Övning, /);

    expect(screen.getByRole('header', { name: 'Öva inför provet' })).toBeOnTheScreen();
    expect(
      screen.getByText('90 frågor i tre områden. Appen väljer nästa fråga efter dina svar.'),
    ).toBeOnTheScreen();
    expect(screen.getByTestId('practice-card')).toHaveProp(
      'accessibilityLabel',
      'Börja här: Blandade frågor. 0 av 20 svar. Efter 20 svar ser du var du är stark och var du behöver öva.',
    );
    expect(screen.getByTestId('practice-card-figure')).toHaveTextContent('0 av 20');

    // The button names what it starts (SWR-APP-213).
    await press('Öva blandade frågor');
    expect(screen.getByTestId(/^question-test-q-/)).toBeOnTheScreen();
  });

  it('TC-APP-169 counts the answers to the 20th on the card', async () => {
    answer(questionsOf('area-1').slice(0, 12), true);
    await renderRouter(routes, { initialUrl: '/practice' });

    expect(screen.getByTestId('practice-card-figure')).toHaveTextContent('12 av 20');
  });

  it('TC-APP-169 names the weakest test area from the 20th answer, on the card and on the button that practises it', async () => {
    answerForty();
    await renderRouter(routes, { initialUrl: '/practice' });

    const card = screen.getByTestId('practice-card');
    expect(card.props.accessibilityLabel).toMatch(
      /^Öva härnäst: Testområde 2\. \d+ % rätt\. Ditt svagaste område\. Godkänt är 80 %\.$/u,
    );
    expect(within(card).getByTestId('practice-card-figure')).toHaveStyle({
      color: meaningColours.gap.ink,
    });

    await press('Öva Testområde 2');
    expect(screen.getByTestId(/^question-test-q-2-/)).toBeOnTheScreen();
  });

  it('TC-APP-169 TC-APP-170 TC-APP-202 offers a whole exam once every test area is at or over the pass mark', async () => {
    const all = testPackageOnly[0]?.questions ?? [];
    answer(all, true, 3);
    await renderRouter(routes, { initialUrl: '/practice' });

    expect(screen.getByTestId('practice-card').props.accessibilityLabel).toBe(
      'Öva härnäst: Redo för ett helt prov?. 3 av 3 områden når godkänt. Alla områden når godkänt. Ett helt prov är 12 frågor på 10 minuter.',
    );
    expect(screen.getByTestId('practice-card-figure')).toHaveTextContent('3 av 3');
    for (const area of ['area-1', 'area-2', 'area-3']) {
      expect(
        screen.getByTestId(`practice-area-bar-${area}-fill`, { includeHiddenElements: true }),
      ).toHaveStyle({
        backgroundColor: meaningColours.good.mark,
      });
    }

    // The start of an exam opens over the page, as everywhere (SWR-APP-246).
    await press('Starta ett helt prov');
    const sheet = within(screen.getByTestId('exam-sheet'));
    expect(sheet.getByRole('header', { name: 'Ett helt prov' })).toBeOnTheScreen();
    await fireEvent.press(sheet.getByRole('button', { name: 'Inte nu' }));
    expect(screen.queryByTestId('exam-sheet')).toBeNull();
    expect(screen).toHavePathname('/practice');
  });

  it('TC-APP-170 lists the test areas with their questions in the order of the package before the 20th answer', async () => {
    answer(questionsOf('area-3').slice(0, 12), true);
    await renderRouter(routes, { initialUrl: '/practice' });

    expect(areaRows()).toEqual([
      'Testområde 1, 30 frågor',
      'Testområde 2, 30 frågor',
      'Testområde 3, 30 frågor',
    ]);
    expect(screen.queryByText('Godkänt 80 %')).toBeNull();
    expect(
      screen.getByRole('button', { name: 'Blandade frågor, 90 frågor från alla områden' }),
    ).toBeEnabled();
  });

  it('TC-APP-170 lists the test areas by their share against the pass mark, the lowest first', async () => {
    answerForty();
    await renderRouter(routes, { initialUrl: '/practice' });

    const rows = areaRows();
    expect(rows[0]).toMatch(/^Testområde 2: \d+ % rätt\. Godkänt är 80 %\.$/u);
    expect(rows).toHaveLength(3);
    expect(screen.getByText('Godkänt 80 %')).toBeOnTheScreen();
    expect(
      screen.getByTestId('practice-area-bar-area-2-fill', { includeHiddenElements: true }),
    ).toHaveStyle({
      backgroundColor: meaningColours.gap.mark,
    });
    expect(
      screen.getByTestId('practice-area-bar-area-2-pass', { includeHiddenElements: true }),
    ).toHaveStyle({ start: '80%' });
    // The stretch up to the pass mark shows in a pale tone (SWR-APP-255).
    expect(
      screen.getByTestId('practice-area-bar-area-2-gap', { includeHiddenElements: true }),
    ).toHaveStyle({ width: '80%' });

    await fireEvent.press(screen.getByTestId('practice-area-area-3'));
    expect(screen.getByTestId(/^question-test-q-3-/)).toBeOnTheScreen();
  });

  it('TC-APP-171 TC-APP-177 practises one test area: answer, feedback, the tally, and the wording of the source in a sheet', async () => {
    await renderRouter(routes, { initialUrl: '/practice' });
    await press('Testområde 2, 30 frågor');

    expect(screen.getByTestId('question-test-q-2-01')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Svara' })).toBeDisabled();

    await fireEvent.press(screen.getByTestId('option-b'));
    await press('Svara');

    // The answer is stored before the feedback appears (SWR-APP-077).
    expect(answerEvents(openStore(), 'test')).toEqual([
      expect.objectContaining({ questionId: 'test-q-2-01', answer: 'b', correct: false }),
    ]);
    expect(screen.getByRole('header', { name: 'Inte riktigt' })).toBeOnTheScreen();
    expect(screen.getByText('Svar B är fel enligt testregel 2.1.')).toBeOnTheScreen();
    // The tally shows from the first answer (SWR-APP-215).
    expect(screen.getByTestId('session-tally')).toHaveTextContent('0 av 1 rätt');

    // The wording opens in a sheet over the answer (SWR-APP-221).
    await press('Testförordningen (2026:1) 2 kap. 1 §', 'link');

    const sheet = screen.getByTestId('provision-sheet');
    expect(within(sheet).getByText('2 kap. 1 §')).toBeOnTheScreen();
    expect(
      screen.getByText(
        'Detta är den påhittade lydelsen av 2 kap. 1 § i Testförordningen (2026:1). Den finns bara för att testa appen.',
      ),
    ).toBeOnTheScreen();
    expect(screen.getByText('Hämtad den 2026-12-01 från example.com.')).toBeOnTheScreen();

    await press('Tillbaka till frågan');
    expect(screen.queryByTestId('provision-sheet')).toBeNull();
    expect(screen.getByRole('header', { name: 'Inte riktigt' })).toBeOnTheScreen();
    await press('Nästa fråga');

    const next = screen.getByTestId(/^question-test-q-2-/);
    expect(next.props.testID).not.toBe('question-test-q-2-01');
  });

  it('TC-APP-180 TC-APP-181 names what an area session practises and keeps the place of a missing picture', async () => {
    await renderRouter(routes, { initialUrl: '/practice' });
    await press('Testområde 2, 30 frågor');

    // The session of one test area takes its name as the title, so no tag repeats it (SWR-APP-225).
    expect(screen.getByRole('header', { name: 'Testområde 2' })).toBeOnTheScreen();
    expect(screen.queryByTestId('question-area')).toBeNull();
    // A question with a picture shows the picture.
    expect(screen.getByTestId('question-media')).toBeOnTheScreen();
    expect(
      screen.queryByTestId('question-placeholder', { includeHiddenElements: true }),
    ).toBeNull();

    await chooseShown(true);
    await press('Nästa fråga');

    // A question without a picture keeps the picture's place with a drawing
    // that screen readers skip (SWR-APP-224).
    expect(screen.queryByTestId('question-media')).toBeNull();
    expect(screen.queryByTestId('question-placeholder')).toBeNull();
    expect(
      screen.getByTestId('question-placeholder', { includeHiddenElements: true }),
    ).toBeOnTheScreen();
  });

  it('TC-APP-181 names a session of mixed questions and tags the test area of its question', async () => {
    await renderRouter(routes, { initialUrl: '/practice/session' });

    expect(screen.getByRole('header', { name: 'Blandade frågor' })).toBeOnTheScreen();
    expect(screen.getByTestId('question-area')).toHaveTextContent(/^Testområde \d$/u);
  });

  it('TC-APP-182 names the legal basis in one link that opens every provision of the question', async () => {
    const [release] = testPackageOnly;
    if (release === undefined) throw new Error('The test package is missing.');
    const cited = ['2 kap. 1 §', '2 kap. 2 §', '2 kap. 3 §'].map((section) => ({
      name: 'Testförordningen',
      number: '2026:1',
      section,
    }));
    jest.mocked(releases.bundledReleases).mockReturnValue([
      {
        ...release,
        questions: release.questions.map((question) =>
          question.id === 'test-q-2-01' ? { ...question, sources: cited } : question,
        ),
      },
    ]);
    await renderRouter(routes, { initialUrl: '/practice' });
    await press('Testområde 2, 30 frågor');
    await chooseShown(true);

    // One link, which names the first section and how many more there are.
    expect(screen.getByTestId('practice-sources')).toHaveTextContent(
      'Testförordningen 2 kap. 1 § och 2 till',
    );
    await press(
      'Lagstöd: Testförordningen (2026:1) 2 kap. 1 §, Testförordningen (2026:1) 2 kap. 2 §, Testförordningen (2026:1) 2 kap. 3 §',
      'link',
    );

    const sheet = screen.getByTestId('provision-sheet');
    expect(within(sheet).getByText('Lagstöd')).toBeOnTheScreen();
    expect(within(sheet).getByRole('header', { name: '2 kap. 3 §' })).toBeOnTheScreen();
    expect(within(sheet).getAllByTestId('provision-wording')).toHaveLength(3);
  });

  it('TC-APP-175 TC-APP-176 practises the mistakes until each has been answered right (SWR-APP-008)', async () => {
    await renderRouter(routes, { initialUrl: '/practice' });
    await press('Testområde 2, 30 frågor');
    await fireEvent.press(screen.getByTestId('option-b'));
    await press('Svara');
    await press('Avsluta');

    // The end leads to Dina fel, with the mistake that the session added (SWR-APP-219).
    await press('Dina fel, 1 fråga, 1 ny');

    expect(screen.getByTestId('question-test-q-2-01')).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId('option-a'));
    await press('Svara');
    expect(screen.getByRole('header', { name: 'Rätt' })).toBeOnTheScreen();

    // No mistake is left after this one, so the button leads to the end.
    await press('Se resultatet');

    // No mistake is left (SWR-APP-220).
    expect(screen.getByRole('header', { name: 'Inga fel kvar' })).toBeOnTheScreen();
    expect(screen.getByText('Bra jobbat! Du har svarat rätt på alla dina fel.')).toBeOnTheScreen();
    expect(
      screen.getByRole('button', { name: 'Dina fel, Inga fel att öva på just nu' }),
    ).toBeDisabled();
    await press('Klar');
    expect(screen).toHavePathname('/practice');
    expect(
      screen.getByRole('button', { name: 'Dina fel, Inga fel att öva på just nu' }),
    ).toBeDisabled();
  });

  it('TC-APP-159 flags the 14 wrong answers of Dina fel in red, and shows a wrong answer in red and a right answer in green', async () => {
    // 14 questions answered wrongly in practice yesterday.
    const [release] = testPackageOnly;
    release?.questions.slice(0, 14).forEach((question, index) => {
      const wrong = question.options.find((option) => !option.correct);
      if (wrong === undefined) throw new Error(`Question ${question.id} has no wrong option.`);
      recordAnswer(
        openStore(),
        { package: 'test', questionId: question.id, answer: wrong.id, sessionId: 'practice' },
        { now: Date.now() - (14 - index) * 60_000, random: new Uint8Array(10).fill(index + 1) },
      );
    });
    await renderRouter(routes, { initialUrl: '/practice' });

    const mistakes = screen.getByRole('button', { name: 'Dina fel, 14 frågor' });
    expect(within(mistakes).getByTestId('practice-mistakes-flag')).toBeOnTheScreen();
    expect(within(mistakes).getByText('14 frågor')).toHaveStyle({
      color: meaningColours.wrong.ink,
      fontWeight: '600',
    });
    // The counts of the other choices say no state, so they keep the muted ink.
    expect(
      within(
        screen.getByRole('button', { name: 'Blandade frågor, 90 frågor från alla områden' }),
      ).getByText('90 frågor från alla områden'),
    ).toHaveStyle({ color: colours.mutedText });

    await press('Dina fel, 14 frågor');
    const options = (id: string) =>
      release?.questions.find((question) => question.id === id)?.options ?? [];
    const shown = () =>
      String(screen.getByTestId(/^question-test-q-/).props.testID).replace('question-', '');
    const choose = async (correct: boolean) => {
      const option = options(shown()).find((candidate) => candidate.correct === correct);
      await fireEvent.press(screen.getByTestId(`option-${option?.id ?? ''}`));
      await press('Svara');
    };
    await choose(false);
    expect(screen.getByRole('header', { name: 'Inte riktigt' })).toHaveStyle({
      color: meaningColours.wrong.ink,
    });
    await press('Nästa fråga');
    await choose(true);
    expect(screen.getByRole('header', { name: 'Rätt' })).toHaveStyle({
      color: meaningColours.good.ink,
    });
  });

  it('TC-APP-173 ends a session with its answers in the order they came, its minutes and where its mistakes went', async () => {
    await renderRouter(routes, { initialUrl: '/practice' });
    await press('Testområde 2, 30 frågor');
    await chooseShown(false);
    await press('Nästa fråga');
    await chooseShown(true);
    await press('Avsluta');

    expect(screen.getByRole('header', { name: 'Passet är klart' })).toBeOnTheScreen();
    expect(screen.getByTestId('practice-end-sub')).toHaveTextContent(
      '2 frågor i Testområde 2 på 1 minut.',
    );
    expect(screen.getByTestId('practice-end-card')).toHaveProp(
      'accessibilityLabel',
      'Dina svar: 1 av 2 rätt. Felet ligger nu i Dina fel.',
    );
    expect(
      screen
        .getAllByTestId(/^answer-strip-(right|wrong)$/u, { includeHiddenElements: true })
        .map((bar) => String(bar.props.testID)),
    ).toEqual(['answer-strip-wrong', 'answer-strip-right']);
    // Before the 20th answer the end shows no gain (SWR-APP-218).
    expect(screen.queryByTestId('practice-end-gain')).toBeNull();

    await press('Klar');
    expect(screen).toHavePathname('/practice');
  });

  it('TC-APP-173 goes back to where the session began, also after more practice (D-175)', async () => {
    await renderRouter(routes, { initialUrl: '/' });
    await act(() => {
      router.push({ pathname: '/practice/session', params: { scope: 'all' } });
    });
    await chooseShown(true);
    await press('Avsluta');
    await press('Öva vidare');
    await chooseShown(true);
    await press('Avsluta');

    await press('Klar');
    expect(screen).toHavePathname('/');
  });

  it('TC-APP-174 shows the share of the test area before and after a session from the 20th answer', async () => {
    answerForty();
    await renderRouter(routes, { initialUrl: '/practice' });
    await press('Öva Testområde 2');
    await chooseShown(true);
    await press('Nästa fråga');
    await chooseShown(true);
    await press('Avsluta');

    const spoken = String(screen.getByTestId('practice-end-gain').props.accessibilityLabel);
    const shares = /^Testområde 2: från (\d+) % till (\d+) % rätt\. Godkänt är 80 %\.$/u.exec(
      spoken,
    );
    const before = Number(shares?.[1]);
    const after = Number(shares?.[2]);
    expect(after).toBeGreaterThan(before);
    expect(screen.getByTestId('practice-end-gain-line')).toHaveTextContent(
      `${String(before)} % till ${String(after)} % rätt`,
    );
    expect(screen.getByTestId('practice-end-gain-points')).toHaveTextContent(
      `+${String(after - before)}`,
    );
  });

  it('TC-APP-174 says the share once when the session left it as it was', async () => {
    answerForty();
    // The learner has had both questions about the rule, so the exam asks nothing more about it.
    const scope = 'scope=step&step=repetition&questions=test-q-1-01,test-q-1-02';
    await renderRouter(routes, { initialUrl: `/practice/session?${scope}` });
    await chooseShown(true);
    await press('Avsluta');

    const share = /^Alla områden: fortsatt (\d+) % rätt\. Godkänt är 80 %\.$/u.exec(
      String(screen.getByTestId('practice-end-gain').props.accessibilityLabel),
    )?.[1];
    expect(screen.getByTestId('practice-end-gain-line')).toHaveTextContent(
      `Fortsatt ${String(share)} % rätt`,
    );
    expect(screen.getByTestId('practice-end-gain-points')).toHaveTextContent('±0');
  });

  it('TC-APP-173 goes back without an end when the learner closes a session without answers', async () => {
    await renderRouter(routes, { initialUrl: '/practice' });
    await press('Testområde 2, 30 frågor');
    await press('Avsluta');

    expect(screen.queryByTestId('practice-end')).toBeNull();
    expect(screen).toHavePathname('/practice');
  });

  it('shows the questions and the explanations in Arabic, right to left', async () => {
    setDeviceLanguage('ar', 'rtl');
    await renderRouter(routes, { initialUrl: '/practice' });
    await press('مجال الاختبار 2, 30 سؤالًا');

    await fireEvent.press(screen.getByTestId('option-b'));
    await press('أجب');

    expect(screen.getByRole('header', { name: 'ليس تمامًا' })).toBeOnTheScreen();
    expect(screen.getByText('الإجابة B خاطئة وفق قاعدة الاختبار 2.1.')).toHaveStyle({
      writingDirection: 'rtl',
    });
  });
});
