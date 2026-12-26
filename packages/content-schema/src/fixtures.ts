// Test data for the unit tests: complete items that pass every check, and
// helpers that change a copy of them in one place.
import {
  againstOriginal,
  contentLanguages,
  formatSourceReference,
  originalLanguage,
} from './index.ts';

export const source = { name: 'Trafikförordningen', number: '1998:1276', section: '3 kap. 18 §' };
const verifiedAt = '2026-12-01T12:00:00Z';
export const agent = { kind: 'agent', name: 'fact-checker', model: 'claude-sonnet-5-5' };

/** A text in all four languages, for example `{ sv: 'Answer a (sv)', en: 'Answer a (en)', … }`. */
export function inAllLanguages(label: string): Record<string, string> {
  return Object.fromEntries(
    contentLanguages.map((language) => [language, `${label} (${language})`]),
  );
}

interface RecordFixture {
  version: number;
  language: string;
  against: string;
  result: string;
  verifier: typeof agent;
  at: string;
}

/** Passed verification records for every language version of one item version. */
export function passedRecords(version: number, sources = [source]): RecordFixture[] {
  return contentLanguages.flatMap((language) => {
    const against = sources.map(formatSourceReference);
    if (language !== originalLanguage) against.unshift(againstOriginal);
    return against.map((what) => ({
      version,
      language,
      against: what,
      result: 'passed',
      verifier: agent,
      at: verifiedAt,
    }));
  });
}

export function option(id: string, correct = false): object {
  return {
    id,
    correct,
    text: inAllLanguages(`Answer ${id}`),
    explanation: inAllLanguages(`Why ${id}`),
  };
}

export function approvedQuestion(id = 'q-1'): object {
  return {
    kind: 'question',
    id,
    package: 'test',
    version: 1,
    state: 'approved',
    testArea: 'area-1',
    knowledgePoint: 'kp-1',
    text: inAllLanguages('Which answer is correct?'),
    options: [option('a', true), option('b'), option('c')],
    sources: [source],
    origin: { work: 'original', ai: true },
    verifications: passedRecords(1),
  };
}

export function approvedRoadSign(id = 'sign-1'): object {
  return {
    kind: 'road-sign',
    id,
    package: 'test',
    version: 1,
    state: 'approved',
    code: 'A1',
    category: 'warning',
    name: inAllLanguages('Warning for a bend'),
    meaning: inAllLanguages('A dangerous bend ahead'),
    image: 'media/sign-a1.svg',
    similar: ['sign-9'],
    sources: [{ name: 'Vägmärkesförordningen', number: '2007:90', section: '2 kap. 2 §' }],
    origin: { work: 'free-source', source: 'Vägmärkesförordningen (2007:90), bilaga 1', ai: false },
    verifications: passedRecords(1, [
      { name: 'Vägmärkesförordningen', number: '2007:90', section: '2 kap. 2 §' },
    ]),
  };
}

export function approvedTheorySection(id = 'theory-1'): object {
  return {
    kind: 'theory-section',
    id,
    package: 'test',
    version: 1,
    state: 'approved',
    testArea: 'area-1',
    title: inAllLanguages('Give way'),
    text: inAllLanguages('When to give way'),
    sources: [source],
    origin: { work: 'original', ai: true },
    verifications: passedRecords(1),
  };
}

export function approvedMoment(id = 'moment-1'): object {
  return {
    kind: 'moment',
    id,
    package: 'test',
    version: 1,
    state: 'approved',
    testArea: 'area-1',
    name: inAllLanguages('Give way'),
    book: 1,
    plan: 1,
    knowledgePoints: ['kp-1'],
    goals: ['1-2-1'],
    sources: [source],
    origin: { work: 'original', ai: true },
    verifications: passedRecords(1),
  };
}

/** A question of a check, with option b right. */
export function checkQuestion(id = 'check-1'): object {
  return {
    id,
    text: inAllLanguages(`Question ${id}`),
    options: ['a', 'b', 'c'].map((letter) => ({
      id: letter,
      text: inAllLanguages(`Answer ${letter}`),
      correct: letter === 'b',
    })),
    explanation: inAllLanguages(`Why b in ${id}`),
    sources: [source],
  };
}

/** A lesson with two paragraphs, a picture, a scene and a check of three questions. */
export function approvedLesson(id = 'lesson-1'): object {
  return {
    kind: 'lesson',
    id,
    package: 'test',
    version: 1,
    state: 'approved',
    moment: 'moment-1',
    title: inAllLanguages('Give way'),
    blocks: [
      { type: 'paragraph', text: inAllLanguages('When to give way'), sources: [source] },
      { type: 'scene', scene: 'crossroads', alt: inAllLanguages('A crossroads') },
      { type: 'picture', file: 'media/sign-b1.svg', alt: inAllLanguages('Give way sign') },
      { type: 'paragraph', text: inAllLanguages('How to show it'), sources: [source] },
    ],
    check: ['check-1', 'check-2', 'check-3'].map(checkQuestion),
    sources: [source],
    origin: { work: 'original', ai: true },
    verifications: passedRecords(1),
  };
}

/** A traffic situation without signs, in which the taxi drives first, then the learner and then the truck. */
export function approvedSituation(id = 'situation-1'): object {
  return {
    kind: 'situation',
    id,
    package: 'test',
    version: 1,
    state: 'approved',
    knowledgePoint: 'kp-1',
    task: 'order',
    summary: inAllLanguages('Three meet at a crossing without signs'),
    place: { signs: {}, turned: 0 },
    light: 'day',
    weather: 'dry',
    roadUsers: [
      { id: 'you', kind: 'car', from: 'south', to: 'north' },
      { id: 'taxi', kind: 'taxi', from: 'east', to: 'west' },
      { id: 'truck', kind: 'truck', from: 'west', to: 'east' },
    ],
    order: ['taxi', 'you', 'truck'],
    sources: [source],
    origin: { work: 'original', ai: true },
    verifications: passedRecords(1),
  };
}

/** A course plan with a numbered goal and a goal that is a dash. */
export function coursePlan(): object {
  return {
    kind: 'course-plan',
    id: 'test-course-plan',
    package: 'test',
    name: 'Testkursplanen',
    number: 'TSFS 2026:1',
    source: 'https://example.com/test-course-plan',
    retrieved: '2026-12-21',
    goals: [
      { id: '1-2-1', section: '1 kap. 2 §', point: 1, wording: 'redogör för väjningsplikten' },
      { id: '1-3-1', section: '1 kap. 3 §', dash: 1, wording: 'bedömer sin förmåga att väja' },
    ],
  };
}

type Key = string | number;

/** A copy of `value` without the key at the end of `path`. */
export function removed(value: unknown, ...path: Key[]): unknown {
  return edit(value, path, (parent, key) => Reflect.deleteProperty(parent, key));
}

/** A copy of `value` with `next` at `path`. */
export function changed(value: unknown, path: Key[], next: unknown): unknown {
  return edit(value, path, (parent, key) => Reflect.set(parent, key, next));
}

function edit(value: unknown, path: Key[], apply: (parent: object, key: Key) => boolean): unknown {
  const copy: unknown = JSON.parse(JSON.stringify(value));
  const parent = path
    .slice(0, -1)
    .reduce<unknown>((node, key) => objectAt(node, path).at(key), copy);
  const last = path.at(-1);
  if (last === undefined || !apply(objectAt(parent, path).node, last))
    throw new Error(`cannot edit ${path.join('.')}`);
  return copy;
}

function objectAt(node: unknown, path: Key[]): { node: object; at: (key: Key) => unknown } {
  if (typeof node !== 'object' || node === null)
    throw new Error(`the fixture has no ${path.join('.')}`);
  return {
    node,
    at: (key) => {
      const child: unknown = Reflect.get(node, key);
      return child;
    },
  };
}
