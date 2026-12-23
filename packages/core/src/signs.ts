import { inAnswerOrder, nextInterval } from './answers.ts';
import { shuffled, type Random } from './random.ts';

const dayMs = 24 * 60 * 60 * 1000;

/** What the core needs of a road sign in the installed content release. */
export interface PracticeSign {
  id: string;
  /** The sign category, which groups signs that look alike (SWR-CMS-049). */
  category: string;
}

/** One item of road sign practice. */
export interface SignPracticeItem {
  /** The sign that the learner sees, or whose name the learner sees. */
  signId: string;
  /**
   * The signs whose names or images are the choices, in the order in which
   * the screen shows them. Exactly one of them is `signId`.
   */
  choiceIds: readonly string[];
}

/** How many choices a road sign practice item offers (SWR-APP-044, SWR-APP-045). */
export const signChoiceCount = 4;

/**
 * The sign category whose signs are open without an entitlement to the
 * package: the first one of the package that has signs, which for car B is
 * the warning signs (SWR-APP-267). Undefined when the package has no signs.
 */
export function freeSignCategory(
  categories: readonly { id: string }[],
  signs: readonly PracticeSign[],
): string | undefined {
  return categories.find(({ id }) => signs.some(({ category }) => category === id))?.id;
}

/**
 * A road sign practice session: every sign of the package once, in random
 * order, each with four choices in random order (SWR-APP-044, SWR-APP-045).
 * The same items serve both directions. The screen shows the sign and the
 * names of the choices, or the name and the images of the choices.
 *
 * The three wrong choices come from the sign's own category when it has
 * enough other signs, because signs of one category look alike and are
 * easiest to mix up. When it has too few, the rest come from the other
 * categories.
 */
export function signPractice(signs: readonly PracticeSign[], random: Random): SignPracticeItem[] {
  if (new Set(signs.map(({ id }) => id)).size !== signs.length) {
    throw new Error('Road sign practice needs signs with different IDs.');
  }
  if (signs.length < signChoiceCount) {
    throw new Error(
      `Road sign practice needs at least ${String(signChoiceCount)} signs, but the package has ${String(signs.length)}.`,
    );
  }
  return shuffled(signs, random).map((sign) => ({
    signId: sign.id,
    choiceIds: shuffled([sign, ...wrongChoices(sign, signs, random)], random).map(({ id }) => id),
  }));
}

/** Three other signs, from the sign's own category first. */
function wrongChoices(
  sign: PracticeSign,
  signs: readonly PracticeSign[],
  random: Random,
): PracticeSign[] {
  const others = signs.filter(({ id }) => id !== sign.id);
  const sameCategory = shuffled(
    others.filter(({ category }) => category === sign.category),
    random,
  );
  const otherCategories = shuffled(
    others.filter(({ category }) => category !== sign.category),
    random,
  );
  return [...sameCategory, ...otherCategories].slice(0, signChoiceCount - 1);
}

/** A road sign as a round of practice asks about it. */
export interface RoundSign extends PracticeSign {
  /** The official name. Two signs with the same name never stand among the same choices. */
  name: string;
  /** The IDs of the signs that a learner easily takes it for (SWR-CMS-062). */
  similar: readonly string[];
}

/**
 * The two ways to ask about a sign: its picture with four names
 * (SWR-APP-044), or its name with four pictures (SWR-APP-045).
 */
export type SignDirection = 'sign-to-name' | 'name-to-sign';

/** One answer by the learner about a road sign, as the app stores it (SWR-APP-276). */
export interface SignAnswer {
  signId: string;
  direction: SignDirection;
  /** The sign that the learner chose, which is `signId` when the answer is right. */
  chosenId: string;
  /** The round of practice in which the learner answered. */
  roundId: string;
  /** When the learner answered, in milliseconds since 1970-01-01 UTC. */
  answeredAt: number;
}

/**
 * What the learner knows of a sign (SWR-APP-270): "new" before the first
 * answer, "missed" when the latest answer was wrong, "known" when the latest
 * answers are right both ways, and otherwise "started".
 */
export type SignState = 'new' | 'started' | 'known' | 'missed';

/** What the core knows about one sign that the learner has answered. */
export interface SignRecord {
  state: Exclude<SignState, 'new'>;
  /** The latest answer in each direction. */
  latest: Partial<Record<SignDirection, SignAnswer>>;
  /** The latest answer of all. */
  last: SignAnswer;
  /** The days from the last answer until a known sign is due again (SWR-APP-271), and 0 in the other states. */
  intervalDays: number;
}

/**
 * One record per answered sign. Only the first answer about a sign in a
 * round counts: the answers after it, when a missed sign comes back in the
 * same round, are for learning, so a missed sign stays missed until a later
 * round (SWR-APP-270).
 *
 * A known sign is due after 1 day, and after 3, 8, 20 and 50 days when the
 * learner has it right each time it is due (SWR-APP-271). An answer before
 * that day keeps the interval, so that several rounds on one evening do not
 * push the sign weeks ahead.
 */
export function signRecords(answers: readonly SignAnswer[]): Map<string, SignRecord> {
  const records = new Map<string, SignRecord>();
  const counted = new Set<string>();
  for (const answer of inAnswerOrder(answers)) {
    const inRound = JSON.stringify([answer.roundId, answer.signId]);
    if (counted.has(inRound)) continue;
    counted.add(inRound);
    const before = records.get(answer.signId);
    const latest = { ...before?.latest, [answer.direction]: answer };
    const state = stateAfter(answer, latest);
    records.set(answer.signId, {
      state,
      latest,
      last: answer,
      intervalDays: state === 'known' ? intervalAfter(before, answer.answeredAt) : 0,
    });
  }
  return records;
}

function isRight(answer: SignAnswer | undefined): boolean {
  return answer !== undefined && answer.chosenId === answer.signId;
}

function stateAfter(answer: SignAnswer, latest: SignRecord['latest']): SignRecord['state'] {
  if (!isRight(answer)) return 'missed';
  return isRight(latest['sign-to-name']) && isRight(latest['name-to-sign']) ? 'known' : 'started';
}

function intervalAfter(before: SignRecord | undefined, answeredAt: number): number {
  if (before?.state !== 'known') return nextInterval(0);
  return answeredAt >= dueAt(before) ? nextInterval(before.intervalDays) : before.intervalDays;
}

function dueAt(record: SignRecord): number {
  return record.last.answeredAt + record.intervalDays * dayMs;
}

/** How many of the signs the learner has in each state, such as the signs of a group. */
export function signCounts(
  signs: readonly { id: string }[],
  records: ReadonlyMap<string, SignRecord>,
): Record<SignState, number> {
  const counts = { new: 0, started: 0, known: 0, missed: 0 };
  for (const { id } of signs) counts[records.get(id)?.state ?? 'new'] += 1;
  return counts;
}

/** How many signs a round asks about, or fewer when there are fewer to choose from (SWR-APP-272). */
export const signRoundSize = 10;
/** The most known signs in a round while there are others to ask about. */
const knownInRound = 3;

/**
 * The signs of the learner's next round, those that matter most first
 * (SWR-APP-272): the missed ones, with the one missed longest ago first;
 * then at most three known ones that are due; and then, half and half, the
 * ones that the learner knows one way and the new ones, in the order of
 * `scope`. When one kind runs out, the others fill the round, and when
 * nothing is left to learn, the known ones that are due next do.
 *
 * `scope` is the signs that the round may ask about, in the order of the
 * package's groups: every sign that the learner may study, or one group.
 */
export function nextSigns<Sign extends { id: string }>(
  scope: readonly Sign[],
  records: ReadonlyMap<string, SignRecord>,
  now: number,
): Sign[] {
  const answered = scope.flatMap((sign) => {
    const record = records.get(sign.id);
    return record === undefined ? [] : [{ sign, record }];
  });
  const missed = answered
    .filter(({ record }) => record.state === 'missed')
    .sort((a, b) => a.record.last.answeredAt - b.record.last.answeredAt);
  const known = answered
    .filter(({ record }) => record.state === 'known')
    .sort((a, b) => dueAt(a.record) - dueAt(b.record));
  const due = known.filter(({ record }) => dueAt(record) <= now);
  const started = answered.filter(({ record }) => record.state === 'started');
  const fresh = scope.filter(({ id }) => !records.has(id)).map((sign) => ({ sign }));

  const round: Sign[] = [];
  /** Adds at most `most` of the signs, or more when the `others` after them cannot fill the round. */
  const add = (signs: readonly { sign: Sign }[], most = signRoundSize, others = 0): void => {
    const room = signRoundSize - round.length;
    const count = Math.max(Math.min(most, room), room - others);
    round.push(...signs.slice(0, count).map(({ sign }) => sign));
  };
  add(missed);
  add(due, knownInRound, started.length + fresh.length);
  add(started, Math.ceil((signRoundSize - round.length) / 2), fresh.length);
  add(fresh);
  add(known.slice(due.length));
  return round;
}

/** One question of a round about a road sign. */
export interface SignQuestion extends SignPracticeItem {
  direction: SignDirection;
}

export interface SignRoundRequest {
  /** The signs that the round may ask about, as in `nextSigns`. */
  scope: readonly RoundSign[];
  /** The signs that may stand among the choices: every sign that the learner may study. */
  pool: readonly RoundSign[];
  /** All the learner's answers about road signs. */
  answers: readonly SignAnswer[];
  /** The time now, in milliseconds since 1970-01-01 UTC. */
  now: number;
}

/**
 * A round of road sign practice: the signs of `nextSigns` in random order,
 * each asked the way that the learner needs next and with the wrong choices
 * that are hardest for this learner (SWR-APP-272 to SWR-APP-274).
 */
export function signRound(request: SignRoundRequest, random: Random): SignQuestion[] {
  const { scope, pool, answers, now } = request;
  const records = signRecords(answers);
  return shuffled(nextSigns(scope, records, now), random).map((sign) => ({
    signId: sign.id,
    direction: nextDirection(records.get(sign.id)),
    choiceIds: shuffled([sign.id, ...hardChoices(sign, pool, answers, random)], random),
  }));
}

/**
 * How to ask about a sign next (SWR-APP-273): by its picture until the
 * learner has its name right, and then by its name until the learner has its
 * picture right. A known sign comes back the way that it was asked longest
 * ago.
 */
export function nextDirection(record: SignRecord | undefined): SignDirection {
  const toName = record?.latest['sign-to-name'];
  const toSign = record?.latest['name-to-sign'];
  if (toName === undefined || !isRight(toName)) return 'sign-to-name';
  if (toSign === undefined || !isRight(toSign)) return 'name-to-sign';
  return toName.answeredAt < toSign.answeredAt ? 'sign-to-name' : 'name-to-sign';
}

/**
 * The signs that are easy to mix up with a sign (SWR-APP-274): first those
 * that this learner has taken it for, or taken for it, the latest first, and
 * then those that look like it. A sign looks like another when either of
 * them names the other (SWR-CMS-062).
 */
export function easilyConfused(
  sign: RoundSign,
  signs: readonly RoundSign[],
  answers: readonly SignAnswer[],
): { mixedUp: string[]; similar: string[] } {
  const others = new Set(signs.map(({ id }) => id));
  others.delete(sign.id);
  const mixedUp = new Set<string>();
  for (const { signId, chosenId } of inAnswerOrder(answers).reverse()) {
    if (signId === sign.id) mixedUp.add(chosenId);
    else if (chosenId === sign.id) mixedUp.add(signId);
  }
  const similar = signs
    .filter(({ id, similar: named }) => sign.similar.includes(id) || named.includes(sign.id))
    .map(({ id }) => id);
  return {
    mixedUp: [...mixedUp].filter((id) => others.has(id)),
    similar: similar.filter((id) => others.has(id) && !mixedUp.has(id)),
  };
}

/** The three wrong choices for a sign: the easily confused ones, then its group, then any other. */
function hardChoices(
  sign: RoundSign,
  pool: readonly RoundSign[],
  answers: readonly SignAnswer[],
  random: Random,
): string[] {
  const { mixedUp, similar } = easilyConfused(sign, pool, answers);
  const inGroup = pool.filter(({ category }) => category === sign.category);
  const elsewhere = pool.filter(({ category }) => category !== sign.category);
  const byWeight = [
    ...mixedUp,
    ...shuffled(similar, random),
    ...shuffled(inGroup, random).map(({ id }) => id),
    ...shuffled(elsewhere, random).map(({ id }) => id),
  ];
  const nameOf = new Map(pool.map(({ id, name }) => [id, name]));
  const names = new Set<string | undefined>([sign.name]);
  const chosen: string[] = [];
  for (const id of byWeight) {
    const name = nameOf.get(id);
    if (names.has(name)) continue;
    names.add(name);
    chosen.push(id);
    if (chosen.length === signChoiceCount - 1) return chosen;
  }
  throw new Error(
    `Road sign practice needs at least ${String(signChoiceCount)} signs with different names.`,
  );
}

/** How many other signs come before a missed sign comes back in its round. */
const signsBeforeReturn = 3;

/**
 * What is left of a round after a wrong answer: the missed sign comes back
 * after three other signs, or last when fewer are left, with the same choices
 * in a new order (SWR-APP-275).
 */
export function askAgain(
  left: readonly SignQuestion[],
  missed: SignQuestion,
  random: Random,
): SignQuestion[] {
  const again = { ...missed, choiceIds: shuffled(missed.choiceIds, random) };
  return [...left.slice(0, signsBeforeReturn), again, ...left.slice(signsBeforeReturn)];
}

/**
 * The signs in the order of the package's groups, and within a group in the
 * order of their codes, where A2 comes before A10. When the codes of a group
 * begin with different letters, those of its typical sign come first
 * (SWR-CMS-066), such as the traffic signals before the signs of the police.
 */
export function inSignOrder<Sign extends { id: string; category: string; code: string }>(
  signs: readonly Sign[],
  categories: readonly { id: string; sign?: string | undefined }[],
): Sign[] {
  return categories.flatMap((category) => {
    const typical = signs.find(({ id }) => id === category.sign);
    const first = typical === undefined ? undefined : codeParts(typical.code).letters;
    return signs
      .filter((sign) => sign.category === category.id)
      .sort((a, b) => compareCodes(a.code, b.code, first));
  });
}

/** Compares two codes such as A9 and A10 by their letters, then their numbers, and then what follows. */
function compareCodes(a: string, b: string, firstLetters: string | undefined): number {
  const [one, two] = [codeParts(a), codeParts(b)];
  if (one.letters !== two.letters) {
    if (one.letters === firstLetters) return -1;
    if (two.letters === firstLetters) return 1;
    return one.letters < two.letters ? -1 : 1;
  }
  if (one.number !== two.number) return one.number - two.number;
  if (one.rest === two.rest) return 0;
  return one.rest < two.rest ? -1 : 1;
}

function codeParts(code: string): { letters: string; number: number; rest: string } {
  const [, letters = code, digits = '', rest = ''] = /^(\D*)(\d*)(.*)$/.exec(code) ?? [];
  return { letters, number: Number(digits), rest };
}
