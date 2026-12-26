// The engine of the traffic simulator: the places, the right-of-way rules and
// how everyone drives. It draws nothing (ADR-013).
export { crossingOf, wayStart, type Crossing } from './crossing.ts';
export { clamp, mix, smooth, type Point, type Shape } from './geometry.ts';
export {
  momentsAt,
  playMistake,
  playOrder,
  showsWhy,
  type Moment,
  type Playback,
} from './playback.ts';
export {
  RightOfWay,
  ordersOf,
  provisionOf,
  yieldRules,
  type CitedProvision,
  type Clues,
  type Duty,
  type Reason,
  type YieldRule,
} from './right-of-way.ts';
export {
  learner,
  lights,
  outwards,
  prioritySigns,
  roadUserKinds,
  roads,
  turnOf,
  weathers,
  type Light,
  type Place,
  type PrioritySign,
  type Road,
  type RoadUser,
  type RoadUserKind,
  type Scene,
  type Signs,
  type Turn,
  type Weather,
} from './scene.ts';
export { poseOf, sizes, type Mover, type Pose, type Size } from './traffic.ts';
export { Way, type Passing, type Place as PlaceOnWay } from './way.ts';
