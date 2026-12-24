// The steps of the way between the head of Home and Framsteg (C57, D-200).
import { describe, expect, it } from '@jest/globals';
import { makeMutable } from 'react-native-reanimated';

import type { HomeFrame } from '../home/homeFrame';

import { cardOnTheWay, cardsIn, headIn, letsThrough, roomFor, scoreMoved } from './growth';

/** The page at a shape from 0, as Home, to 1, as itself, with its own words or without them. */
function at(shape: number, own = 1) {
  return {
    home: makeMutable<HomeFrame | undefined>(undefined),
    shape: makeMutable(shape),
    own: makeMutable(own),
  };
}

describe('TC-APP-239 the way between Home and Framsteg (D-200)', () => {
  it('moves the score first, then lets in the words of the head, and last those of the cards', () => {
    expect([scoreMoved(at(0)), headIn(at(0)), cardsIn(at(0))]).toEqual([0, 0, 0]);
    // The score has made room for the title before the title is half there.
    expect(scoreMoved(at(0.45))).toBe(1);
    expect(headIn(at(0.45))).toBeLessThan(0.5);
    // The head has all its words before the first word of the cards.
    expect(headIn(at(0.75))).toBe(1);
    expect(cardsIn(at(0.75))).toBe(0);
    expect([scoreMoved(at(1)), headIn(at(1)), cardsIn(at(1))]).toEqual([1, 1, 1]);
  });

  it('takes the page’s own words out on the way back, whatever its shape', () => {
    expect([headIn(at(1, 0.4)), cardsIn(at(1, 0.4))]).toEqual([0.4, 0.4]);
    expect([headIn(at(1, 0)), cardsIn(at(1, 0))]).toEqual([0, 0]);
    // The likely score is Home's too, and stays.
    expect(scoreMoved(at(1, 0))).toBe(1);
  });

  it('never lets Home through on an iPhone, where Home does not stand under the page', () => {
    expect(letsThrough(at(0))).toBe(false);
  });

  it('takes the cards of Home to those of the page, wherever the page has scrolled', () => {
    const home = { top: 180, height: 90 };
    const page = { top: 380, height: 210 };
    expect(cardOnTheWay(home, page, 0, 0)).toEqual(home);
    expect(cardOnTheWay(home, page, 0, 0.5)).toEqual({ top: 280, height: 150 });
    expect(cardOnTheWay(home, page, 100, 1)).toEqual({ top: 280, height: 210 });
    // A page with one card less leaves Home's where it is, to go out there.
    expect(cardOnTheWay(home, undefined, 0, 0.5)).toEqual(home);
  });

  it('lets in a line of the head as the edge of the blue has passed under it', () => {
    const edge = { home: 100, page: 300 };
    // The line ends at 180: the edge is there at a shape of 0.4, and 20 dp under it at 0.5.
    expect(roomFor(180, edge, 0.4, 20)).toBe(0);
    expect(roomFor(180, edge, 0.45, 20)).toBeCloseTo(0.5);
    expect(roomFor(180, edge, 0.5, 20)).toBe(1);
    // A line nearer the edge than that is whole once the edge stands still.
    expect(roomFor(295, edge, 1, 20)).toBe(1);
  });
});
