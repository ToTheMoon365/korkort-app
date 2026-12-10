// The core of the AI gateway (ADR-005). It reaches storage and the model only
// through the interfaces in gateway.ts, so the API and the evaluation runner
// can run it with their own.
export {
  coachErrors,
  coachEventSchema,
  coachQuestionSchema,
  type CoachError,
  type CoachEvent,
  type CoachQuestion,
} from './protocol.ts';
export { removeContactDetails, removedDetail } from './privacy.ts';
export {
  checkCoachQuestion,
  maxQuestionLength,
  type QuestionCheck,
  type QuestionProblem,
} from './question.ts';
