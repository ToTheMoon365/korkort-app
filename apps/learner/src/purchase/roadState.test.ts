import { describe, expect, it } from '@jest/globals';

import { firstRoad, nextRoad, type RoadFacts } from './roadState';

const without: RoadFacts = {
  granted: false,
  lastDay: undefined,
  more: false,
  buying: false,
  waiting: undefined,
};
const until = (lastDay: string): RoadFacts => ({ ...without, granted: true, lastDay });

/** The page after each of the facts in turn. */
function after(first: RoadFacts, ...then: RoadFacts[]) {
  return then.reduce(nextRoad, firstRoad(first));
}

describe('the page of Hela vägen (SWR-APP-311 to SWR-APP-314)', () => {
  it('shows the offer without access, and the page of the learner with it', () => {
    expect(firstRoad(without)).toMatchObject({ view: 'offer', opens: false });
    expect(firstRoad(until('2027-03-20'))).toMatchObject({ view: 'mine', opens: false });
    expect(firstRoad({ ...until('2027-03-20'), more: true })).toMatchObject({ view: 'more' });
  });

  it('opens the road on the same page when a purchase that runs gives access', () => {
    const buying = { ...without, buying: true };
    const opened = after(without, buying, { ...until('2027-03-20'), buying: true });
    expect(opened).toMatchObject({ view: 'offer', page: 0, opens: true, lastDay: undefined });
    // It stays open once the purchase has ended, and when the last day moves.
    expect(nextRoad(opened, until('2027-03-20'))).toBe(opened);
    expect(nextRoad(opened, until('2027-04-20'))).toBe(opened);
  });

  it('opens the road when the access comes in the same moment as the purchase ends', () => {
    const opened = after(without, { ...without, buying: true }, until('2027-03-20'));
    expect(opened).toMatchObject({ view: 'offer', page: 0, opens: true });
  });

  it('opens the road when the purchase that waited is approved, and still knows what waited', () => {
    const opened = after({ ...without, waiting: 3 }, until('2027-03-20'));
    expect(opened).toMatchObject({ view: 'offer', page: 0, opens: true, waiting: 3 });
  });

  it('starts the page anew for access that no purchase here gave', () => {
    const page = after(without, until('2027-03-20'));
    expect(page).toMatchObject({ view: 'mine', page: 1, opens: false });
  });

  it('opens more time only when the last day has moved', () => {
    const more = { ...until('2027-03-20'), more: true };
    const buying = { ...more, buying: true };
    expect(after(more, buying, more)).toMatchObject({ view: 'more', page: 0, opens: false });
    // The page still knows the day from which the new time was counted.
    expect(after(more, buying, { ...buying, lastDay: '2027-06-20' })).toMatchObject({
      view: 'more',
      page: 0,
      opens: true,
      lastDay: '2027-03-20',
    });
  });

  it('only moves the last day on the page of a learner with access', () => {
    const page = after({ ...until('2027-03-20'), waiting: 3 }, until('2027-06-20'));
    expect(page).toMatchObject({ view: 'mine', page: 0, opens: false, lastDay: '2027-06-20' });
    expect(page.waiting).toBeUndefined();
  });

  it('goes back to the offer when the access ends', () => {
    expect(after(until('2027-03-20'), without)).toMatchObject({ view: 'offer', page: 1 });
    const opened = after({ ...without, buying: true }, until('2027-03-20'));
    expect(nextRoad(opened, without)).toMatchObject({ view: 'offer', page: 1, opens: false });
  });

  it('is the same page while nothing changes', () => {
    const road = firstRoad(without);
    expect(nextRoad(road, without)).toBe(road);
  });
});
