// What the pages of Vägmärken show (S18, S46, S47, S19 and S44, D-196), from
// the signs in the release on the device and the learner's answers about them.
// The rules of the states and the rounds are those of packages/core (signs.ts).
import {
  easilyConfused,
  inSignOrder,
  nextSigns,
  signChoiceCount,
  signCounts,
  signRecords,
  signRoundSize,
  type RoundSign,
  type SignAnswer,
  type SignRecord,
  type SignState,
} from '@teoriproffs/core';
import {
  publishedRoadSigns,
  signAnswers,
  type Database,
  type InstalledRelease,
  type StoredRoadSign,
} from '@teoriproffs/local-store';

import type { Offer } from '../access/offer';

import { offeredSigns } from './offeredSigns';

/** A group of road signs, as the package names it. */
type SignCategory = InstalledRelease['definition']['roadSignCategories'][number];

export interface SignGroup {
  category: SignCategory;
  /** Its signs in the order of their codes. */
  signs: readonly StoredRoadSign[];
  /** The sign whose shape and colour the learner sees on the road (SWR-CMS-066). */
  face: StoredRoadSign;
  /** Whether the learner may study the group (SWR-APP-267). */
  open: boolean;
  /** How many of its signs the learner has in each state (SWR-APP-270). */
  counts: Readonly<Record<SignState, number>>;
}

export interface SignFacts {
  /** Every road sign of the package, in the order of the groups. */
  all: readonly StoredRoadSign[];
  /** The signs that the learner may study: all of them, or those of the first group. */
  open: readonly StoredRoadSign[];
  groups: readonly SignGroup[];
  answers: readonly SignAnswer[];
  records: ReadonlyMap<string, SignRecord>;
}

/** Reads the signs of the package on the device and what the learner knows of them. */
export function readSignFacts(db: Database, release: InstalledRelease, offer: Offer): SignFacts {
  const categories = release.definition.roadSignCategories;
  const all = inSignOrder(publishedRoadSigns(db, release.package), categories);
  const open = offeredSigns(all, categories, offer);
  const mayOpen = new Set(open.map(({ category }) => category));
  const answers = signAnswers(db, release.package);
  const records = signRecords(answers);
  const groups = categories.flatMap((category): SignGroup[] => {
    const signs = all.filter((sign) => sign.category === category.id);
    const face = signs.find(({ id }) => id === category.sign) ?? signs[0];
    if (face === undefined) return [];
    return [
      {
        category,
        signs,
        face,
        open: mayOpen.has(category.id),
        counts: signCounts(signs, records),
      },
    ];
  });
  return { all, open, groups, answers, records };
}

/** A sign as the core's rounds ask about it. The Swedish name tells which signs have the same name. */
export function toRoundSign({ id, category, name, similar }: StoredRoadSign): RoundSign {
  return { id, category, name: name.sv, similar };
}

/** Whether the signs are enough for a question with four choices that have different names. */
export function canPractise(signs: readonly StoredRoadSign[]): boolean {
  return new Set(signs.map(({ name }) => name.sv)).size >= signChoiceCount;
}

/** How many of the signs that come next stand as pictures on the card on top. */
const pictures = 5;

/** The card on top of S18: what the button starts, and the signs that come next. */
export interface SignCard {
  /** Before the first answer, with missed signs left, on the way, or with every sign known. */
  kind: 'first' | 'again' | 'next' | 'done';
  /** How many signs the learner has to practise again. */
  missed: number;
  /** The group that most of the coming signs belong to, which the card names on the way. */
  group: SignGroup | undefined;
  known: number;
  total: number;
  /** The signs that come first in the next round, at most five. */
  next: readonly StoredRoadSign[];
  /** How many more there are: of the round, or of the signs to practise again when they are more than a round. */
  more: number;
}

export function signCardOf({ open, groups, records }: SignFacts, now: number): SignCard {
  const counts = signCounts(open, records);
  const round = nextSigns(open, records, now);
  const next = round.slice(0, pictures);
  return {
    kind:
      records.size === 0
        ? 'first'
        : counts.missed > 0
          ? 'again'
          : counts.known === open.length
            ? 'done'
            : 'next',
    missed: counts.missed,
    group: groupOfMost(
      round.filter(({ id }) => records.get(id)?.state !== 'known'),
      groups,
    ),
    known: counts.known,
    total: open.length,
    next,
    more: Math.max(counts.missed, round.length) - next.length,
  };
}

/** The group that most of the signs belong to, and the first of them when two have as many. */
function groupOfMost(
  signs: readonly StoredRoadSign[],
  groups: readonly SignGroup[],
): SignGroup | undefined {
  let most: { group: SignGroup; count: number } | undefined;
  for (const group of groups) {
    const count = signs.filter(({ category }) => category === group.category.id).length;
    if (count > (most?.count ?? 0)) most = { group, count };
  }
  return most?.group;
}

/** How many of the signs that the learner may study stand in each state, and how many they are. */
export function signStanding({ open, records }: Pick<SignFacts, 'open' | 'records'>) {
  return { ...signCounts(open, records), total: open.length };
}

/**
 * How many signs a round asks about after the check of each moment that is
 * about road signs: ten, or every sign of the moment's groups when they have
 * fewer. A moment without enough signs to choose from is not in the answer.
 */
export function momentSignCounts(
  db: Database,
  release: InstalledRelease,
): ReadonlyMap<string, number> {
  const signs = publishedRoadSigns(db, release.package);
  const counts = new Map<string, number>();
  if (!canPractise(signs)) return counts;
  for (const { id, moment } of release.definition.roadSignCategories) {
    const count = signs.filter(({ category }) => category === id).length;
    if (moment === undefined || count === 0) continue;
    counts.set(moment, Math.min(signRoundSize, (counts.get(moment) ?? 0) + count));
  }
  return counts;
}

/**
 * The signs that a learner easily takes a sign for: those that this learner
 * has mixed it up with first, and then those that look like it, among the
 * signs that the learner may study (SWR-APP-274).
 */
export function lookAlikes(
  sign: StoredRoadSign,
  { open, answers }: Pick<SignFacts, 'open' | 'answers'>,
): StoredRoadSign[] {
  const { mixedUp, similar } = easilyConfused(toRoundSign(sign), open.map(toRoundSign), answers);
  const byId = new Map(open.map((each) => [each.id, each]));
  return [...mixedUp, ...similar].flatMap((id) => byId.get(id) ?? []);
}

/**
 * The signs that match what the learner writes, in the order of the groups:
 * a code from its first letter, such as C3 for C31, or any part of a name or
 * a meaning in the learner's language or in Swedish. The signs whose code
 * matches come first, then the names and then the meanings, and a word that
 * begins with the text comes before one that only holds it, so that cykel
 * finds a cycle track before a motorcycle.
 */
export function findSigns(
  signs: readonly StoredRoadSign[],
  text: string,
  language: keyof StoredRoadSign['name'],
): StoredRoadSign[] {
  const wanted = plain(text);
  if (wanted === '') return [];
  const texts = (words: StoredRoadSign['name']) =>
    [words.sv, words[language]].flatMap((each) => (each === undefined ? [] : [plain(each)]));
  const begins = (each: string) => ` ${each}`.includes(` ${wanted}`);
  const holds = (each: string) => each.includes(wanted);
  const ranked = signs.map((sign) => {
    const names = texts(sign.name);
    const meanings = texts(sign.meaning);
    const matches = [
      plain(sign.code).startsWith(wanted),
      names.some(begins),
      names.some(holds),
      meanings.some(begins),
      meanings.some(holds),
    ];
    return { sign, rank: matches.indexOf(true) };
  });
  return ranked
    .filter(({ rank }) => rank >= 0)
    .sort((one, other) => one.rank - other.rank)
    .map(({ sign }) => sign);
}

function plain(text: string): string {
  return text.toLowerCase().replaceAll('\u00ad', '').replace(/\s+/gu, ' ').trim();
}
