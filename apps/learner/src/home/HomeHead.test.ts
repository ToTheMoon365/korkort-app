// The head of Home as it shrinks into the bar (C36, D-164).
import { describe, expect, it } from '@jest/globals';

import { gatherPlaces, scoreRise, type ScorePlaces } from './HomeHead';

const box = (y: number, height: number) => ({ x: 0, y, width: 40, height });

describe('the head that shrinks into the bar (D-164)', () => {
  it('lets the greeting and the days go up as far as the top of the score, so that the score never passes over them', () => {
    // At rest the score's number lies 64 dp under the top of the words, which begin 8 dp under the status bar;
    // in the bar it lies 10 dp under the status bar.
    const places = {
      number: { row: box(64, 52), text: box(0, 52) },
      barNumber: { row: box(10, 31), text: box(0, 31) },
    };

    expect(scoreRise(places, 8, 0, 1)).toBe(-62);
    expect(scoreRise(places, 8 * 1.2, 0, 1.2)).toBeCloseTo(-63.6);
  });

  it('lets them go up 8 dp until the score is laid out', () => {
    const nowhere = { row: box(0, 0), text: box(0, 0) };

    expect(scoreRise({ number: nowhere, barNumber: nowhere }, 8, 0, 1)).toBe(-8);
    expect(
      scoreRise(
        {
          number: { row: box(0, 10), text: box(0, 10) },
          barNumber: { row: box(0, 10), text: box(0, 10) },
        },
        0,
        0,
        1,
      ),
    ).toBe(-8);
  });

  it('keeps every place of the score as it is laid out, also two set in a row before the UI thread has the first', () => {
    const given: ScorePlaces[] = [];
    const measure = gatherPlaces((places) => {
      given.push(places);
    });
    // One layout gives the row of both texts, at rest and in the bar.
    measure('number', 'row')(box(64, 52));
    measure('of', 'row')(box(64, 52));
    measure('number', 'text')(box(0, 52));
    measure('barNumber', 'row')(box(10, 31));
    measure('barOf', 'row')(box(10, 31));

    expect(given).toHaveLength(5);
    expect(given.at(-1)).toMatchObject({
      number: { row: box(64, 52), text: box(0, 52) },
      of: { row: box(64, 52) },
      barNumber: { row: box(10, 31) },
      barOf: { row: box(10, 31) },
    });
  });
});
