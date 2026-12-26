// The learner's local store on the device (WP-006): the installed content
// release of each package, the answer events, the exam simulations (WP-008)
// and the study time (WP-140), in SQLite.
export {
  answerEvents,
  recordAnswer,
  sessionAnswers,
  type NewAnswer,
  type StoredAnswer,
} from './answers.ts';
export {
  checksBegun,
  latestChecks,
  recordCheckAnswer,
  type NewCheckAnswer,
  type StoredCheckAnswer,
} from './checks.ts';
export {
  installedPackages,
  installedRelease,
  installRelease,
  lessonOf,
  momentsWithLessons,
  publishedMoments,
  publishedQuestions,
  publishedRoadSigns,
  publishedSituations,
  publishedTheorySections,
  storedQuestion,
  type InstalledRelease,
  type StoredLesson,
  type StoredMoment,
  type StoredQuestion,
  type StoredRoadSign,
  type StoredSituation,
  type StoredTheorySection,
} from './content.ts';
export type { Database, SqlValue } from './database.ts';
export {
  answerExamQuestion,
  endExamWithoutResult,
  examOutcome,
  markExamQuestion,
  ongoingExam,
  questionOutcomes,
  startExam,
  storedExam,
  submitExam,
  lastSubmission,
  submittedExamIds,
  submittedExams,
  type AreaOutcome,
  type ExamOutcome,
  type NewExam,
  type QuestionOutcome,
  type StoredExam,
  type SubmittedExam,
} from './exams.ts';
export { uuidV7 } from './ids.ts';
export { migrate, schemaVersion } from './migrations.ts';
export {
  coachConversations,
  coachExchanges,
  saveCoachExchange,
  type CoachConversation,
  type CoachExchange,
} from './coach.ts';
export { isSaved, savedQuestionIds, toggleSaved } from './saved.ts';
export {
  recordSignAnswer,
  signAnswers,
  type NewSignAnswer,
  type StoredSignAnswer,
} from './signs.ts';
export {
  queueReport,
  sendWaitingReports,
  waitingReports,
  type Delivery,
  type ErrorReport,
  type OfficialResult,
  type OutboxReport,
  type WaitingReport,
} from './outbox.ts';
export {
  breakMs,
  dismissUnrepliedSurveys,
  giveStopReason,
  lastUse,
  markSurveyShown,
  maxFreeTextLength,
  noteUse,
  replyToSurvey,
  stopReasonOptions,
  surveyToShow,
  type DeviceSurvey,
  type StopReason,
  type StopReasonOption,
  type SurveyAnswer,
  type SurveyQuestion,
  type SurveyReply,
} from './surveys.ts';
export {
  addStudyTime,
  studiedActivities,
  studyMinutesByDay,
  studyTimeByDay,
  type NewStudyTime,
  type StudiedActivity,
  type StudyTime,
} from './study-time.ts';
export {
  maxMessageLength,
  maxStackLength,
  reportCrash,
  startAppSession,
  withoutPersonalData,
  type AppSessionReport,
  type CrashReport,
  type DeviceInfo,
} from './telemetry.ts';
export { devicePurchases, takePurchases, type DevicePurchase } from './purchases.ts';
export {
  deviceEntitlements,
  endedAccess,
  httpConnection,
  maxEventsPerRequest,
  syncCursor,
  syncWithApi,
  unconfirmedEvents,
  type DeviceEntitlement,
  type EndedAccess,
  type Fetch,
  type FetchResponse,
  type SettingsPort,
  type SettingsSnapshot,
  type SyncConnection,
  type SyncOutcome,
  type SyncRequestBody,
  type SyncResponseBody,
  type UploadedAnswer,
} from './sync.ts';
