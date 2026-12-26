// A traffic situation as a description. The content holds it, and the content
// build, the app and the drawing all work from it (ADR-013).

/** The four roads that meet in a crossing. The learner comes from the south, which is lowest in the picture. */
export const roads = ['south', 'east', 'north', 'west'] as const;
export type Road = (typeof roads)[number];

/** Who can meet in a crossing. */
export const roadUserKinds = ['car', 'taxi', 'bus', 'truck', 'bike'] as const;
export type RoadUserKind = (typeof roadUserKinds)[number];

/** The signs that decide who drives first, by their codes in Vägmärkesförordningen. */
export const prioritySigns = ['B1', 'B2', 'B4'] as const;
export type PrioritySign = (typeof prioritySigns)[number];

export const lights = ['day', 'dusk', 'night'] as const;
export type Light = (typeof lights)[number];

export const weathers = ['dry', 'rain', 'snow', 'fog'] as const;
export type Weather = (typeof weathers)[number];

/** The ID of the learner's own car in every situation. */
export const learner = 'you';

/** Someone who comes to the crossing on one road and leaves it by another. */
export interface RoadUser {
  readonly id: string;
  readonly kind: RoadUserKind;
  readonly from: Road;
  readonly to: Road;
}

/** The sign at the crossing on each road that has one. */
export type Signs = Readonly<Partial<Record<Road, PrioritySign>>>;

/** A crossing of two roads. */
export interface Place {
  readonly signs: Signs;
  /** How many quarters the houses and gardens round it are turned, so that the same crossing looks like another one. */
  readonly turned: number;
}

/** Everything that a scene is built from. */
export interface Scene {
  readonly place: Place;
  readonly light: Light;
  readonly weather: Weather;
  readonly roadUsers: readonly RoadUser[];
}

/** Which way each road leads out of the crossing, in radians from the east and against the clock. */
export const outwards: Readonly<Record<Road, number>> = {
  south: -Math.PI / 2,
  east: 0,
  north: Math.PI / 2,
  west: Math.PI,
};

export type Turn = 'left' | 'straight' | 'right';

/** How many quarters against the clock it is from one road to another: 1 is to the right of who comes in on the first. */
export function quarters(from: Road, to: Road): number {
  return (roads.indexOf(to) - roads.indexOf(from) + 4) % 4;
}

/** Which way someone turns in the crossing. */
export function turnOf({ from, to }: Pick<RoadUser, 'from' | 'to'>): Turn {
  const way = quarters(from, to);
  return way === 1 ? 'right' : way === 3 ? 'left' : 'straight';
}
