// The questions a day that the learner has for the coach (D-178,
// SWR-APP-229): fewer in the free version than with access to the package.
import { mayStudy, type Access } from '../access/access';

/** The coach questions a day of an account without access to the package. */
export const freeQuestions = 3;
/** The coach questions a day of an account with access to the package. */
export const paidQuestions = 20;

/** How many questions a day the learner has for the coach, by their access to the package. */
export function questionsADay(access: Access): number {
  return mayStudy(access) ? paidQuestions : freeQuestions;
}
