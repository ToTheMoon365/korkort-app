// What the settings of a tester say about the build (S50, SWR-APP-345), and
// the tag on Home while something is changed (C67, SWR-APP-346), through the
// app's real layout, router and local store.
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { recordAnswer } from '@teoriproffs/local-store';
import { screen } from 'expo-router/testing-library';
import { Share } from 'react-native';

import { openStore } from '../store/StoreProvider';
import { noteChange } from '../sync/changes';
import { signedIn } from '../test/offer';
import { rowSays } from '../test/settings';
import { phoneOfTester, plain, pressOn, start, startAgain, tester, wait } from '../test/tester';

beforeEach(phoneOfTester);

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

describe('TC-APP-281 the facts of the build (SWR-APP-345)', () => {
  const facts = () =>
    ['version', 'content', 'answers', 'sync'].map((fact) => rowSays(`fact-${fact}`));

  it('says what the app holds and what waits, and shares the same as text', async () => {
    const share = jest
      .spyOn(Share, 'share')
      .mockResolvedValue({ action: 'sharedAction', activityType: undefined });
    await start('/tester');
    expect(facts()).toEqual([
      'Version, unknown, utveckling',
      'Innehåll, Testpaketet, 23 december',
      'Svar på telefonen, 0',
      'Synk, Allt är skickat',
    ]);

    // Without a connection, the answers wait on the phone.
    await pressOn('tester-offline');
    const db = openStore();
    for (const [index, questionId] of ['test-q-1-01', 'test-q-1-02'].entries()) {
      recordAnswer(
        db,
        { package: 'test', questionId, answer: 'a', sessionId: 'session' },
        { now: Date.now(), random: new Uint8Array(10).fill(index) },
      );
    }
    noteChange();
    await wait(1000);
    expect(facts()).toEqual([
      'Version, unknown, utveckling',
      'Innehåll, Testpaketet, 23 december',
      'Svar på telefonen, 2',
      'Synk, 2 svar väntar',
    ]);

    await pressOn('share-facts');
    expect(share).toHaveBeenCalledTimes(1);
    expect(plain(share.mock.calls[0]?.[0].message)).toBe(
      [
        'Version: unknown, utveckling',
        'Innehåll: Testpaketet, 23 december',
        'Svar på telefonen: 2',
        'Synk: 2 svar väntar',
      ].join('\n'),
    );

    // The answers stay on the phone when the server has them.
    await pressOn('tester-offline');
    await wait(3000);
    expect(facts().slice(2)).toEqual(['Svar på telefonen, 2', 'Synk, Allt är skickat']);
  }, 20_000);
});

describe('TC-APP-282 the tag on Home (SWR-APP-346)', () => {
  const says = () => (screen.queryByTestId('test-tag') === null ? undefined : rowSays('test-tag'));

  /** Goes from the page of a tester to Home. */
  async function seesApp() {
    await pressOn('tester-see');
    await wait(600);
  }

  /** Goes from Home to the page of a tester by the tag. */
  async function pressesTag() {
    await pressOn('test-tag');
    await wait(600);
    expect(screen).toHavePathname('/tester');
  }

  it('says what the tester has changed, and leads back to the page', async () => {
    await start('/tester');
    await seesApp();
    expect(says()).toBeUndefined();

    await startAgain('/tester');
    await pressOn('version-free');
    await seesApp();
    expect(says()).toBe('Test: gratis');

    await pressesTag();
    await pressOn('version-bought');
    await pressOn('tester-time-left');
    await pressOn('time-last-days');
    await pressOn('time-left-sheet-done');
    await wait(600);
    await seesApp();
    expect(says()).toBe('Test: 7 dagar kvar');

    await startAgain('/tester');
    await pressOn('tester-time-left');
    await pressOn('time-ended');
    await pressOn('time-left-sheet-done');
    await wait(600);
    await seesApp();
    expect(says()).toBe('Test: tiden slut');

    await startAgain('/tester');
    await pressOn('tester-time-left');
    await pressOn('time-whole');
    await pressOn('time-left-sheet-done');
    await wait(600);
    await pressOn('tester-updates');
    await pressOn('updates-newer');
    await pressOn('updates-sheet-done');
    await wait(600);
    await seesApp();
    expect(says()).toBe('Test: uppdatering');

    // The day says most of all that this is not the app of today.
    await pressesTag();
    await pressOn('tester-day');
    await pressOn('day-week');
    await pressOn('day-sheet-done');
    await wait(600);
    await seesApp();
    expect(says()).toBe('Test: 1 januari');
  }, 30_000);

  it('says the moment that the tester has jumped to, until they change something else', async () => {
    await start('/tester');
    await pressOn('jump-two-weeks');
    await pressOn('confirm-jump');
    await wait(1000);
    await seesApp();
    expect(says()).toBe('Test: dag 14');
    await pressesTag();
    await pressOn('version-free');
    await seesApp();
    expect(says()).toBe('Test: gratis');
  });

  it('is not there for another account on the phone', async () => {
    await start('/tester');
    await pressOn('version-free');
    signedIn('saif@test.se');
    await startAgain('/');
    expect(screen.getByTestId('settings')).toBeOnTheScreen();
    expect(says()).toBeUndefined();
    signedIn(tester);
    await startAgain('/');
    expect(says()).toBe('Test: gratis');
  });
});
