import { describe, expect, it } from 'vitest';

import {
  approvedLesson,
  approvedMoment,
  approvedQuestion,
  approvedRoadSign,
  approvedSituation,
  approvedTheorySection,
  changed,
  inAllLanguages,
  removed,
  source,
} from './fixtures.ts';
import { parseRelease, releaseFormat } from './index.ts';

const builtAt = '2026-12-10T08:00:00.000Z';

const release = {
  format: releaseFormat,
  number: 2,
  builtAt,
  package: {
    kind: 'package',
    id: 'test',
    country: 'SE',
    licenceCategory: 'B',
    contentLanguages: ['sv', 'en', 'ar', 'so'],
    testAreas: [{ id: 'area-1', name: inAllLanguages('Area 1') }],
    roadSignCategories: [
      {
        id: 'warning',
        name: inAllLanguages('Warning signs'),
        about: inAllLanguages('A triangle with a red border'),
        moment: 'moment-1',
        sign: 'sign-1',
      },
    ],
    examFormat: {
      questions: 1,
      scored: 1,
      passMark: 1,
      timeLimitMinutes: 10,
      questionsPerTestArea: { 'area-1': 1 },
    },
    freeTier: {
      practiceQuestions: ['q-1'],
      examQuestions: ['q-2'],
      examFormat: {
        questions: 1,
        scored: 1,
        passMark: 1,
        timeLimitMinutes: 1,
        questionsPerTestArea: { 'area-1': 1 },
      },
    },
  },
  questions: [
    { ...approvedQuestion(), publishedAt: builtAt },
    { ...approvedQuestion('q-2'), publishedAt: builtAt },
  ],
  roadSigns: [{ ...approvedRoadSign(), publishedAt: builtAt }],
  theorySections: [{ ...approvedTheorySection(), publishedAt: builtAt }],
  moments: [{ ...approvedMoment(), publishedAt: builtAt }],
  lessons: [{ ...approvedLesson(), publishedAt: builtAt }],
  situations: [{ ...approvedSituation(), publishedAt: builtAt }],
  provisions: [
    {
      kind: 'provision',
      id: 'tf-3-18',
      package: 'test',
      ...source,
      wording: 'The wording of the provision.',
      source: 'https://example.org/sfs-1998-1276',
      retrieved: '2026-12-01',
    },
  ],
  published: {
    'question/q-1': { 1: { at: builtAt, fingerprint: 'f1' } },
    'question/q-2': { 1: { at: builtAt, fingerprint: 'f2' } },
  },
};

describe('reading a release', () => {
  it('reads a release from its JSON text', () => {
    const read = parseRelease(JSON.parse(JSON.stringify(release)));
    expect(read).toMatchObject(release);
    expect(read.package.examFormat.extendedTimeLimitsMinutes).toEqual([]);
    expect(read.package.freeTier?.examFormat.extendedTimeLimitsMinutes).toEqual([]);
  });

  it('reads a release without a free tier, as the preview of drafts may be', () => {
    const preview = parseRelease(removed(release, 'package', 'freeTier'));
    expect(preview.package.freeTier).toBeUndefined();
  });

  it('refuses a release in another format, and names both formats', () => {
    expect(() => parseRelease({ ...release, format: 1 })).toThrow(
      `The release has format 1, but this code reads format ${String(releaseFormat)}.`,
    );
    expect(() => parseRelease('not a release')).toThrow('The release has format undefined');
    expect(() => parseRelease(null)).toThrow('The release has format undefined');
  });

  it('refuses a release of another shape, and names the field', () => {
    expect(() => parseRelease(removed(release, 'questions', 0, 'publishedAt'))).toThrow(
      /questions\[0\]\.publishedAt/,
    );
    expect(() => parseRelease(changed(release, ['number'], 0))).toThrow(/number/);
    expect(() => parseRelease({ ...release, extra: true })).toThrow(/extra/);
    expect(() => parseRelease(removed(release, 'roadSigns', 0, 'meaning'))).toThrow(
      /roadSigns\[0\]\.meaning/,
    );
    expect(() => parseRelease(removed(release, 'package', 'freeTier', 'examFormat'))).toThrow(
      /package\.freeTier\.examFormat/,
    );
  });
});
