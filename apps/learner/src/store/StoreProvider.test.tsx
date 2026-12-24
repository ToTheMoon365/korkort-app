import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import {
  answerEvents,
  installedPackages,
  installedRelease,
  publishedQuestions,
  publishedRoadSigns,
  publishedTheorySections,
  recordAnswer,
} from '@teoriproffs/local-store';
import { render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import * as releases from '../content/releases';
import { bundledReleases } from '../content/releases';
import { deleteStore } from '../test/device';

import { openStore, StoreProvider, useStore } from './StoreProvider';

/** The global that Metro sets to false in a production build. */
const build = globalThis as unknown as { __DEV__: boolean };

beforeEach(() => {
  deleteStore();
});

afterEach(() => {
  build.__DEV__ = true;
  jest.useRealTimers();
  jest.restoreAllMocks();
});

describe('the local store', () => {
  it('holds the release of the test package after the first start of the development build', () => {
    const db = openStore();

    expect(installedRelease(db, 'test')).toMatchObject({ number: 1 });
    expect(publishedQuestions(db, 'test')).toHaveLength(90);
    expect(publishedRoadSigns(db, 'test')).toHaveLength(12);
    expect(publishedTheorySections(db, 'test')).toHaveLength(6);
  });

  it('keeps the release and the answers at the next start, without installing the release again', () => {
    jest.useFakeTimers({ now: Date.parse('2026-12-10T08:00:00.000Z') });
    const first = openStore();
    const answer = recordAnswer(
      first,
      { package: 'test', questionId: 'test-q-1-01', answer: 'a', sessionId: 'session-1' },
      { now: Date.now(), random: new Uint8Array(10) },
    );

    jest.setSystemTime(Date.parse('2026-12-11T08:00:00.000Z'));
    const next = openStore();

    expect(installedRelease(next, 'test')?.installedAt).toBe('2026-12-10T08:00:00.000Z');
    expect(answerEvents(next, 'test')).toEqual([answer]);
  });

  it('holds the preview of the car B drafts after the first start of the development build, as the first package (WP-045)', () => {
    const db = openStore();

    expect(installedRelease(db, 'se-b-preview')).toMatchObject({ number: expect.any(Number) });
    expect(publishedQuestions(db, 'se-b-preview').length).toBeGreaterThan(0);
    // The app practises the first package, so the development build shows the drafts.
    expect(installedPackages(db)).toEqual(['se-b-preview', 'test']);
  });

  it('carries the preview and the release of the test package only in the development build', () => {
    expect(bundledReleases()).toEqual([
      expect.objectContaining({ package: expect.objectContaining({ id: 'se-b-preview' }) }),
      expect.objectContaining({ package: expect.objectContaining({ id: 'test' }) }),
    ]);

    build.__DEV__ = false;
    expect(bundledReleases()).toEqual([]);
    const db = openStore();
    expect(installedPackages(db)).toEqual([]);
  });
});

describe('StoreProvider', () => {
  beforeEach(() => {
    // Only the release of the test package, which the test counts. The
    // preview of the car B drafts takes longer to install with every question.
    const testRelease = bundledReleases().filter(
      (release) => (release as { package: { id: string } }).package.id === 'test',
    );
    jest.spyOn(releases, 'bundledReleases').mockReturnValue(testRelease);
  });

  function QuestionCount() {
    return <Text>{publishedQuestions(useStore(), 'test').length}</Text>;
  }

  it('gives the screens below it the store', async () => {
    await render(
      <StoreProvider>
        <QuestionCount />
      </StoreProvider>,
    );

    expect(screen.getByText('90')).toBeOnTheScreen();
  });

  it('refuses a screen that uses the store without it', async () => {
    // React reports the error on the console as well.
    jest.spyOn(console, 'error').mockImplementation(() => undefined);

    await expect(render(<QuestionCount />)).rejects.toThrow(
      'useStore() needs a StoreProvider above it.',
    );
  });
});
