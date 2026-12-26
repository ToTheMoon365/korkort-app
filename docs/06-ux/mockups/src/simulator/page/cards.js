// What the page of the simulator (S34) shows: the situations with their words, the learners that the
// design is drawn for, and where the camera stands for each picture. tools/cards.mjs takes the
// pictures, and the window of the card shows the same view alive.

/** Where the camera stands for each picture: its eye, what it looks at and how wide it sees. */
export const POSTS = {
  korsning: { eye: [4, -30, 14], at: [0.6, 2.2, 0.6], fov: 30 },
  skola: { eye: [-4, -83, 12], at: [4, -25, 0], fov: 21 },
  rondell: { eye: [-14, -46, 32], at: [0, -5, 0], fov: 28 },
  dubbel: { eye: [-14, -56, 40], at: [0, -6, 0], fov: 29 },
  danska: { eye: [-26, -60, 48], at: [0, -2, 0], fov: 30 },
  // Behind the learner's car on its way in, for the situations where the learner drives.
  into: { eye: [-4, -73, 11], at: [0.6, -30, 0], fov: 30 },
  lanes: { eye: [-2, -98, 13], at: [2.5, -52, 0], fov: 30 },
};

/**
 * The situations that the playable page has, in the order that they come. Time stands still in the
 * card, `from` seconds into the scene, and goes on when the learner begins.
 */
export const SITUATIONS = [
  {
    id: 'crossing',
    kind: 'order',
    scene: 'korsning',
    line: 'Tre möts i en korsning utan skyltar.',
  },
  {
    id: 'school',
    kind: 'stop',
    scene: 'skola',
    weather: 'rain',
    from: 1.3,
    line: 'En våt skolgata där barn leker.',
  },
  {
    id: 'roundabout',
    kind: 'choice',
    scene: 'rondell',
    light: 'dusk',
    post: 'into',
    seed: 4,
    to: 'W',
    line: 'En rondell när alla ska hem.',
  },
  {
    id: 'crossing-snow',
    kind: 'order',
    scene: 'korsning',
    light: 'dusk',
    weather: 'snow',
    line: 'Tre möts i en korsning, och det snöar.',
  },
  {
    id: 'lanes',
    kind: 'choice',
    scene: 'dubbel',
    post: 'lanes',
    seed: 9,
    to: 'W',
    line: 'En rondell med två körfält.',
  },
  {
    id: 'school-night',
    kind: 'stop',
    scene: 'skola',
    light: 'night',
    from: 1.3,
    line: 'En skolgata en mörk morgon.',
  },
];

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
