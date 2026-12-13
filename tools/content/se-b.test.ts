// Keeps the car B package in content/se-b valid while it grows (WP-019).
import path from 'node:path';

import { formatProblem, formatSourceReference } from '@kortklar/content-schema';
import { describe, expect, it } from 'vitest';

import { readPackageFolder } from './folder.ts';

const folder = path.resolve(import.meta.dirname, '../../content/se-b');
const { content, problems } = readPackageFolder(folder);

describe('the car B package', () => {
  it('passes the content checks in every file', () => {
    expect(problems.map(formatProblem)).toEqual([]);
    expect(content?.definition.id).toBe('se-b');
  });

  it('has the exam format of SWR-CMS-006 with the extended time limits of SWR-CMS-008', () => {
    expect(content?.definition.examFormat).toMatchObject({
      questions: 70,
      scored: 65,
      passMark: 52,
      timeLimitMinutes: 50,
      extendedTimeLimitsMinutes: [75, 90],
    });
  });

  it("records the check of the exam format against Trafikverket's pages (SWR-CMS-007)", () => {
    expect(content?.definition.examFormatCheck?.sources).toEqual([
      'https://www.trafikverket.se/korkort/korkortsprov/personbil-och-latt-lastbil/kunskapsprov-b/',
      'https://www.trafikverket.se/korkort/ta-korkort/anpassade-teoriprov/',
    ]);
  });

  it('has the wording of every provision that an item cites', () => {
    const provisions = new Set(content?.provisions.map(formatSourceReference));
    const missing = (content?.items ?? []).flatMap((item) =>
      item.sources
        .map(formatSourceReference)
        .filter((source) => !provisions.has(source))
        .map((source) => `${item.id}: ${source}`),
    );
    expect(missing).toEqual([]);
  });

  it('records a passed check of the Swedish text against every cited provision', () => {
    const unchecked = (content?.items ?? []).flatMap((item) =>
      item.sources
        .map(formatSourceReference)
        .filter(
          (source) =>
            !item.verifications.some(
              (record) =>
                record.version === item.version &&
                record.language === 'sv' &&
                record.against === source &&
                record.result === 'passed',
            ),
        )
        .map((source) => `${item.id}: ${source}`),
    );
    expect(unchecked).toEqual([]);
  });
});
