import { moveExamTime } from '../exam/examTime';
import { learnerAnswers } from '../newLearner/answers';
import { movePlan } from '../plan/keptPlan';

/**
 * Lets the learner's own answers and choices on the phone go with the account
 * from one address to another, after a change of address (SWR-APP-088). An
 * account that signs in on a phone also takes over those that a learner gave
 * without an account, whose address is empty, as it takes over their study
 * (SWR-APP-097). Otherwise the sync would take them for another learner's,
 * and never send what changes from then on (SWR-APP-154).
 */
export function moveLearner(from: string, to: string): void {
  movePlan(from, to);
  moveExamTime(from, to);
  learnerAnswers.move(from, to);
}
