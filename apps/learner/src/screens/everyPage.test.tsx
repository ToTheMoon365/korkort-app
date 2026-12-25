// Every page of the app as each of the three kinds of learner meets it: one
// without an account, one with a free account and one with access
// (SWR-APP-001, SWR-APP-096, SWR-APP-262, SWR-APP-267). The pages come from
// the app's folder of routes, so a new page fails here until it says what
// each learner may open. The app is the development build without the API's
// address, as it is tried on a phone, whose test server knows the
// accounts with access (D-191).
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { parseRelease } from '@teoriproffs/content-schema';
import { act, fireEvent, getMockContext, renderRouter, screen } from 'expo-router/testing-library';

import * as config from '../account/config';
import * as releases from '../content/releases';
import {
  clearStoredChoices,
  deleteStore,
  grantAccess,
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

/** A question outside the free tier, the first moment of the plan that is not free, and a provision. */
const free = new Set([...freeTier.practiceQuestions, ...freeTier.examQuestions]);
const lockedQuestion = testPackage.questions.find(({ id }) => !free.has(id));
const lockedMoment = [...testPackage.moments].sort((a, b) => a.plan - b.plan)[3];
const [provision] = testPackage.provisions;
if (lockedQuestion === undefined || lockedMoment === undefined || provision === undefined) {
  throw new Error('The test package has too little for the locks.');
}

/** The three kinds of learner, with the address that each signs in with. The test server gives the last one access. */
const learners = {
  'without an account': undefined,
  'with a free account': 'amina@exempel.se',
  'with access': 'haidar@test.se',
} as const;
type Learner = keyof typeof learners;

/** What a page must show, once the first sync has ended. */
type Meets = () => void | Promise<void>;

/** The same for every learner. */
const everybody = (meets: Meets): Record<Learner, Meets> => ({
  'without an account': meets,
  'with a free account': meets,
  'with access': meets,
});

/** The same check with what each learner meets: without an account, with a free account and with access. */
const each = <Shown,>(
  check: (shown: Shown) => void,
  signedOut: Shown,
  freeAccount: Shown,
  access: Shown,
): Record<Learner, Meets> => ({
  'without an account': () => {
    check(signedOut);
  },
  'with a free account': () => {
    check(freeAccount);
  },
  'with access': () => {
    check(access);
  },
});

function text(shown: string | RegExp) {
  expect(screen.getByText(shown)).toBeOnTheScreen();
}
function header(name: string) {
  expect(screen.getByRole('header', { name })).toBeOnTheScreen();
}
function button(name: string | RegExp) {
  expect(screen.getByRole('button', { name })).toBeOnTheScreen();
}

/** The page says that it is locked and why, and leads to the sign-in or to the offer. */
function locked(title: string, way: 'Logga in' | 'Se Hela vägen') {
  expect(screen.getByTestId('locked-page')).toBeOnTheScreen();
  header(title);
  button(way);
}

/** The lesson or the check of a moment that comes with Hela vägen. */
const ofLockedMoment = (page: 'lesson' | 'check'): Record<Learner, Meets> => ({
  'without an account': () => {
    locked('Alla 9 moment', 'Se Hela vägen');
  },
  'with a free account': () => {
    locked('Alla 9 moment', 'Se Hela vägen');
  },
  'with access': () => {
    expect(screen.getByTestId(page)).toBeOnTheScreen();
  },
});

/** The coach is open to every account, with its questions of the day. */
const coachWith = (left: string): Meets => {
  return async () => {
    await fireEvent.press(screen.getByRole('button', { name: 'Jag förstår' }));
    expect(screen.getByTestId('questions-left')).toHaveTextContent(left);
  };
};

/** An exam that the learner has taken, which stays theirs. */
let exam = '';

/** Every page: the address that shows its content, when it needs parameters, and what each learner meets there. */
const pages: Record<string, { address?: () => string; meets: Record<Learner, Meets> }> = {
  '/': {
    meets: each(
      (popup: string | undefined) => {
        expect(screen.queryAllByRole('button', { name: /Låst/ })).toEqual([]);
        if (popup === undefined) expect(screen.queryByTestId('free-version')).toBeNull();
        else header(popup);
      },
      'Du provar Teoriproffs gratis',
      'Du har gratisversionen',
      undefined,
    ),
  },
  '/plan': {
    // The road shows the five next moments, of which three are free.
    meets: each(
      (count: number) => {
        expect(screen.queryAllByLabelText(/Låst, ingår i Hela vägen/)).toHaveLength(count);
      },
      2,
      2,
      0,
    ),
  },
  '/book': {
    meets: each(
      (unlocks: boolean) => {
        header('Teorin bakom svaren');
        expect(screen.queryAllByText('Lås upp alla 9 moment')).toHaveLength(unlocks ? 1 : 0);
      },
      true,
      true,
      false,
    ),
  },
  '/book/lesson': {
    address: () => `/book/lesson?moment=${lockedMoment.id}`,
    meets: ofLockedMoment('lesson'),
  },
  '/book/check': {
    address: () => `/book/check?moment=${lockedMoment.id}`,
    meets: ofLockedMoment('check'),
  },
  // The laws are open to everybody.
  '/book/provision': {
    address: () => `/book/provision?id=${provision.id}`,
    meets: everybody(() => {
      text(provision.wording);
    }),
  },
  '/practice': {
    meets: each(
      button,
      'Blandade frågor, 5 frågor från alla områden',
      'Blandade frågor, 5 frågor från alla områden',
      'Blandade frågor, 90 frågor från alla områden',
    ),
  },
  '/practice/session': {
    // A link cannot open a question that comes with Hela vägen.
    address: () => `/practice/session?scope=exam&questions=${lockedQuestion.id}`,
    meets: each(
      (shows: boolean) => {
        expect(screen.queryAllByText(lockedQuestion.text.sv)).toHaveLength(shows ? 1 : 0);
      },
      false,
      false,
      true,
    ),
  },
  '/practice/provision': {
    address: () => `/practice/provision?id=${provision.id}`,
    meets: everybody(() => {
      text(provision.wording);
    }),
  },
  '/exam': {
    meets: each(button, 'Starta gratisprovet', 'Starta gratisprovet', 'Starta ett helt prov'),
  },
  // What the learner has done stays open to them.
  '/exam/session': {
    address: () => `/exam/session?id=${exam}`,
    meets: everybody(() => {
      text('9 av 10 rätt');
    }),
  },
  '/exam/result': {
    address: () => `/exam/result?id=${exam}`,
    meets: everybody(() => {
      text('9 av 10 rätt');
    }),
  },
  '/exam/review': {
    address: () => `/exam/review?id=${exam}`,
    meets: everybody(() => {
      button('Gå igenom felet');
    }),
  },
  '/signs': {
    // Every group shows, and in the free version those after the first with a lock (SWR-APP-267).
    meets: each(
      (open: number) => {
        expect(screen.getAllByRole('button', { name: /^Testkategori \d, du kan/ })).toHaveLength(
          open,
        );
        expect(screen.getAllByTestId(/^sign-group-sign-category-\d$/)).toHaveLength(3);
      },
      1,
      1,
      3,
    ),
  },
  '/signs/group': {
    address: () => '/signs/group?id=sign-category-2',
    meets: {
      'without an account': () => {
        locked('Alla 12 vägmärken', 'Se Hela vägen');
      },
      'with a free account': () => {
        locked('Alla 12 vägmärken', 'Se Hela vägen');
      },
      'with access': () => {
        header('Testkategori 2');
        expect(screen.getAllByTestId(/^sign-test-sign-\d+$/)).toHaveLength(4);
      },
    },
  },
  '/signs/practice': {
    meets: each(text, '1 av 6', '1 av 6', '1 av 10'),
  },
  '/signs/search': {
    meets: everybody(() => {
      text('Sök på ett namn, en kod som C39 eller ett ord ur betydelsen.');
    }),
  },
  '/progress': {
    meets: {
      'without an account': () => {
        locked('Framsteg kräver ett konto', 'Logga in');
      },
      'with a free account': () => {
        header('Här står du');
        button(/^Med Hela vägen ser du hur nära godkänt du är\./u);
      },
      'with access': () => {
        header('Här står du');
        expect(screen.queryByTestId('progress-unlock')).toBeNull();
      },
    },
  },
  '/coach': {
    address: () => `/coach?package=test&question=${lockedQuestion.id}&language=sv`,
    meets: {
      'without an account': () => {
        text('Logga in för att fråga coachen.');
        button('Logga in');
      },
      'with a free account': coachWith('3 frågor kvar idag'),
      'with access': coachWith('20 frågor kvar idag'),
    },
  },
  '/coach/conversations': {
    meets: everybody(() => {
      text('Inga samtal med coachen än');
    }),
  },
  '/purchase': {
    meets: each(header, 'Det här öppnas', 'Det här öppnas', 'Det här är ditt'),
  },
  '/settings': { meets: each(button, 'Logga in', 'Logga ut', 'Logga ut') },
  // None of them has bought anything, so the page leads to the settings (SWR-APP-327).
  '/receipts': {
    meets: everybody(() => {
      header('Inställningar');
    }),
  },
  '/tour': {
    meets: everybody(() => {
      header('Förstå trafiken. Klara provet.');
    }),
  },
  // Only haidar@test.se has it, and everybody else lands in the settings (SWR-APP-334).
  '/tester': { meets: each(header, 'Inställningar', 'Inställningar', 'Appen idag') },
  '/legal': {
    meets: everybody(() => {
      header('Integritetsmeddelande');
    }),
  },
  '/open-source': {
    meets: everybody(() => {
      header('Öppen källkod');
    }),
  },
  // It opens a picture that a page shows already.
  '/image': {
    meets: everybody(() => {
      text('Bilden finns inte.');
    }),
  },
  '/soon': {
    address: () => '/soon?part=sim',
    meets: everybody(() => {
      header('Under utveckling');
    }),
  },
  '/sign-in': {
    meets: everybody(() => {
      header('Logga in');
    }),
  },
  '/change-email': {
    meets: each(header, 'Inställningar', 'Byt e-post', 'Byt e-post'),
  },
  '/result-report': {
    meets: everybody(() => {
      header('Rapportera ditt provresultat');
    }),
  },
};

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

/** Lets the first sync end and what comes by itself show, in short steps, because React runs its effects only when an act() ends. */
async function settle() {
  for (let step = 0; step < 25; step += 1) {
    await act(async () => {
      await jest.advanceTimersByTimeAsync(100);
    });
  }
}

describe('TC-APP-219 every page to every kind of learner', () => {
  it('covers every page of the app', () => {
    const routes = getMockContext(appDirectory)
      .keys()
      .filter((file) => !file.includes('_layout'))
      .map((file) => file.replace(/^\.\//, '').replace(/\.tsx$/, ''))
      .map((file) => '/' + file.replace(/(^|\/)index$/, ''));
    expect(Object.keys(pages).sort()).toEqual(routes.sort());
  });

  describe.each(Object.keys(learners) as Learner[])('%s', (learner) => {
    it.each(Object.entries(pages))('%s', async (route, { address, meets }) => {
      const email = learners[learner];
      if (email !== undefined) {
        secureItems().set('session.token', `test-session:${email}`);
        secureItems().set('session.email', email);
      }
      if (learner === 'with access') grantAccess();
      if (route.startsWith('/exam/')) {
        exam = takeExam({ right: 9, at: Date.now(), free: learner !== 'with access' }).id;
      }
      await renderRouter(appDirectory, { initialUrl: address?.() ?? route });
      await settle();
      await meets[learner]();
    });
  });
});
