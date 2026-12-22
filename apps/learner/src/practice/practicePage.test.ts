import { describe, expect, it } from '@jest/globals';

import { practicePageOf, type PracticePageFacts } from './practicePage';

const testAreas = ['vehicle', 'environment', 'rules'];
const offered = [
  ...Array.from({ length: 4 }, () => ({ testArea: 'vehicle' })),
  ...Array.from({ length: 3 }, () => ({ testArea: 'environment' })),
  ...Array.from({ length: 5 }, () => ({ testArea: 'rules' })),
];
const shares = (vehicle: number, environment: number, rules: number) => [
  { testArea: 'vehicle', expectedShare: vehicle },
  { testArea: 'environment', expectedShare: environment },
  { testArea: 'rules', expectedShare: rules },
];
const facts = (answered: number, estimate = shares(0.7, 0.9, 0.6)): PracticePageFacts => ({
  testAreas,
  offered,
  answered,
  estimate,
  pass: 0.8,
});

describe("Övning's card and test areas (SWR-APP-213, SWR-APP-214)", () => {
  it('starts with questions from every area before the 20th answer, the areas in the package order', () => {
    const page = practicePageOf(facts(12));
    expect(page.card).toEqual({ kind: 'first', answered: 12, of: 20 });
    expect(page.start).toEqual({ kind: 'all' });
    expect(page.areas).toEqual([
      { id: 'vehicle', questions: 4, share: undefined },
      { id: 'environment', questions: 3, share: undefined },
      { id: 'rules', questions: 5, share: undefined },
    ]);
  });

  it('names the weakest area from the 20th answer, and lists the areas the lowest share first', () => {
    const page = practicePageOf(facts(20));
    expect(page.card).toEqual({ kind: 'weakest', testArea: 'rules', share: 0.6 });
    expect(page.start).toEqual({ kind: 'area', testArea: 'rules' });
    expect(page.areas.map((area) => area.id)).toEqual(['rules', 'vehicle', 'environment']);
  });

  it('keeps the package order for areas with the same share', () => {
    const page = practicePageOf(facts(40, shares(0.7, 0.7, 0.7)));
    expect(page.areas.map((area) => area.id)).toEqual(testAreas);
    expect(page.card).toEqual({ kind: 'weakest', testArea: 'vehicle', share: 0.7 });
  });

  it('passes over a weak area without questions to practise, such as in the free tier', () => {
    const page = practicePageOf({ ...facts(40), offered: offered.slice(0, 7) });
    expect(page.card).toEqual({ kind: 'weakest', testArea: 'vehicle', share: 0.7 });
  });

  it('offers a whole exam once every area is at or over the pass mark', () => {
    const page = practicePageOf(facts(60, shares(0.8, 0.95, 0.85)));
    expect(page.card).toEqual({ kind: 'ready', areas: 3 });
    expect(page.start).toBe('exam');
    expect(page.areas.map((area) => area.id)).toEqual(['vehicle', 'rules', 'environment']);
  });

  it('practises every area after the 20th answer when the package has no estimate', () => {
    const page = practicePageOf({ ...facts(30), estimate: undefined });
    expect(page.card).toEqual({ kind: 'mixed' });
    expect(page.start).toEqual({ kind: 'all' });
    expect(page.areas.map((area) => area.share)).toEqual([undefined, undefined, undefined]);
  });
});
