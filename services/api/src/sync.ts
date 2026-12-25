// The sync between the learner's devices and the API (WP-025). A device
// uploads its new answer events, changed settings and changed answers of the
// first questions, and gets back what changed on the account since its
// previous sync, with the valid entitlements (SWR-API-006, SWR-API-007,
// SWR-API-064 to SWR-API-066, SWR-API-068, SWR-API-106), the account's
// purchases (SWR-API-110) and a survey for the learner (SWR-API-072). A sync
// without a cursor is a restore: it returns everything. The first sync after
// sign-in also brings the answers that the device made without an account, of
// which only those to free-tier questions join the account (SWR-API-063,
// SWR-API-105).
import { and, asc, eq, gt, sql } from 'drizzle-orm';
import { z } from 'zod';

import { isFreeQuestion, type ContentReleases } from './content.ts';
import type { Database } from './db/database.ts';
import { answerEvents, profiles, settings } from './db/schema.ts';
import { validEntitlements, type ValidEntitlement } from './entitlements.ts';
import { purchasesOf, type SyncedPurchase } from './purchases.ts';
import { surveyFor, type SurveyForApp } from './surveys.ts';

/** The most answer events in one sync. The app sends more in several. */
export const maxEventsPerSync = 1000;

const day = 24 * 60 * 60 * 1000;
const slug = z
  .string()
  .max(100)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const language = z.enum(['sv', 'en', 'ar', 'so']);

/** An answer event as the device made it (StoredAnswer in @teoriproffs/local-store). */
const answerEvent = z.object({
  id: z.uuid(),
  package: slug,
  questionId: slug,
  questionVersion: z.number().int().min(1),
  release: z.number().int().min(1),
  answer: z.string().min(1).max(20),
  correct: z.boolean(),
  sessionId: z.string().min(1).max(100),
  answeredAt: z
    .number()
    .int()
    .min(Date.UTC(2026, 0, 1)),
});
export type SyncedAnswerEvent = z.output<typeof answerEvent>;

/** An answer event as a device uploads it. */
const uploadedEvent = answerEvent.extend({
  /**
   * Whether the device made the answer without an account, before it signed
   * in (SWR-APP-097). Only an answer to a question of the free tier of its
   * release joins the account (SWR-API-105).
   */
  withoutAccount: z.boolean().default(false),
});
type UploadedEvent = z.output<typeof uploadedEvent>;

/** The learner's settings (SWR-API-068, D-117). */
const settingValues = z.object({
  interfaceLanguage: language,
  /** The one secondary content language, or null for none. */
  secondaryLanguage: language.nullable(),
  readAloudSpeed: z.number().min(0.75).max(1.5).multipleOf(0.25).optional(),
  /** Times of day such as 18:30. */
  reminderTimes: z
    .array(z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/))
    .max(7)
    .optional(),
  appearance: z.enum(['system', 'light', 'dark']).optional(),
});
export type SettingValues = z.output<typeof settingValues>;

const changedSettings = z.object({
  values: settingValues,
  /** When the device changed them, in milliseconds since 1970. */
  changedAt: z.number().int().min(0),
});

/** The longest name that a learner can choose, as the app keeps it (SWR-API-106). */
const nameMaxLength = 40;

/**
 * The drawn pictures that a learner can choose in S31, by name. They are
 * the ids in apps/learner/src/newLearner/avatars.ts; the API keeps a name,
 * never an image.
 */
const pictureNames = [
  'short',
  'long',
  'scarf',
  'curly',
  'bun',
  'beard',
  'ponytail',
  'fade',
] as const;

/**
 * The answers of a new learner's first questions (S31, D-140). Each is
 * optional, and null when the learner has not given it: the chosen name, the
 * picture (null for the initial of the name), the licence package (car B
 * now, D-129), the level and the planned test date.
 */
const profileValues = z.object({
  name: z.string().trim().min(1).max(nameMaxLength).nullable().default(null),
  picture: z.enum(pictureNames).nullable().default(null),
  licence: z.enum(['B']).nullable().default(null),
  level: z.enum(['begun', 'some', 'soon']).nullable().default(null),
  testDate: z.iso.date().nullable().default(null),
});
export type ProfileValues = z.output<typeof profileValues>;

const changedProfile = z.object({
  values: profileValues,
  /** When the device changed them, in milliseconds since 1970. */
  changedAt: z.number().int().min(0),
});

export const syncRequest = z.object({
  /** The last change that the device has from the API, or null for a restore. */
  cursor: z.number().int().min(0).nullable(),
  events: z.array(uploadedEvent).max(maxEventsPerSync).default([]),
  settings: changedSettings.nullable().default(null),
  /** The answers of the first questions when they changed on the device, or null. */
  profile: changedProfile.nullable().default(null),
});
export type SyncRequest = z.output<typeof syncRequest>;

export interface SyncResponse {
  /** The last change that the device now has, to send with its next sync. */
  cursor: number;
  /** The IDs of the uploaded events, which the API has now, also when it had them before. */
  confirmed: string[];
  /**
   * The IDs of the uploaded answers that the device made without an account
   * to questions outside the free tier of their release. They never join the
   * account (SWR-API-105), so the device need not send them again. An answer
   * made without an account from a release that the API does not hold is
   * neither confirmed nor refused, so the device sends it again later.
   */
  refused: string[];
  /** The answer events from the account's other devices since the cursor, oldest first. */
  events: SyncedAnswerEvent[];
  /** The settings when they changed since the cursor, or null. */
  settings: z.output<typeof changedSettings> | null;
  /** The answers of the first questions when they changed since the cursor, or null (SWR-API-106). */
  profile: z.output<typeof changedProfile> | null;
  /** The entitlements that hold now, with their packages and end dates (SWR-API-007). */
  entitlements: ValidEntitlement[];
  /** The purchases that are paid or wait for their payment, the latest first (SWR-API-110). */
  purchases: SyncedPurchase[];
  /** A survey of the account's group that it has not replied to yet, or null (SWR-API-072). */
  survey: SurveyForApp | null;
}

/** An answer event as the API gives it to a device, without the account and the order of changes. */
function wireEvent(event: typeof answerEvents.$inferSelect): SyncedAnswerEvent {
  return {
    id: event.id,
    package: event.package,
    questionId: event.questionId,
    questionVersion: event.questionVersion,
    release: event.release,
    answer: event.answer,
    correct: event.correct,
    sessionId: event.sessionId,
    answeredAt: event.answeredAt,
  };
}

/** Whether an event claims a time that has not come yet, with a day's margin for clocks. */
function fromTheFuture(event: SyncedAnswerEvent, now: Date): boolean {
  return event.answeredAt > now.getTime() + day;
}

export type SyncResult = { synced: SyncResponse } | { refused: 'future event' };

/**
 * The uploaded events that join the account, and the IDs of those that never
 * will: an answer made without an account joins only when its question is
 * in the free tier of its release (SWR-API-105). One from a release that the
 * API does not hold is in neither list, so the device sends it again.
 */
function sortUploads(
  events: readonly UploadedEvent[],
  releases: ContentReleases,
): { taken: SyncedAnswerEvent[]; refused: string[] } {
  const taken: SyncedAnswerEvent[] = [];
  const refused: string[] = [];
  for (const { withoutAccount, ...event } of events) {
    if (!withoutAccount) {
      taken.push(event);
      continue;
    }
    const release = releases.release(event.package, event.release);
    if (release === undefined) continue;
    if (isFreeQuestion(release, event.questionId)) taken.push(event);
    else refused.push(event.id);
  }
  return { taken, refused };
}

/**
 * Takes the device's changes and returns the account's changes since its
 * cursor. The syncs of one account run one at a time, so that the changes
 * get their order in the order in which they are stored, and a device
 * never skips one. `releases` tells which answers made without an account
 * may join the account.
 */
export async function sync(
  db: Database,
  userId: string,
  request: SyncRequest,
  now: Date,
  releases: ContentReleases,
): Promise<SyncResult> {
  if (request.events.some((event) => fromTheFuture(event, now))) return { refused: 'future event' };
  const { taken, refused } = sortUploads(request.events, releases);
  const response = await db.transaction(async (tx) => {
    await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext(${userId}))`);

    if (taken.length > 0) {
      await tx
        .insert(answerEvents)
        .values(taken.map((event) => ({ ...event, userId })))
        .onConflictDoNothing({ target: answerEvents.id });
    }

    if (request.settings !== null) {
      const [stored] = await tx.select().from(settings).where(eq(settings.userId, userId));
      if (stored === undefined) {
        await tx.insert(settings).values({ userId, ...request.settings });
      } else if (stored.changedAt < request.settings.changedAt) {
        await tx
          .update(settings)
          .set({ ...request.settings, change: sql`nextval('sync_changes')` })
          .where(eq(settings.userId, userId));
      }
    }

    if (request.profile !== null) {
      const [stored] = await tx.select().from(profiles).where(eq(profiles.userId, userId));
      if (stored === undefined) {
        await tx.insert(profiles).values({ userId, ...request.profile });
      } else if (stored.changedAt < request.profile.changedAt) {
        await tx
          .update(profiles)
          .set({ ...request.profile, change: sql`nextval('sync_changes')` })
          .where(eq(profiles.userId, userId));
      }
    }

    const since = request.cursor ?? 0;
    const changed = await tx
      .select()
      .from(answerEvents)
      .where(and(eq(answerEvents.userId, userId), gt(answerEvents.change, since)))
      .orderBy(asc(answerEvents.change));
    const [current] = await tx.select().from(settings).where(eq(settings.userId, userId));
    const [profile] = await tx.select().from(profiles).where(eq(profiles.userId, userId));
    const uploaded = new Set(taken.map((event) => event.id));
    const cursor = Math.max(
      since,
      ...changed.map((event) => event.change),
      current?.change ?? 0,
      profile?.change ?? 0,
    );
    return {
      cursor,
      confirmed: [...uploaded],
      refused,
      events: changed.filter((event) => !uploaded.has(event.id)).map(wireEvent),
      settings:
        current !== undefined && current.change > since
          ? { values: settingValues.parse(current.values), changedAt: current.changedAt }
          : null,
      profile:
        profile !== undefined && profile.change > since
          ? { values: profileValues.parse(profile.values), changedAt: profile.changedAt }
          : null,
    };
  });
  return {
    synced: {
      ...response,
      entitlements: await validEntitlements(db, userId, now),
      purchases: await purchasesOf(db, userId),
      survey: await surveyFor(db, userId, now),
    },
  };
}

/** The name that the learner chose for the account, or null when there is none (SWR-API-108). */
export async function chosenName(db: Database, userId: string): Promise<string | null> {
  const [profile] = await db
    .select({ values: profiles.values })
    .from(profiles)
    .where(eq(profiles.userId, userId));
  if (profile === undefined) return null;
  return profileValues.safeParse(profile.values).data?.name ?? null;
}
