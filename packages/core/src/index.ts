// The shared domain core (ADR-001, principle 7): pure TypeScript without user
// interface or platform code, so that the app and the tests run the same logic.
export { questionRecords, type AnswerEvent, type QuestionRecord } from './answers.ts';
export {
  assembleExam,
  examShortfalls,
  scoreExam,
  type AssembledExam,
  type ExamFormat,
  type ExamKey,
  type ExamPaper,
  type ExamQuestion,
  type ExamResult,
  type ExamShortfall,
} from './exam.ts';
export {
  adaptiveGroups,
  defaultMasteryThreshold,
  mistakes,
  nextAdaptiveQuestion,
  type AdaptiveGroups,
  type AdaptiveRequest,
} from './practice.ts';
export {
  areaProgress,
  estimateLikelyScore,
  estimateReadiness,
  passProbability,
  readinessData,
  readinessMinimumAnswered,
  readinessMinimumPerArea,
  type AreaProgress,
  type AreaReadiness,
  type LikelyScore,
  type ProgressRequest,
  type Readiness,
  type ReadinessData,
  type ReadinessRequest,
} from './progress.ts';
export { freeMomentCount, freeMoments, momentState, type MomentState } from './moments.ts';
export { seededRandom, type Random } from './random.ts';
export {
  signChoiceCount,
  signPractice,
  type PracticeSign,
  type SignPracticeItem,
} from './signs.ts';
