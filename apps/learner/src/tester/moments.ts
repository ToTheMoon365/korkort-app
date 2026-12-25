// The moments on a learner's way that a tester can put the account at (S50,
// SWR-APP-339), as settings.js in docs/06-ux/mockups/src/home draws them
// (D-207). No release contains this file.
import { daysToTest } from './madeUpStudy';

export type MomentId =
  'first start' | 'day 1' | 'two weeks' | 'provklar' | 'test day' | 'day after';

export interface Moment {
  id: MomentId;
  name: string;
  /** What the learner has done by then. */
  line: string;
  /** How many days the learner has studied, or undefined at the first start, which has no account. */
  days?: number;
  /** What the tag on Home calls it. */
  tag?: string;
}

/** The moments in the order of a learner's way, from the first start to the day after the real test. */
export const moments: readonly Moment[] = [
  { id: 'first start', name: 'Första starten', line: 'Som på en ny telefon' },
  { id: 'day 1', name: 'Dag 1', line: 'Ett konto, och inget är gjort än', days: 0, tag: 'dag 1' },
  {
    id: 'two weeks',
    name: 'Två veckor in',
    line: 'Två prov gjorda, under gränsen',
    days: 14,
    tag: 'dag 14',
  },
  {
    id: 'provklar',
    name: 'Provklar',
    line: 'Fem dagar kvar till provet',
    days: daysToTest - 5,
    tag: 'provklar',
  },
  {
    id: 'test day',
    name: 'Provdagen',
    line: 'Uppvärmning, och sedan provet',
    days: daysToTest,
    tag: 'provdagen',
  },
  {
    id: 'day after',
    name: 'Dagen efter',
    line: 'Hur gick provet?',
    days: daysToTest + 1,
    tag: 'dagen efter',
  },
];

/** The moment that the tester has put the account at, or undefined while the app is as it is today. */
export function momentOf(id: MomentId | undefined): Moment | undefined {
  return moments.find((moment) => moment.id === id);
}
