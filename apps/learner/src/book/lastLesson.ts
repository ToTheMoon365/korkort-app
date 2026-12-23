import { learnerStorage } from '../store/learnerStorage';

/** The key of the lesson that the learner opened last in a package. */
const keyOf = (pkg: string): string => `bookLastLesson:${pkg}`;

/**
 * The moment whose lesson the learner opened last in the package, which
 * Boken shows on top until the learner has understood it (S39). It stays on
 * the device (PD-028).
 */
export function lastLesson(pkg: string): string | undefined {
  return learnerStorage.getItemSync(keyOf(pkg)) ?? undefined;
}

/** Remembers that the learner opened the lesson of the moment. */
export function rememberLesson(pkg: string, moment: string): void {
  learnerStorage.setItemSync(keyOf(pkg), moment);
}
