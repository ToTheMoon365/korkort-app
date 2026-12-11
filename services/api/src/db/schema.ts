// The API's tables. The first four are the ones that Better Auth expects,
// with its field names and our snake_case column names. The rest are ours.
import {
  boolean,
  date,
  index,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';

const time = (name: string) => timestamp(name, { withTimezone: true });

export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  emailVerified: boolean('email_verified').notNull().default(false),
  image: text('image'),
  createdAt: time('created_at').notNull(),
  updatedAt: time('updated_at').notNull(),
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

/** Access to a package (SWR-API-013). */
export const entitlements = pgTable(
  'entitlements',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    package: text('package').notNull(),
    /** Where the access comes from. In the pilot, always an invitation. */
    source: text('source', { enum: ['invitation'] }).notNull(),
    invitationId: uuid('invitation_id').references(() => invitations.id),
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
    index('entitlements_by_user').on(table.userId),
  ],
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
