// The backend (ADR-003). WP-010 adds sign-in with email codes for invited
// testers, their entitlements and device sessions, and the admin functions
// that invite testers and end their access. WP-023 adds the error reports
// and official results that learners send, and their handling in the admin.
// WP-020 adds the coach: its route, storage, Bedrock adapter, cap warning,
// retention and admin functions. WP-034 adds the app's session starts and
// crash reports, the share of sessions without a crash, and the daily
// product metrics. WP-035 adds the surveys and the reasons for stopping.
// WP-012 adds the update server of the app (ADR-010). WP-028 adds the price
// table, the orders and their payments with Mollie in test mode. WP-086 adds
// the content releases, the free tier without sign-in and the answers made
// without an account.
export { createApp, type AppOptions } from './app.ts';
export { createAuth, sessionDays, signInCodes, type Auth, type AuthOptions } from './auth.ts';
export { bedrockModel, bedrockRegion, type BedrockOptions } from './bedrock.ts';
export type { Catalogue } from './catalogue.ts';
export {
  coachCostTotal,
  conversationRetentionDays,
  deleteOldConversations,
  deleteOldQuestionCounts,
  earlierTurnsSent,
  maxDailyLimit,
  maxMonthlyCap,
  warningShare,
  type CoachCostView,
  type CoachOptions,
} from './coach.ts';
export { codesPerHour } from './codes.ts';
export {
  contentReleases,
  readReleases,
  type ContentReleases,
  type FreeTierContent,
} from './content.ts';
export { addDays, mondayOf, startOfSwedishDay } from './days.ts';
export type { Database } from './db/database.ts';
export * as schema from './db/schema.ts';
export type { EntitlementView, ValidEntitlement } from './entitlements.ts';
export {
  invitationValidDays,
  pilotPackage,
  swedishDate,
  type InvitationView,
} from './invitations.ts';
export {
  parseManifest,
  type PublishRefusal,
  type UpdateManifest,
  type UpdateSummary,
} from './updates.ts';
export { jsonLogger, type LogEntry, type Logger, type LogLevel, type LogValue } from './log.ts';
export type { Email, Mailer } from './mail.ts';
export {
  daysToCount,
  dailyMetricsBetween,
  paidSources,
  previousSwedishDay,
  storeDailyMetrics,
  type DailyMetricsView,
  type MetricsPeriod,
} from './metrics.ts';
export { mollie, mollieApiUrl, type Fetch, type PaymentStatus } from './mollie.ts';
export type { OrderView, PaymentOptions } from './orders.ts';
export type { PriceView } from './prices.ts';
export { addStaff } from './staff.ts';
export { editorStates, maxCommentLength, resolutionDays, type ErrorReportView } from './reports.ts';
export {
  maxFreeTextLength,
  maxSurveyQuestions,
  type QuestionResult,
  type StopReasonSummary,
  type SurveyForApp,
  type SurveyResults,
  type SurveySummary,
} from './surveys.ts';
export {
  maxEventsPerSync,
  type ProfileValues,
  type SettingValues,
  type SyncedAnswerEvent,
  type SyncRequest,
  type SyncResponse,
} from './sync.ts';
export {
  crashFreeWeek,
  crashReportDays,
  deleteOldCrashReports,
  type CrashFreeWeek,
} from './telemetry.ts';
