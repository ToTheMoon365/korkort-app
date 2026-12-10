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
export {
  answerReader,
  type AnswerPart,
  type AnswerReader,
  type DroppedCitation,
  type TokenUsage,
} from './answer.ts';
export {
  callCost,
  capReached,
  pilotMonthlyCap,
  pilotPrices,
  type PriceTable,
  type TokenPrices,
} from './cost.ts';
export {
  askCoach,
  modelTimeoutMs,
  type Coach,
  type CoachInput,
  type CoachLimits,
  type CoachLogEntry,
  type CoachModel,
  type CoachOutcome,
  type CoachStore,
} from './gateway.ts';
export { grounding, type CoachDocument, type DocumentSource, type Grounding } from './grounding.ts';
export { coachInstructions } from './instructions.ts';
export { defaultDailyLimit, questionsLeft, swedishDay, swedishMonth } from './limits.ts';
export { removeContactDetails, removedDetail } from './privacy.ts';
export {
  checkCoachQuestion,
  maxQuestionLength,
  type QuestionCheck,
  type QuestionProblem,
} from './question.ts';
export {
  modelRequest,
  pilotModel,
  type CoachTurn,
  type ModelRequest,
  type ModelSettings,
} from './request.ts';
