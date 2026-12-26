// What the page of the simulator (S34) shows: the situations with their words, the learners that the
// design is drawn for, and where the camera stands for each picture. tools/cards.mjs takes the
// pictures, and the window of the card shows the same view alive.
import { MEETINGS } from './scenes.js';

/** Where the camera stands for each picture: its eye, what it looks at and how wide it sees. */
export const POSTS = {
  korsning: { eye: [4, -30, 14], at: [0.6, 2.2, 0.6], fov: 30 },
  skola: { eye: [-4, -87.5, 12], at: [4, -29.5, 0], fov: 21 },
  rondell: { eye: [-14, -46, 32], at: [0, -5, 0], fov: 28 },
  dubbel: { eye: [-14, -56, 40], at: [0, -6, 0], fov: 29 },
  danska: { eye: [-26, -60, 48], at: [0, -2, 0], fov: 30 },
  // Behind the learner's car on its way in, for the situations where the learner drives.
  into: { eye: [-4, -73, 11], at: [0.6, -30, 0], fov: 30 },
  lanes: { eye: [-2, -98, 13], at: [2.5, -52, 0], fov: 30 },
};

/** A crossing where the learner says who drives first. */
const meets = (id, meet, o = {}) => ({
    id,
    kind: 'order',
    scene: 'korsning',
    meet,
    line: MEETINGS[meet].line,
    ...o,
  }),
  /** A place where the learner drives. */
  drives = (id, scene, line, o = {}) => ({ id, kind: 'choice', scene, line, ...o }),
  /** A street where the learner says whether the car stops in time, and what decides it. */
  stops = (id, rule, line, o = {}) => ({
    id,
    kind: 'stop',
    scene: 'skola',
    from: 1.3,
    rule,
    line,
    gap: 35,
    ...o,
  });
const CROSSING = meets('crossing', 'right'),
  ROUNDABOUT = drives('roundabout', 'rondell', 'En rondell när alla ska hem.', {
    light: 'dusk',
    post: 'into',
    seed: 4,
    to: 'W',
  }),
  LANES = drives('lanes', 'dubbel', 'En rondell med två körfält.', {
    post: 'lanes',
    seed: 9,
    to: 'W',
  }),
  SCHOOL = stops('school', 'Våt väg', 'En våt skolgata där barn leker.', {
    from: 2.15,
    weather: 'rain',
    speed: 50,
    other: { speed: 40 },
  }),
  DARK = stops('school-night', 'Mörker', 'En skolgata en mörk morgon.', {
    light: 'night',
    speed: 30,
    other: { speed: 50 },
  });
/**
 * The situations that the playable page has, in the order that they come. Time stands still in the
 * card, `from` seconds into the scene, and goes on when the learner begins.
 */
export const SITUATIONS = [
  CROSSING,
  SCHOOL,
  ROUNDABOUT,
  meets('crossing-snow', 'right', {
    light: 'dusk',
    weather: 'snow',
    line: 'Tre möts i en korsning, och det snöar.',
  }),
  LANES,
  DARK,
];
/** The five situations that a round of each kind has here. The app chooses them from the learner's answers. */
export const ROUNDS = {
  order: [
    CROSSING,
    meets('give', 'give', { weather: 'rain' }),
    meets('left', 'left', { light: 'dusk' }),
    meets('first', 'first'),
    meets('stop', 'stop', { weather: 'snow' }),
  ],
  choice: [
    ROUNDABOUT,
    LANES,
    drives('own-road', 'danska', 'En riktig rondell i Göteborg.'),
    drives('own-night', 'rondell', 'En rondell en regnig kväll.', {
      light: 'night',
      weather: 'rain',
    }),
    drives('own-lanes', 'dubbel', 'Två körfält, och solen går ner.', { light: 'dusk' }),
  ],
  stop: [
    SCHOOL,
    DARK,
    stops('phone', 'Mobilen', 'En skolgata, och telefonen plingar.', {
      speed: 30,
      gap: 25,
      driver: 'phone',
      other: { speed: 40, gap: 35 },
    }),
    stops('speed', 'Farten', 'En torr skolgata mitt på dagen.', {
      speed: 40,
      gap: 25,
      other: { speed: 50 },
    }),
    stops('snow', 'Halka', 'En skolgata med snö.', {
      weather: 'snow',
      speed: 30,
      gap: 25,
      other: { gap: 35 },
    }),
  ],
};
/** The same rule in a new picture, for the learner who missed it: others who meet, and another light. */
export function other(sit) {
  if (sit.kind === 'stop') return { ...sit, ...sit.other };
  if (sit.kind === 'choice') return { ...sit, seed: undefined, to: undefined };
  const { other: meet } = MEETINGS[sit.meet];
  return {
    ...sit,
    meet,
    line: MEETINGS[meet].line,
    light: sit.light ? 'day' : 'dusk',
    weather: 'dry',
  };
}

/** The three kinds, each by the question that it asks. */
export const KINDS = {
  order: { title: 'Vem kör först?', all: 14, picture: 'kind-order' },
  choice: { title: 'Vad gör du?', all: 10, picture: 'kind-choice' },
  stop: { title: 'Hinner du stanna?', all: 10, picture: 'kind-stop' },
};

/** Scenes that a learner has asked for, the newest first. */
const OWN = [
  { ask: 'dubbel', title: 'Dubbel rondell', picture: 'own-lanes' },
  { ask: 'rondell', light: 'night', title: 'Rondell i mörker', picture: 'own-night' },
  { ask: 'skola', weather: 'rain', title: 'Skolgata i regn', picture: 'own-school' },
  { ask: 'danska', title: 'Danska vägen', picture: 'own-road' },
];

/** The learners that the design is drawn for. Their numbers are made up. */
export const LEARNERS = {
  noah: { solved: { order: 0, choice: 0, stop: 0 }, own: [], talks: 0, scenes: 5, first: true },
  elin: { solved: { order: 5, choice: 3, stop: 1 }, own: OWN, talks: 2, scenes: 5 },
  free: {
    solved: { order: 0, choice: 0, stop: 0 },
    own: [],
    talks: 0,
    scenes: 1,
    first: true,
    free: true,
  },
  amina: { solved: { order: 14, choice: 10, stop: 10 }, own: OWN, talks: 6, scenes: 5 },
};

/** What is nearest to a question that the page has no scene for, by its words. The last is for the rest. */
export const FAR = [
  [/motorv|fil|omkör|påfart|avfart/, 'dubbel'],
  [/park|cyk|buss|gå|övergång|landsv/, 'rondell'],
  [/snö|regn|halt|\bis\b|mörk|natt|fart|km/, 'skola'],
  [/./, 'korsning'],
];

/** The questions that the page proposes, from what the learner has missed. */
export const PROPOSED = [
  { ask: 'rondell', title: 'Hur funkar en rondell?', picture: 'ask-roundabout' },
  { ask: 'dubbel', title: 'Hur funkar en dubbel rondell?', picture: 'ask-lanes' },
  { ask: 'skola', title: 'Hinner jag stanna vid en skola?', picture: 'ask-school' },
];
