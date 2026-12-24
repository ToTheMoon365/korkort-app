// Boken, a lesson and its check through the app's real layout, router and
// local store, with the release of the test package: 3 test areas with 3
// moments each, and a lesson with a check of 3 questions for every moment.
// The system test cases TC-APP-036, TC-APP-125, TC-APP-127, TC-APP-130 and
// TC-APP-142 check the same on a device (WP-132), and the component test
// cases TC-APP-143 and TC-APP-144 run here.
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { formatSourceReference, parseRelease } from '@teoriproffs/content-schema';
import { answerEvents, latestChecks, recordCheckAnswer } from '@teoriproffs/local-store';
import { within } from '@testing-library/react-native';
import { fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import { StyleSheet, type TextStyle, type ViewStyle } from 'react-native';

import RootLayout from '../../app/_layout';
import * as config from '../account/config';
import * as releases from '../content/releases';
import { colours, meaningColours } from '../design/tokens';
import { openStore } from '../store/StoreProvider';
import { clearStoredChoices, deleteStore, setDeviceLanguage } from '../test/device';
import { readLessonToEnd, scrollLesson } from '../test/lesson';

import { BookScreen } from './BookScreen';
import { CheckScreen } from './CheckScreen';
import { LessonScreen } from './LessonScreen';
import { ProvisionScreen } from './ProvisionScreen';
import { PurchaseScreen } from './PurchaseScreen';
import { SignInScreen } from './SignInScreen';
import { StartScreen } from './StartScreen';

const routes = {
  _layout: RootLayout,
  index: StartScreen,
  'book/index': BookScreen,
  'book/lesson': LessonScreen,
  'book/check': CheckScreen,
  'book/provision': ProvisionScreen,
  'sign-in': SignInScreen,
  purchase: PurchaseScreen,
};

const [testRelease] = releases
  .bundledReleases()
  .map(parseRelease)
  .filter((release) => release.package.id === 'test');
if (testRelease === undefined) throw new Error('The development build has no test package.');

function momentOf(id: string) {
  const moment = testRelease?.moments.find((candidate) => candidate.id === id);
  if (moment === undefined) throw new Error(`The test package has no moment ${id}.`);
  return moment;
}

function lessonOf(moment: string) {
  const lesson = testRelease?.lessons.find((candidate) => candidate.moment === moment);
  if (lesson === undefined) throw new Error(`The test package has no lesson of ${moment}.`);
  return lesson;
}

/** The Swedish text of the right option, and of a wrong one, of each question of a moment's check. */
function optionsOf(moment: string) {
  return lessonOf(moment).check.map((question) => {
    const right = question.options.find((option) => option.correct);
    const wrong = question.options.find((option) => !option.correct);
    if (right === undefined || wrong === undefined) throw new Error('A question needs both.');
    return { question, right: right.text.sv, wrong: wrong.text.sv };
  });
}

const first = momentOf('test-moment-1-1');

async function press(name: string | RegExp) {
  await fireEvent.press(screen.getByRole('button', { name }));
}

/** Answers the questions of the check on the screen, right or wrong in turn, and goes on after each. */
async function answer(moment: string, rights: readonly boolean[]) {
  const options = optionsOf(moment);
  for (const [index, right] of rights.entries()) {
    const option = options[index];
    if (option === undefined) throw new Error('The check has fewer questions.');
    await fireEvent.press(screen.getByRole('radio', { name: right ? option.right : option.wrong }));
    await press('Svara');
    expect(screen.getByText(right ? 'Rätt' : 'Inte riktigt')).toBeOnTheScreen();
    expect(screen.getByText(option.question.explanation.sv)).toBeOnTheScreen();
    await press(index + 1 === options.length ? 'Se resultatet' : 'Nästa fråga');
  }
}

beforeEach(() => {
  jest.spyOn(releases, 'bundledReleases').mockReturnValue([testRelease]);
  // A build without the API opens every moment (D-116).
  jest.spyOn(config, 'apiUrl').mockReturnValue(undefined);
  clearStoredChoices();
  deleteStore();
  setDeviceLanguage('sv');
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('Boken (SWR-APP-047, SWR-APP-164)', () => {
  it('TC-APP-036 shows the test areas as chapters in their order, each with its moments in the order of the book', async () => {
    await renderRouter(routes, { initialUrl: '/' });
    await press(/^Teorikunskap, /);

    expect(screen.getByRole('header', { name: 'Teorin bakom svaren' })).toBeOnTheScreen();
    expect(
      screen.getByText('9 moment i tre kapitel. Läs lektionen och visa sedan att du förstått.'),
    ).toBeOnTheScreen();
    const heads = screen.getAllByTestId(/^chapter-head-/);
    expect(heads.map((head) => head.props.testID as string)).toEqual(
      testRelease.package.testAreas.map((area) => `chapter-head-${area.id}`),
    );
    // Every chapter is closed when Boken opens.
    expect(screen.queryByTestId(`moment-${first.id}`)).toBeNull();

    await press('Kapitel 1, Testområde 1, 0 av 3 förstådda');
    const chapter = screen.getByTestId('chapter-area-1');
    expect(
      within(chapter)
        .getAllByTestId(/^moment-test-moment-\d-\d$/)
        .map((row) => row.props.testID as string),
    ).toEqual(['moment-test-moment-1-1', 'moment-test-moment-1-2', 'moment-test-moment-1-3']);
    // Each moment has the symbol of its state, and screen readers hear its name with the word of the state.
    expect(
      within(chapter).getByRole('button', { name: `${first.name.sv}, Inte gjort` }),
    ).toBeOnTheScreen();
    expect(
      within(chapter).getAllByTestId('state-not-done', { includeHiddenElements: true }),
    ).toHaveLength(3);
  });

  it('puts the lesson to read next on top, which starts with the first moment of the plan', async () => {
    await renderRouter(routes, { initialUrl: '/book' });

    const next = screen.getByTestId('book-next');
    expect(within(next).getByText('Börja här')).toBeOnTheScreen();
    expect(within(next).getByText(first.name.sv)).toBeOnTheScreen();
    await press('Börja läsa');
    expect(screen.getByRole('header', { name: lessonOf(first.id).title.sv })).toBeOnTheScreen();
  });

  it('puts the lesson opened last on top, until its moment is understood', async () => {
    const opened = momentOf('test-moment-2-3');
    await renderRouter(routes, { initialUrl: '/book' });
    await press('Kapitel 2, Testområde 2, 0 av 3 förstådda');
    await press(`${opened.name.sv}, Inte gjort`);
    await press('Tillbaka');

    const next = screen.getByTestId('book-next');
    expect(within(next).getByText('Läs härnäst')).toBeOnTheScreen();
    expect(within(next).getByText(opened.name.sv)).toBeOnTheScreen();

    await press('Läs lektionen');
    await readLessonToEnd();
    await press('Gör kontrollen');
    await answer(opened.id, [true, true, true]);
    await press('Klar');
    expect(within(screen.getByTestId('book-next')).getByText(first.name.sv)).toBeOnTheScreen();
  });
});

describe('the moments understood in Teorikunskap (SWR-APP-240)', () => {
  /** Stores a whole check of a moment with every answer right, as the check does. */
  function understand(moment: string, index: number) {
    for (const [place, question] of lessonOf(moment).check.entries()) {
      const right = question.options.find((option) => option.correct);
      if (right === undefined) throw new Error('A question needs a right option.');
      recordCheckAnswer(
        openStore(),
        {
          package: 'test',
          moment,
          question: question.id,
          answer: right.id,
          checkId: `seed-${moment}`,
        },
        {
          now: Date.now() + index * 10 + place,
          random: Uint8Array.from({ length: 10 }, (_, byte) => index * 10 + place + byte),
        },
      );
    }
  }

  function card() {
    const next = screen.getByTestId('book-next');
    const bar = screen.getByTestId('book-next-bar', { includeHiddenElements: true });
    const figure = screen.getByTestId('book-next-figure', { includeHiddenElements: true });
    return {
      next,
      bar: StyleSheet.flatten(bar.props.style as ViewStyle | undefined)?.width,
      figure: String(figure.props.children),
      colour: StyleSheet.flatten(figure.props.style as TextStyle | undefined)?.color,
    };
  }

  it('TC-APP-197 grows the bar of the card on top with each moment understood, and fills it when all are', async () => {
    await renderRouter(routes, { initialUrl: '/book' });
    let shown = card();
    expect(shown).toMatchObject({ bar: '0%', figure: '0 av 9', colour: colours.text });
    expect(shown.next).toHaveAccessibleName(
      `Börja här: ${first.name.sv}. 0 av 9 moment förstådda. Testområde 1 · läs på 1 min`,
    );

    // The check of the first moment makes it understood.
    await press('Börja läsa');
    await readLessonToEnd();
    await press('Gör kontrollen');
    await answer(first.id, [true, true, true]);
    await press('Klar');
    shown = card();
    expect(shown).toMatchObject({ bar: '11%', figure: '1 av 9', colour: colours.text });
    expect(within(shown.next).getByText('Läs härnäst')).toBeOnTheScreen();

    // Every other moment understood, the bar is full and its figure green.
    testRelease.moments
      .filter((moment) => moment.id !== first.id)
      .forEach((moment, index) => {
        understand(moment.id, index + 1);
      });
    await press('Läs lektionen');
    await press('Tillbaka');
    shown = card();
    expect(shown).toMatchObject({ bar: '100%', figure: '9 av 9', colour: meaningColours.good.ink });
    expect(within(shown.next).getByText('Läs igen')).toBeOnTheScreen();
  });
});

describe('a lesson (SWR-APP-159)', () => {
  it('TC-APP-125 shows the chapter, the title, the paragraphs with their sources, the pictures and the scenes', async () => {
    await renderRouter(routes, { initialUrl: '/book' });
    await press('Kapitel 1, Testområde 1, 0 av 3 förstådda');
    await press(`${first.name.sv}, Inte gjort`);

    const lesson = lessonOf(first.id);
    expect(screen.getByText('Kapitel 1 · Testområde 1')).toBeOnTheScreen();
    expect(screen.getByRole('header', { name: lesson.title.sv })).toBeOnTheScreen();
    for (const block of lesson.blocks) {
      if (block.type === 'paragraph') expect(screen.getByText(block.text.sv)).toBeOnTheScreen();
      if (block.type === 'picture')
        expect(screen.getByRole('image', { name: block.alt.sv })).toBeOnTheScreen();
      if (block.type === 'scene') expect(screen.getByText(block.alt.sv)).toBeOnTheScreen();
    }
    await readLessonToEnd();
    expect(screen.getByText('3 frågor · ca 2 min')).toBeOnTheScreen();

    // A source opens the wording of its provision.
    const [source] = lesson.blocks.flatMap((block) =>
      block.type === 'paragraph' ? block.sources : [],
    );
    if (source === undefined) throw new Error('The lesson cites no source.');
    const [link] = screen.getAllByRole('link', { name: formatSourceReference(source) });
    if (link === undefined) throw new Error('The source does not open.');
    await fireEvent.press(link);
    expect(screen.getByRole('header', { name: formatSourceReference(source) })).toBeOnTheScreen();
  });
});

describe('the check at the end of a lesson (SWR-APP-185)', () => {
  /** The width of the fill of the waiting button, as a share of the button. */
  function filled(): ViewStyle['width'] {
    const fill = screen.getByTestId('lesson-check-read');
    return StyleSheet.flatten(fill.props.style as ViewStyle | undefined)?.width;
  }

  it('TC-APP-144 opens the check when the learner has read to the end, and fills the button until then', async () => {
    await renderRouter(routes, { initialUrl: '/book' });
    await press('Börja läsa');

    // The button waits, dimmed, says why, and does nothing.
    const waiting = screen.getByRole('button', { name: 'Gör kontrollen' });
    expect(waiting).toBeDisabled();
    expect(waiting.props.accessibilityHint).toBe('Läs till slutet, så öppnas kontrollen');
    expect(
      screen.getByText('Läs till slutet, så öppnas kontrollen', { includeHiddenElements: true }),
    ).toBeOnTheScreen();
    expect(screen.queryByText('3 frågor · ca 2 min')).toBeNull();
    await fireEvent.press(waiting);
    expect(screen.queryByText('Fråga 1 av 3')).toBeNull();

    // It fills as the learner reads, and opens at the end.
    await scrollLesson(500);
    expect(filled()).toBe('50%');
    await readLessonToEnd();
    expect(screen.getByRole('button', { name: 'Gör kontrollen' })).toBeEnabled();
    expect(screen.getByText('3 frågor · ca 2 min')).toBeOnTheScreen();

    // It stays open when the learner scrolls up again.
    await scrollLesson(0);
    expect(screen.getByRole('button', { name: 'Gör kontrollen' })).toBeEnabled();
    await press('Gör kontrollen');
    expect(screen.getByText('Fråga 1 av 3')).toBeOnTheScreen();
  });

  it('TC-APP-144 opens the check at once when the lesson fits on the screen', async () => {
    await renderRouter(routes, { initialUrl: '/book' });
    await press('Börja läsa');
    await scrollLesson(0, { view: 800, content: 500 });
    expect(screen.getByRole('button', { name: 'Gör kontrollen' })).toBeEnabled();
  });
});

describe('the check of a moment (SWR-APP-161, SWR-APP-163, SWR-APP-177, SWR-APP-178)', () => {
  it('TC-APP-127 shows the feedback after each answer, and at the end the new state with the ways on', async () => {
    await renderRouter(routes, { initialUrl: '/book' });
    await press('Börja läsa');
    await readLessonToEnd();
    await press('Gör kontrollen');

    expect(screen.getByText('Fråga 1 av 3')).toBeOnTheScreen();
    await answer(first.id, [true, false, true]);

    // Two of three right: partly understood, with what was missed and the ways on.
    expect(screen.getByRole('header', { name: 'Delvis förstått' })).toBeOnTheScreen();
    expect(
      screen.getByText(
        `2 av 3 rätt i ${first.name.sv}. Läs om det du missade, och gör sedan om kontrollen.`,
      ),
    ).toBeOnTheScreen();
    const [, missed] = optionsOf(first.id);
    if (missed === undefined) throw new Error('The check has fewer questions.');
    expect(
      within(screen.getByTestId('check-missed')).getByText(missed.question.text.sv),
    ).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Läs igen' })).toBeOnTheScreen();

    // The answers are check answers, apart from the answer events of the questions (SWR-APP-179).
    expect(latestChecks(openStore(), 'test').get(first.id)).toHaveLength(3);
    expect(answerEvents(openStore(), 'test')).toEqual([]);

    await press(/^Gör om kontrollen/);
    expect(screen.getByText('Fråga 1 av 3')).toBeOnTheScreen();
    await answer(first.id, [true, true, true]);
    expect(screen.getByRole('header', { name: 'Förstått' })).toBeOnTheScreen();
    expect(screen.getByText(`Alla 3 rätt i ${first.name.sv}.`)).toBeOnTheScreen();

    // Back in Boken, the moment is understood.
    await press('Klar');
    await press('Kapitel 1, Testområde 1, 1 av 3 förstådda');
    expect(screen.getByRole('button', { name: `${first.name.sv}, Förstått` })).toBeOnTheScreen();
    expect(within(screen.getByTestId('book-next')).getByText('Läs härnäst')).toBeOnTheScreen();
  });

  it('TC-APP-130 starts the check from the row without the lesson, and reads the lesson after a gap', async () => {
    await renderRouter(routes, { initialUrl: '/book' });
    await press('Kapitel 1, Testområde 1, 0 av 3 förstådda');
    await press(`Gör kontrollen om ${first.name.sv}`);

    expect(screen.getByText('Fråga 1 av 3')).toBeOnTheScreen();
    await answer(first.id, [false, false, true]);
    expect(screen.getByRole('header', { name: 'Inte förstått' })).toBeOnTheScreen();

    await press('Läs igen');
    expect(screen.getByRole('header', { name: lessonOf(first.id).title.sv })).toBeOnTheScreen();
  });

  it('leaves a check that the learner closes without a state', async () => {
    await renderRouter(routes, { initialUrl: '/book' });
    await press('Kapitel 1, Testområde 1, 0 av 3 förstådda');
    await press(`Gör kontrollen om ${first.name.sv}`);
    await answer(first.id, [true]);
    await press('Stäng kontrollen');

    expect(screen.getByRole('button', { name: `${first.name.sv}, Inte gjort` })).toBeOnTheScreen();
  });
});

describe('the meaning of a state (SWR-APP-184)', () => {
  const [understood, partly, not] = ['test-moment-1-1', 'test-moment-1-2', 'test-moment-1-3'].map(
    momentOf,
  );
  const notDone = momentOf('test-moment-2-1');

  /** Takes the check of a moment from its row with the given answers, and goes back to Boken. */
  async function check(moment: string, rights: readonly boolean[]) {
    await press(`Gör kontrollen om ${momentOf(moment).name.sv}`);
    await answer(moment, rights);
    await press(rights.every(Boolean) ? 'Klar' : 'Tillbaka');
  }

  /** Taps the symbol of a moment's state, and gives the dialog that it opens. */
  async function explain(moment: string) {
    await fireEvent.press(screen.getByTestId(`moment-state-${moment}`));
    return screen.getByTestId('state-dialog');
  }

  it('TC-APP-143 explains each state on a tap on its symbol, with the result, the questions answered wrong and the ways on', async () => {
    if (understood === undefined || partly === undefined || not === undefined) {
      throw new Error('The test package has fewer moments.');
    }
    await renderRouter(routes, { initialUrl: '/book' });
    await press('Kapitel 1, Testområde 1, 0 av 3 förstådda');
    await check(understood.id, [true, true, true]);
    await check(partly.id, [true, false, true]);
    await check(not.id, [false, false, true]);

    // The symbol is a button that says its state and that a tap explains it.
    const symbol = screen.getByRole('button', { name: 'Delvis förstått' });
    expect(symbol.props.accessibilityHint).toBe('Visar vad det betyder');

    // Understood: the result and its meaning, nothing to practise, and Klar closes.
    let dialog = await explain(understood.id);
    expect(within(dialog).getByRole('header', { name: 'Förstått' })).toBeOnTheScreen();
    expect(within(dialog).getByText(understood.name.sv)).toBeOnTheScreen();
    expect(within(dialog).getByTestId('state-dialog-meaning')).toHaveTextContent(
      '3 av 3 rätt på senaste kontrollen. Du har förstått momentet. Gör gärna om kontrollen inför provet, så sitter det kvar.',
    );
    expect(within(dialog).queryByTestId('state-dialog-missed')).toBeNull();
    expect(within(dialog).getByRole('button', { name: 'Gör om kontrollen' })).toBeOnTheScreen();
    await fireEvent.press(within(dialog).getByRole('button', { name: 'Klar' }));
    expect(screen.queryByTestId('state-dialog')).toBeNull();

    // Partly understood: the question answered wrong without its answers, and the lesson.
    const [, wrong] = optionsOf(partly.id);
    if (wrong === undefined) throw new Error('The check has fewer questions.');
    dialog = await explain(partly.id);
    expect(within(dialog).getByRole('header', { name: 'Delvis förstått' })).toBeOnTheScreen();
    expect(within(dialog).getByTestId('state-dialog-meaning')).toHaveTextContent(
      '2 av 3 rätt på senaste kontrollen. Du kan det mesta. Läs om det du missade, och gör sedan om kontrollen.',
    );
    const missed = within(dialog).getByTestId('state-dialog-missed');
    expect(within(missed).getByText('Det här behöver du öva på')).toBeOnTheScreen();
    expect(within(missed).getByText(wrong.question.text.sv)).toBeOnTheScreen();
    expect(within(dialog).queryByText(wrong.right)).toBeNull();
    await fireEvent.press(within(dialog).getByRole('button', { name: 'Läs lektionen' }));
    expect(screen.queryByTestId('state-dialog')).toBeNull();
    expect(screen.getByRole('header', { name: lessonOf(partly.id).title.sv })).toBeOnTheScreen();
    await press('Tillbaka');

    // Not understood: the two questions answered wrong, in the order of the check. The cross closes.
    dialog = await explain(not.id);
    expect(within(dialog).getByRole('header', { name: 'Inte förstått' })).toBeOnTheScreen();
    const [firstMissed, secondMissed, answeredRight] = optionsOf(not.id);
    if (firstMissed === undefined || secondMissed === undefined || answeredRight === undefined) {
      throw new Error('The check has fewer questions.');
    }
    const list = within(dialog).getByTestId('state-dialog-missed');
    expect(within(list).getByText(firstMissed.question.text.sv)).toBeOnTheScreen();
    expect(within(list).getByText(secondMissed.question.text.sv)).toBeOnTheScreen();
    expect(within(list).queryByText(answeredRight.question.text.sv)).toBeNull();
    await fireEvent.press(within(dialog).getByRole('button', { name: 'Stäng' }));
    expect(screen.queryByTestId('state-dialog')).toBeNull();

    // A tap outside closes it too, and its link starts the check again.
    await explain(not.id);
    // The dimmed screen is no element for screen readers, which close with the cross or Back.
    await fireEvent.press(
      screen.getByTestId('state-dialog-scrim', { includeHiddenElements: true }),
    );
    expect(screen.queryByTestId('state-dialog')).toBeNull();
    dialog = await explain(not.id);
    await fireEvent.press(within(dialog).getByRole('button', { name: 'Gör om kontrollen' }));
    expect(screen.getByText('Fråga 1 av 3')).toBeOnTheScreen();
  });

  it('TC-APP-143 tells a moment not done to read the lesson and take the check', async () => {
    await renderRouter(routes, { initialUrl: '/book' });
    await press('Kapitel 2, Testområde 2, 0 av 3 förstådda');
    const dialog = await explain(notDone.id);
    expect(within(dialog).getByRole('header', { name: 'Inte gjort' })).toBeOnTheScreen();
    expect(within(dialog).getByTestId('state-dialog-meaning')).toHaveTextContent(
      'Du har inte gjort kontrollen än. Läs lektionen och gör sedan kontrollen, så ser du vad du har förstått och vad du behöver öva på.',
    );
    expect(within(dialog).getByRole('button', { name: 'Läs lektionen' })).toBeOnTheScreen();
    await fireEvent.press(within(dialog).getByRole('button', { name: 'Gör kontrollen' }));
    expect(screen.getByText('Fråga 1 av 3')).toBeOnTheScreen();
  });

  it.each<[string, 'ltr' | 'rtl', string, string]>([
    ['en', 'ltr', 'Not done', 'Take the check'],
    ['ar', 'rtl', 'لم يُنجز', 'اختبر فهمك'],
  ])('TC-APP-143 explains a state in the language %s', async (language, direction, word, link) => {
    setDeviceLanguage(language, direction);
    await renderRouter(routes, { initialUrl: '/book' });
    await press(/^(Chapter|الفصل) 1/u);
    const dialog = await explain(momentOf('test-moment-1-1').id);
    expect(within(dialog).getByRole('header', { name: word })).toBeOnTheScreen();
    expect(within(dialog).getByRole('button', { name: link })).toBeOnTheScreen();
    expect(StyleSheet.flatten(dialog.props.style as ViewStyle | undefined)?.direction).toBe(
      direction,
    );
  });
});

describe('the free moments (SWR-APP-183)', () => {
  beforeEach(() => {
    jest.spyOn(config, 'apiUrl').mockReturnValue('https://api.teoriproffs.test');
    globalThis.fetch = jest.fn(() => Promise.reject(new TypeError('Network request failed')));
  });

  it('TC-APP-142 opens the first three moments of the plan without an account, and says in a popup what opens the others', async () => {
    await renderRouter(routes, { initialUrl: '/book' });

    expect(screen.getByText('Lås upp alla 9 moment')).toBeOnTheScreen();
    expect(screen.getByText('Tre moment är fria att prova')).toBeOnTheScreen();
    for (const area of testRelease.package.testAreas) {
      await press(new RegExp(`^Kapitel \\d, ${area.name.sv},`));
    }
    const free = testRelease.moments.filter((moment) => moment.plan <= 3);
    const locked = testRelease.moments.filter((moment) => moment.plan > 3);
    for (const moment of free) {
      expect(
        screen.getByRole('button', { name: `${moment.name.sv}, Inte gjort` }),
      ).toBeOnTheScreen();
    }
    for (const moment of locked) {
      expect(
        screen.getByRole('button', {
          name: `${moment.name.sv}. Låst, ingår i premium.`,
        }),
      ).toBeOnTheScreen();
    }
    expect(screen.getAllByTestId('moment-lock', { includeHiddenElements: true })).toHaveLength(
      locked.length,
    );

    const [fourth] = locked;
    if (fourth === undefined) throw new Error('The test package has no locked moment.');
    await press(`${fourth.name.sv}. Låst, ingår i premium.`);
    expect(screen.getByRole('header', { name: 'Momentet ingår i premium' })).toBeOnTheScreen();
    await press('Logga in');
    expect(screen.getByLabelText('E-postadress')).toBeOnTheScreen();
  });
});
