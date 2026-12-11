import { describe, expect, it } from 'vitest';

import {
  approvedQuestion,
  approvedRoadSign,
  approvedTheorySection,
  changed,
  inAllLanguages,
  removed,
  source,
} from './fixtures.ts';
import { parseRelease } from './index.ts';

const builtAt = '2026-12-10T08:00:00.000Z';

const release = {
  format: 2,
  number: 2,
  builtAt,
  package: {
    kind: 'package',
    id: 'test',
    country: 'SE',
    licenceCategory: 'B',
    contentLanguages: ['sv', 'en', 'ar', 'so'],
    testAreas: [{ id: 'area-1', name: inAllLanguages('Area 1') }],
    roadSignCategories: [{ id: 'warning', name: inAllLanguages('Warning signs') }],
    examFormat: {
      questions: 1,
      scored: 1,
      passMark: 1,
      timeLimitMinutes: 10,
      questionsPerTestArea: { 'area-1': 1 },
    },
  },
  questions: [{ ...approvedQuestion(), publishedAt: builtAt }],
  roadSigns: [{ ...approvedRoadSign(), publishedAt: builtAt }],
  theorySections: [{ ...approvedTheorySection(), publishedAt: builtAt }],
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
  published: { 'question/q-1': { 1: { at: builtAt, fingerprint: 'f1' } } },
};

describe('reading a release', () => {
  it('reads a release from its JSON text', () => {
    const read = parseRelease(JSON.parse(JSON.stringify(release)));
    expect(read).toMatchObject(release);
    expect(read.package.examFormat.extendedTimeLimitsMinutes).toEqual([]);
  });

  it('refuses a release in another format, and names both formats', () => {
    expect(() => parseRelease({ ...release, format: 1 })).toThrow(
      'The release has format 1, but this code reads format 2.',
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
  });
});
