import { shuffled, type Random } from './random.ts';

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
