// The API's tables. The first four are the ones that Better Auth expects,
// with its field names and our snake_case column names. The rest are ours.
import { sql } from 'drizzle-orm';
import {
  bigint,
  boolean,
  check,
  customType,
  date,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgSequence,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';

const time = (name: string) => timestamp(name, { withTimezone: true });

/** The bytes of a file. */
const bytes = customType<{ data: Uint8Array; driverData: Uint8Array }>({
  dataType: () => 'bytea',
});

export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  emailVerified: boolean('email_verified').notNull().default(false),
  image: text('image'),
  createdAt: time('created_at').notNull(),
  updatedAt: time('updated_at').notNull(),
  /**
   * The random ID with which error reports name the account, instead of its
   * ID (PD-012, SWR-API-001). Better Auth leaves it to the database.
   */
  analyticsId: uuid('analytics_id').notNull().unique().defaultRandom(),
});

/** A device session (SWR-API-014). The API keeps no IP address or user agent in it. */
export const sessions = pgTable(
  'sessions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    expiresAt: time('expires_at').notNull(),
    token: text('token').notNull().unique(),
    createdAt: time('created_at').notNull(),
    updatedAt: time('updated_at').notNull(),
    ipAddress: text('ip_address'),
    userAgent: text('user_agent'),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
  },
  (table) => [index('sessions_by_user').on(table.userId)],
);

export const accounts = pgTable(
  'accounts',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    accountId: text('account_id').notNull(),
    providerId: text('provider_id').notNull(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    accessToken: text('access_token'),
    refreshToken: text('refresh_token'),
    idToken: text('id_token'),
    accessTokenExpiresAt: time('access_token_expires_at'),
    refreshTokenExpiresAt: time('refresh_token_expires_at'),
    scope: text('scope'),
    password: text('password'),
    createdAt: time('created_at').notNull(),
    updatedAt: time('updated_at').notNull(),
  },
  (table) => [index('accounts_by_user').on(table.userId)],
);

/** Sign-in codes while they are valid, stored hashed. */
export const verifications = pgTable(
  'verifications',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    identifier: text('identifier').notNull(),
    value: text('value').notNull(),
    expiresAt: time('expires_at').notNull(),
    createdAt: time('created_at').notNull(),
    updatedAt: time('updated_at').notNull(),
  },
  (table) => [index('verifications_by_identifier').on(table.identifier)],
);

/** An invitation to the pilot from the business owner (SWR-API-012, SWR-ADM-007). */
export const invitations = pgTable(
  'invitations',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    /** In lowercase, as Better Auth stores the users' addresses. */
    email: text('email').notNull(),
    sentAt: time('sent_at').notNull(),
    /** The last day of the pilot access that the invitation gives, in Swedish time. */
    accessEndsOn: date('access_ends_on').notNull(),
    /** When an account used the invitation. */
    usedAt: time('used_at'),
    userId: uuid('user_id').references(() => users.id, { onDelete: 'set null' }),
  },
  (table) => [index('invitations_by_email').on(table.email)],
);

/** The sources of access (SWR-API-041). */
export const entitlementSources = [
  'invitation',
  'web-purchase',
  'store-purchase',
  'guardian-purchase',
  'school-licence',
  'gift-code',
  'free-access-code',
] as const;

/** Access to a package (SWR-API-013). */
export const entitlements = pgTable(
  'entitlements',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    package: text('package').notNull(),
    /** Where the access comes from (SWR-API-041). */
    source: text('source', { enum: entitlementSources }).notNull(),
    invitationId: uuid('invitation_id').references(() => invitations.id),
    /** The order whose payment gave the access (SWR-API-036). */
    orderId: uuid('order_id').references(() => orders.id),
    /** When the access starts: for a purchase, the time of payment (SWR-API-037). */
    startsAt: time('starts_at').notNull(),
    /** The last day of the access, in Swedish time. */
    endsOn: date('ends_on').notNull(),
    /**
     * When the business owner ended the access before its end date
     * (SWR-API-103). The access then ends at this time, not at the end of
     * `endsOn`, and the account and its answers stay.
     */
    endedAt: time('ended_at'),
    createdAt: time('created_at').notNull(),
  },
  (table) => [
    uniqueIndex('entitlements_by_invitation').on(table.invitationId),
    // One entitlement per package of a paid order, however often the payment is confirmed.
    uniqueIndex('entitlements_by_order').on(table.orderId, table.package),
    index('entitlements_by_user').on(table.userId),
  ],
);

/**
 * The price table (SWR-API-033): the price of each package and of each
 * country's bundle for each access period, which the business owner sets
 * (SWR-ADM-016). Orders take their amount only from it (SWR-API-034).
 */
export const prices = pgTable(
  'prices',
  {
    /** A package ID, such as se-b, or a country's bundle, such as se-bundle. */
    product: text('product').notNull(),
    /** The access period in months: 1, 3 or 12 (D-203). */
    months: integer('months').notNull(),
    /** The price with VAT, in the currency's minor unit, such as öre. */
    amount: integer('amount').notNull(),
    currency: text('currency').notNull(),
    changedAt: time('changed_at').notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.product, table.months] }),
    check('prices_months', sql`${table.months} IN (1, 3, 12)`),
    check('prices_amount', sql`${table.amount} > 0`),
  ],
);

/** The states of a payment at Mollie, which an order follows. */
export const paymentStatuses = [
  'open',
  'pending',
  'authorized',
  'paid',
  'canceled',
  'expired',
  'failed',
] as const;

/**
 * An order and its payment (ADR-007, section 2). The order keeps the price
 * and the packages that the buyer saw, and the API grants the access only
 * when Mollie confirms the payment (SWR-API-035).
 */
export const orders = pgTable(
  'orders',
  {
    id: uuid('id').primaryKey(),
    /** The buyer's account, until the account is deleted. */
    userId: uuid('user_id').references(() => users.id, { onDelete: 'set null' }),
    product: text('product').notNull(),
    /** The packages that the payment gives access to: one, or each package of a bundle. */
    packages: text('packages').array().notNull(),
    months: integer('months').notNull(),
    /** The price with VAT from the price table, in the currency's minor unit. */
    amount: integer('amount').notNull(),
    /** The VAT in the price, in the currency's minor unit. */
    vat: integer('vat').notNull(),
    currency: text('currency').notNull(),
    status: text('status', { enum: paymentStatuses }).notNull(),
    /** Mollie's payment ID, such as tr_5B8cwPMGnU. */
    paymentId: text('payment_id').unique(),
    /** Whether the payment was made with Mollie's test key, so that no money moved. */
    mode: text('mode', { enum: ['test', 'live'] }).notNull(),
    createdAt: time('created_at').notNull(),
    paidAt: time('paid_at'),
  },
  (table) => [index('orders_by_user').on(table.userId)],
);

/**
 * The short-lived tokens with which the app opens the web checkout for the
 * signed-in account in the pilot (SWR-APP-099, SWR-WEB-002). The API keeps
 * only a hash of each token.
 */
export const checkoutTokens = pgTable(
  'checkout_tokens',
  {
    /** The SHA-256 of the token in hexadecimal. */
    tokenHash: text('token_hash').primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    createdAt: time('created_at').notNull(),
    expiresAt: time('expires_at').notNull(),
  },
  (table) => [index('checkout_tokens_by_user').on(table.userId)],
);

/**
 * The accounts of the business owner and the staff, who may use the admin
 * functions (SYS-149). Their two-factor authentication follows with
 * SWR-API-088.
 */
export const staff = pgTable('staff', {
  userId: uuid('user_id')
    .primaryKey()
    .references(() => users.id, { onDelete: 'cascade' }),
  addedAt: time('added_at').notNull(),
});

/** The sign-in code requests of the last hour, for the limit per address (SWR-API-011). */
export const signInCodeRequests = pgTable(
  'sign_in_code_requests',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    email: text('email').notNull(),
    requestedAt: time('requested_at').notNull(),
  },
  (table) => [index('sign_in_code_requests_by_email').on(table.email, table.requestedAt)],
);

/** The categories of an error report, which the app offers as a fixed list (SWR-APP-053). */
export const errorReportCategories = [
  'wrong-answer',
  'explanation',
  'translation',
  'image',
  'other',
] as const;

/** The states of an error report (SWR-API-002). A report starts as new. */
export const errorReportStates = ['new', 'accepted', 'rejected', 'fixed'] as const;

/** An error report from a learner (SWR-API-001). It names the account only by its analytics ID. */
export const errorReports = pgTable(
  'error_reports',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    questionId: text('question_id').notNull(),
    contentVersion: integer('content_version').notNull(),
    contentLanguage: text('content_language', { enum: ['sv', 'en', 'ar', 'so'] }).notNull(),
    category: text('category', { enum: errorReportCategories }).notNull(),
    /** Up to 500 characters, and empty when the learner wrote none. */
    comment: text('comment').notNull(),
    /**
     * The account's analytics ID. Deleting the account sets it to null, and a
     * trigger in the migration then empties the comment too, so the rest of
     * the report stays as part of the content's history (PD-015).
     */
    analyticsId: uuid('analytics_id').references(() => users.analyticsId, { onDelete: 'set null' }),
    reportedAt: time('reported_at').notNull(),
    state: text('state', { enum: errorReportStates }).notNull().default('new'),
  },
  (table) => [index('error_reports_by_time').on(table.reportedAt)],
);

/** Every change of state of an error report, with its time (SWR-API-002). */
export const errorReportChanges = pgTable(
  'error_report_changes',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    reportId: uuid('report_id')
      .notNull()
      .references(() => errorReports.id, { onDelete: 'cascade' }),
    state: text('state', { enum: errorReportStates }).notNull(),
    changedAt: time('changed_at').notNull(),
  },
  (table) => [index('error_report_changes_by_report').on(table.reportId, table.changedAt)],
);

/** A learner's report of an official theory test result (SWR-API-004). */
export const officialResults = pgTable(
  'official_results',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    testDate: date('test_date').notNull(),
    licenceCategory: text('licence_category').notNull(),
    attempt: integer('attempt').notNull(),
    passed: boolean('passed').notNull(),
    /** The readiness estimate on the test date in percent, or null when the app had none yet. */
    readiness: integer('readiness'),
    reportedAt: time('reported_at').notNull(),
  },
  (table) => [index('official_results_by_user').on(table.userId)],
);

/**
 * The order in which the API takes the changes of every account: answer
 * events, settings and the answers of the first questions. A device's sync
 * asks for the changes after the last one it has (SWR-API-065).
 */
export const syncChanges = pgSequence('sync_changes');

const nextChange = () => sql`nextval('sync_changes')`;

/**
 * An answer event that a device uploaded, stored once by the ID that the
 * device made (SWR-API-006), with the content version of the question
 * (SWR-API-064).
 */
export const answerEvents = pgTable(
  'answer_events',
  {
    id: uuid('id').primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    package: text('package').notNull(),
    questionId: text('question_id').notNull(),
    questionVersion: integer('question_version').notNull(),
    release: integer('release').notNull(),
    answer: text('answer').notNull(),
    correct: boolean('correct').notNull(),
    sessionId: text('session_id').notNull(),
    /** When the learner answered, in milliseconds since 1970, as the device recorded it. */
    answeredAt: bigint('answered_at', { mode: 'number' }).notNull(),
    change: bigint('change', { mode: 'number' }).notNull().default(nextChange()),
  },
  (table) => [index('answer_events_by_user_and_change').on(table.userId, table.change)],
);

/** The learner's settings (SWR-API-068). The newest change wins. */
export const settings = pgTable('settings', {
  userId: uuid('user_id')
    .primaryKey()
    .references(() => users.id, { onDelete: 'cascade' }),
  values: jsonb('values').notNull(),
  /** When the device changed them, in milliseconds since 1970. */
  changedAt: bigint('changed_at', { mode: 'number' }).notNull(),
  change: bigint('change', { mode: 'number' }).notNull().default(nextChange()),
});

/**
 * The answers of a new learner's first questions (S31): the chosen name, the
 * picture, the licence package, the level and the planned test date
 * (SWR-API-106, D-140). They are personal data, deleted with the account.
 * The newest change wins, as for the settings.
 */
export const profiles = pgTable('profiles', {
  userId: uuid('user_id')
    .primaryKey()
    .references(() => users.id, { onDelete: 'cascade' }),
  values: jsonb('values').notNull(),
  /** When the device changed them, in milliseconds since 1970. */
  changedAt: bigint('changed_at', { mode: 'number' }).notNull(),
  change: bigint('change', { mode: 'number' }).notNull().default(nextChange()),
});

/**
 * The business owner's settings of the coach (SWR-ADM-001, SWR-ADM-002), in
 * one row. Without it, the defaults of the coach core apply.
 */
export const coachSettings = pgTable(
  'coach_settings',
  {
    id: integer('id').primaryKey().default(1),
    /** Questions per learner and Swedish calendar day (SWR-AI-009). */
    dailyLimit: integer('daily_limit').notNull(),
    /** The monthly cap in US dollars before VAT (SWR-AI-012). */
    monthlyCap: doublePrecision('monthly_cap').notNull(),
    changedAt: time('changed_at').notNull(),
  },
  (table) => [check('coach_settings_one_row', sql`${table.id} = 1`)],
);

/** The coach questions that a learner asked on a Swedish calendar day (SWR-AI-009). */
export const coachQuestionCounts = pgTable(
  'coach_question_counts',
  {
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    day: date('day', { mode: 'string' }).notNull(),
    count: integer('count').notNull(),
  },
  (table) => [primaryKey({ columns: [table.userId, table.day] })],
);

/**
 * The AI cost of a Swedish calendar month in US dollars before VAT
 * (SWR-AI-011), and when the business owner was warned that it reached 80%
 * of the cap (SWR-AI-014).
 */
export const coachMonths = pgTable('coach_months', {
  /** Such as 2027-03. */
  month: text('month').primaryKey(),
  cost: doublePrecision('cost').notNull(),
  warnedAt: time('warned_at'),
});

/**
 * A learner's conversation with the coach about one practice question. It is
 * deleted with its turns 90 days after its last message (SWR-AI-024).
 */
export const coachConversations = pgTable(
  'coach_conversations',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    package: text('package').notNull(),
    questionId: text('question_id').notNull(),
    lastMessageAt: time('last_message_at').notNull(),
  },
  (table) => [
    uniqueIndex('coach_conversations_by_question').on(
      table.userId,
      table.package,
      table.questionId,
    ),
    index('coach_conversations_by_last_message').on(table.lastMessageAt),
  ],
);

/**
 * A question of the learner, without contact details (SWR-AI-023), and the
 * coach's answer.
 */
export const coachTurns = pgTable(
  'coach_turns',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    conversationId: uuid('conversation_id')
      .notNull()
      .references(() => coachConversations.id, { onDelete: 'cascade' }),
    question: text('question').notNull(),
    answer: text('answer').notNull(),
    askedAt: time('asked_at').notNull(),
  },
  (table) => [index('coach_turns_by_conversation').on(table.conversationId, table.askedAt)],
);

/** The platforms that the app reports. */
export const appPlatforms = ['android', 'ios'] as const;

/**
 * The start of an app session (SWR-APP-131): the app was started, or it came
 * back to the foreground after 30 minutes or more. It names the account only
 * by its analytics ID, which deleting the account sets to null (PD-013).
 */
export const appSessions = pgTable(
  'app_sessions',
  {
    /** The ID that the device gave the session, a UUID version 7. */
    id: uuid('id').primaryKey(),
    analyticsId: uuid('analytics_id').references(() => users.analyticsId, { onDelete: 'set null' }),
    startedAt: time('started_at').notNull(),
    appVersion: text('app_version').notNull(),
    platform: text('platform', { enum: appPlatforms }).notNull(),
    osVersion: text('os_version').notNull(),
  },
  (table) => [index('app_sessions_by_start').on(table.startedAt)],
);

/**
 * A crash or an unhandled error in the app (SWR-APP-132), with no personal
 * data (SWR-APP-133). It names only its app session, and it is deleted after
 * 90 days (PD-014).
 */
export const crashReports = pgTable(
  'crash_reports',
  {
    /** The ID that the device gave the report, a UUID version 7. */
    id: uuid('id').primaryKey(),
    sessionId: uuid('session_id').notNull(),
    occurredAt: time('occurred_at').notNull(),
    /** Whether the error ended the app, which makes its session one with a crash (SWR-API-075). */
    fatal: boolean('fatal').notNull(),
    appVersion: text('app_version').notNull(),
    platform: text('platform', { enum: appPlatforms }).notNull(),
    osVersion: text('os_version').notNull(),
    errorName: text('error_name').notNull(),
    message: text('message').notNull(),
    stack: text('stack').notNull(),
  },
  (table) => [
    index('crash_reports_by_time').on(table.occurredAt),
    index('crash_reports_by_session').on(table.sessionId),
  ],
);

/**
 * The product metrics of a day in Swedish time (SWR-API-069), which the
 * daily job counts after the day has ended. The table holds counts only,
 * never an account or an analytics ID (SWR-API-070).
 */
export const dailyMetrics = pgTable('daily_metrics', {
  /** The day in Swedish time. */
  day: date('day').primaryKey(),
  newAccounts: integer('new_accounts').notNull(),
  dailyActive: integer('daily_active').notNull(),
  weeklyActive: integer('weekly_active').notNull(),
  monthlyActive: integer('monthly_active').notNull(),
  /** The daily active accounts without access to any package at the end of the day. */
  activeFree: integer('active_free').notNull(),
  purchases: integer('purchases').notNull(),
  /** The accounts with paid access at the end of the day. */
  paying: integer('paying').notNull(),
  /** The free-tier accounts created 30 days before the day (D-041). */
  cohort: integer('cohort').notNull(),
  /** The accounts of the cohort that bought within 30 days of their creation. */
  converted: integer('converted').notNull(),
  computedAt: time('computed_at').notNull(),
});

/** A question of a survey, as the business owner writes it (SWR-ADM-013). */
export type SurveyQuestion =
  | {
      kind: 'single-choice';
      text: string;
      options: string[];
      /**
       * The options that mean that the learner would pay for the app, when
       * the pilot exit report counts the question (D-040).
       */
      wouldPay?: number[];
    }
  | {
      kind: 'rating';
      text: string;
      /** Whether the pilot exit report averages the question as the rating of the app (D-040). */
      appRating?: boolean;
    }
  | { kind: 'free-text'; text: string };

/**
 * The answer to each question of a survey, in the order of the questions:
 * the number of the chosen option, the rating from 1 to 5, the free text,
 * or null for a question that the learner left out.
 */
export type SurveyAnswers = (number | string | null)[];

/**
 * A survey that the app shows to a group of learners until it ends
 * (SWR-ADM-013, SWR-API-072). The group is the accounts opened in a period,
 * or every account.
 */
export const surveys = pgTable('surveys', {
  id: uuid('id').primaryKey().defaultRandom(),
  /** The name in the admin, which learners never see. */
  name: text('name').notNull(),
  questions: jsonb('questions').$type<SurveyQuestion[]>().notNull(),
  /** The first day in Swedish time when the accounts of the group were opened, or null for no limit. */
  accountsOpenedFrom: date('accounts_opened_from'),
  /** The last day in Swedish time when the accounts of the group were opened, or null for no limit. */
  accountsOpenedTo: date('accounts_opened_to'),
  /** The last day in Swedish time when the app shows the survey. */
  endsOn: date('ends_on').notNull(),
  createdAt: time('created_at').notNull(),
  /** When the business owner closed the survey before its last day. */
  closedAt: time('closed_at'),
});

/**
 * An account's answers to a survey, or its dismissal of it, named only by
 * the analytics ID (SWR-API-073, PD-016). When the account is deleted, a
 * trigger in the migration empties the free texts, and the rest is
 * anonymous.
 */
export const surveyReplies = pgTable(
  'survey_replies',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    surveyId: uuid('survey_id')
      .notNull()
      .references(() => surveys.id, { onDelete: 'cascade' }),
    analyticsId: uuid('analytics_id').references(() => users.analyticsId, {
      onDelete: 'set null',
    }),
    /** The answers, or null when the learner dismissed the survey. */
    answers: jsonb('answers').$type<SurveyAnswers>(),
    repliedAt: time('replied_at').notNull(),
  },
  (table) => [uniqueIndex('survey_replies_once').on(table.surveyId, table.analyticsId)],
);

/** When a learner gives the reasons for stopping (SYS-121). */
export const stopOccasions = ['break', 'deletion'] as const;

/**
 * The reasons for stopping that a learner can choose (SWR-APP-121), as
 * proposed in screen S23 of the UX specification for the PO to confirm.
 */
export const stopReasonOptions = [
  'passed-the-test',
  'took-a-break',
  'did-not-help',
  'other-app-or-book',
  'something-else',
] as const;

/**
 * The reasons for stopping that a learner gave, named only by the
 * analytics ID (SWR-API-074, PD-016). When the account is deleted, a
 * trigger in the migration empties the free text.
 */
export const stopReasons = pgTable(
  'stop_reasons',
  {
    /** The ID that the device gave the answer, a UUID version 7. */
    id: uuid('id').primaryKey(),
    analyticsId: uuid('analytics_id').references(() => users.analyticsId, {
      onDelete: 'set null',
    }),
    occasion: text('occasion', { enum: stopOccasions }).notNull(),
    reasons: jsonb('reasons').$type<(typeof stopReasonOptions)[number][]>().notNull(),
    /** The learner's own words, at most 500 characters, or empty. */
    text: text('text').notNull(),
    givenAt: time('given_at').notNull(),
  },
  (table) => [index('stop_reasons_by_time').on(table.givenAt)],
);

/** The platforms that get app updates (ADR-010). */
export const updatePlatforms = ['android', 'ios'] as const;

/**
 * An update of the app over the air (SWR-API-099, ADR-010): its manifest
 * exactly as the publish command signed it, the signature, and the schema
 * version of the local store that its code needs (SWR-API-101).
 */
export const appUpdates = pgTable(
  'app_updates',
  {
    /** The ID in the manifest, a UUID. */
    id: uuid('id').primaryKey(),
    runtimeVersion: text('runtime_version').notNull(),
    platform: text('platform', { enum: updatePlatforms }).notNull(),
    /** The manifest as JSON text, byte for byte as it was signed. */
    manifest: text('manifest').notNull(),
    /** The value of the manifest's expo-signature header (SWR-API-100). */
    signature: text('signature').notNull(),
    storeSchema: integer('store_schema').notNull(),
    /** The update whose files this one serves again, when it rolls back to it. */
    rollbackOf: uuid('rollback_of'),
    /** The creation time in the manifest, which orders the updates. */
    createdAt: time('created_at').notNull(),
    /** How many requests got the update, counted without any ID of the device (PD-023). */
    requests: integer('requests').notNull().default(0),
  },
  (table) => [
    index('app_updates_latest').on(table.runtimeVersion, table.platform, table.createdAt),
  ],
);

/** A file of the app's updates, stored once by the SHA-256 of its bytes (ADR-010). */
export const appUpdateAssets = pgTable('app_update_assets', {
  /** The SHA-256 of the bytes in hexadecimal, which is also the asset's key in the manifests. */
  key: text('key').primaryKey(),
  contentType: text('content_type').notNull(),
  content: bytes('content').notNull(),
});
