// The nine crossings of the approved design of S36 (D-213), with what the
// rules say of each: who yields to whom, by which provision.
import type { Duty, Place, RoadUser, RoadUserKind, Road, Signs } from '../src/index.ts';

export interface Example {
  readonly place: Place;
  readonly roadUsers: readonly RoadUser[];
  /** Every duty, as who yields, to whom and by which rule. */
  readonly duties: readonly Duty[];
  /** The orders that the rules allow. */
  readonly right: readonly (readonly string[])[];
}

const comes = (kind: RoadUserKind, from: Road, to: Road): RoadUser => ({
  id: kind === 'car' ? 'you' : kind,
  kind,
  from,
  to,
});
const ownRoad = (own: 'B1' | 'B2' | 'B4', other: 'B2' | 'B4'): Signs => ({
  south: own,
  north: own,
  east: other,
  west: other,
});

export const crossings: Readonly<Record<string, Example>> = {
  'no signs, a taxi and a truck': {
    place: { signs: {}, turned: 0 },
    roadUsers: [
      comes('car', 'south', 'north'),
      comes('taxi', 'east', 'west'),
      comes('truck', 'west', 'east'),
    ],
    duties: [
      { who: 'you', to: 'taxi', by: 'rightHand' },
      { who: 'truck', to: 'you', by: 'rightHand' },
    ],
    right: [['taxi', 'you', 'truck']],
  },
  'no signs, a cyclist and a bus': {
    place: { signs: {}, turned: 1 },
    roadUsers: [
      comes('car', 'south', 'north'),
      comes('bike', 'east', 'west'),
      comes('bus', 'west', 'east'),
    ],
    duties: [
      { who: 'you', to: 'bike', by: 'rightHand' },
      { who: 'bus', to: 'you', by: 'rightHand' },
    ],
    right: [['bike', 'you', 'bus']],
  },
  'no signs, and everyone but the taxi has someone to the right': {
    place: { signs: {}, turned: 1 },
    roadUsers: [
      comes('car', 'south', 'north'),
      comes('bike', 'west', 'east'),
      comes('taxi', 'north', 'south'),
    ],
    duties: [
      { who: 'bike', to: 'you', by: 'rightHand' },
      { who: 'taxi', to: 'bike', by: 'rightHand' },
    ],
    right: [['you', 'bike', 'taxi']],
  },
  'give way, straight over the main road': {
    place: { signs: ownRoad('B1', 'B4'), turned: 2 },
    roadUsers: [
      comes('car', 'south', 'north'),
      comes('bus', 'east', 'west'),
      comes('truck', 'west', 'east'),
    ],
    duties: [
      { who: 'you', to: 'bus', by: 'giveWay' },
      { who: 'you', to: 'truck', by: 'giveWay' },
    ],
    right: [
      ['bus', 'truck', 'you'],
      ['truck', 'bus', 'you'],
    ],
  },
  'give way, to the left into the main road': {
    place: { signs: ownRoad('B1', 'B4'), turned: 3 },
    roadUsers: [
      comes('car', 'south', 'west'),
      comes('taxi', 'west', 'east'),
      comes('truck', 'east', 'west'),
    ],
    duties: [
      { who: 'you', to: 'taxi', by: 'giveWay' },
      { who: 'you', to: 'truck', by: 'giveWay' },
    ],
    right: [
      ['taxi', 'truck', 'you'],
      ['truck', 'taxi', 'you'],
    ],
  },
  'a left turn, and a bus comes towards you': {
    place: { signs: {}, turned: 3 },
    roadUsers: [
      comes('car', 'south', 'west'),
      comes('taxi', 'west', 'south'),
      comes('bus', 'north', 'south'),
    ],
    duties: [
      { who: 'you', to: 'bus', by: 'leftTurn' },
      { who: 'bus', to: 'taxi', by: 'rightHand' },
    ],
    right: [['taxi', 'bus', 'you']],
  },
  'a left turn, and a truck comes towards you': {
    place: { signs: {}, turned: 2 },
    roadUsers: [
      comes('car', 'south', 'west'),
      comes('bike', 'west', 'south'),
      comes('truck', 'north', 'south'),
    ],
    duties: [
      { who: 'you', to: 'truck', by: 'leftTurn' },
      { who: 'truck', to: 'bike', by: 'rightHand' },
    ],
    right: [['bike', 'truck', 'you']],
  },
  'a main road, and the others have a stop sign': {
    place: { signs: ownRoad('B4', 'B2'), turned: 0 },
    roadUsers: [
      comes('car', 'south', 'west'),
      comes('truck', 'north', 'south'),
      comes('taxi', 'east', 'west'),
    ],
    duties: [
      { who: 'you', to: 'truck', by: 'leftTurn' },
      { who: 'taxi', to: 'you', by: 'stop' },
      { who: 'taxi', to: 'truck', by: 'stop' },
    ],
    right: [['truck', 'you', 'taxi']],
  },
  'a stop sign, straight over the main road': {
    place: { signs: ownRoad('B2', 'B4'), turned: 1 },
    roadUsers: [
      comes('car', 'south', 'north'),
      comes('bus', 'west', 'east'),
      comes('taxi', 'east', 'west'),
    ],
    duties: [
      { who: 'you', to: 'bus', by: 'stop' },
      { who: 'you', to: 'taxi', by: 'stop' },
    ],
    right: [
      ['bus', 'taxi', 'you'],
      ['taxi', 'bus', 'you'],
    ],
  },
};
