// What the page of Hela vägen shows, and when the learner's road opens on it
// (S28, S49, D-204). The road opens only for a purchase that the learner made
// or waited for here. Access that comes in another way, such as with the
// sign-in, shows the page of a learner with access at once.
import type { AccessPeriod } from '@teoriproffs/core';

/** The offer at night, the page of a learner with access, or the offer of more time by day (SWR-APP-313, SWR-APP-314). */
type RoadView = 'offer' | 'mine' | 'more';

export interface RoadFacts {
  granted: boolean;
  /** The last day of the access, or undefined without one. */
  lastDay: string | undefined;
  /** Whether the learner came to add time. */
  more: boolean;
  /** Whether a purchase runs on the page now. */
  buying: boolean;
  /** The access period of a purchase that waits for approval. */
  waiting: AccessPeriod | undefined;
}

export interface Road {
  view: RoadView;
  /** Changes when the page starts anew. */
  page: number;
  /** Whether a purchase has opened the road on this page. */
  opens: boolean;
  /** The last day, the purchase and the wait that the page knows. As the road opens, they stay as they were before it. */
  lastDay: string | undefined;
  buying: boolean;
  waiting: AccessPeriod | undefined;
}

function viewOf({ granted, more }: RoadFacts): RoadView {
  if (!granted) return 'offer';
  return more ? 'more' : 'mine';
}

/** The page as it opens. */
export function firstRoad(facts: RoadFacts): Road {
  const { lastDay, buying, waiting } = facts;
  return { view: viewOf(facts), page: 0, opens: false, lastDay, buying, waiting };
}

/** The page after something has changed, or the same one when nothing has. */
export function nextRoad(road: Road, facts: RoadFacts): Road {
  // The opened road stays until the learner leaves it, or the access ends.
  if (road.opens && facts.granted) return road;
  const { lastDay, buying, waiting } = facts;
  const grew = facts.granted && (lastDay ?? '') > (road.lastDay ?? '');
  const bought = buying || road.buying || road.waiting !== undefined;
  if (grew && bought && road.view !== 'mine') return { ...road, opens: true };
  const view = viewOf(facts);
  const anew = road.opens || view !== road.view;
  const same = lastDay === road.lastDay && buying === road.buying && waiting === road.waiting;
  if (same && !anew) return road;
  return { view, page: road.page + (anew ? 1 : 0), opens: false, lastDay, buying, waiting };
}
