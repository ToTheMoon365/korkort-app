// The app's updates over the air from the EU (ADR-010, WP-012). The API
// serves the latest update for a runtime version and platform with version 1
// of the Expo Updates protocol (SWR-API-099), with the signature that the
// publish command made with the business owner's key (SWR-API-100). It
// stores an update only when the update's local store has no lower schema
// version than the latest update's (SWR-API-101). Requests are counted per
// update, without the address or any ID of the device (PD-023).
import { createHash } from 'node:crypto';

import { and, desc, eq, inArray, sql } from 'drizzle-orm';
import { Hono } from 'hono';
import { z } from 'zod';

import type { Database } from './db/database.ts';
import { appUpdateAssets, appUpdates, updatePlatforms } from './db/schema.ts';

/** An asset in a manifest of the Expo Updates protocol. */
const manifestAsset = z.object({
  /** The SHA-256 of the bytes in base64url without padding. */
  hash: z.string().regex(/^[\w-]{43}$/),
  /** The SHA-256 of the bytes in hexadecimal, under which the API stores the file. */
  key: z.string().regex(/^[0-9a-f]{64}$/),
  contentType: z.string().min(1),
  fileExtension: z.string().optional(),
  url: z.url(),
});

/** The parts of a manifest that the API checks before it stores an update. */
const manifestShape = z.object({
  id: z.uuid(),
  createdAt: z.iso.datetime(),
  runtimeVersion: z.string().min(1).max(100),
  launchAsset: manifestAsset,
  assets: z.array(manifestAsset).max(2000),
  metadata: z.record(z.string(), z.string()),
  extra: z.record(z.string(), z.unknown()),
});

export type UpdateManifest = z.output<typeof manifestShape>;

/** An update as the publish command sends it to the admin route. */
export const updateRequest = z.strictObject({
  platform: z.enum(updatePlatforms),
  /** The schema version of the local store that the update's code needs. */
  storeSchema: z.number().int().min(1),
  /** The manifest as JSON text, byte for byte as it was signed. */
  manifest: z.string().min(2).max(1_000_000),
  /** The value of the expo-signature header, such as sig="…", keyid="main". */
  signature: z
    .string()
    .min(1)
    .max(2000)
    .regex(/^sig="[A-Za-z0-9+/=]+"(?:, keyid="[\w-]+")?(?:, alg="[\w-]+")?$/, {
      error: 'must be an expo-signature such as sig="…", keyid="main"',
    }),
  /** The update whose files this one serves again, when it rolls back to it. */
  rollbackOf: z.uuid().optional(),
  /** The files of the manifest that the API does not have yet, in base64. */
  files: z
    .array(
      z.strictObject({
        key: z.string().regex(/^[0-9a-f]{64}$/),
        content: z.base64(),
      }),
    )
    .max(2000),
});

/** An update as the admin shows it. */
export interface UpdateSummary {
  id: string;
  runtimeVersion: string;
  platform: (typeof updatePlatforms)[number];
  createdAt: string;
  storeSchema: number;
  rollbackOf: string | null;
  /** How many requests got the update. */
  requests: number;
}

export type PublishRefusal =
  'invalid manifest' | 'wrong file' | 'missing file' | 'not newer' | 'lower schema' | 'exists';

export type PublishResult = { stored: UpdateSummary } | { refused: PublishRefusal; reason: string };

function summaryOf(update: typeof appUpdates.$inferSelect): UpdateSummary {
  return {
    id: update.id,
    runtimeVersion: update.runtimeVersion,
    platform: update.platform,
    createdAt: update.createdAt.toISOString(),
    storeSchema: update.storeSchema,
    rollbackOf: update.rollbackOf,
    requests: update.requests,
  };
}

/** The SHA-256 of bytes in hexadecimal and in base64url without padding. */
function sha256Of(bytes: Uint8Array): { hex: string; base64url: string } {
  const digest = createHash('sha256').update(bytes).digest();
  return { hex: digest.toString('hex'), base64url: digest.toString('base64url') };
}

/** The manifest of an update, when its text parses as one. */
export function parseManifest(text: string): UpdateManifest | undefined {
  try {
    const parsed = manifestShape.safeParse(JSON.parse(text));
    return parsed.success ? parsed.data : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Stores an update and its new files. It refuses an update whose local
 * store has a lower schema version than the latest update for the same
 * runtime version and platform (SWR-API-101), and one that is not newer
 * than the latest, because the newest creation time decides which update
 * the apps get.
 */
export async function storeUpdate(
  db: Database,
  request: z.output<typeof updateRequest>,
): Promise<PublishResult> {
  const manifest = parseManifest(request.manifest);
  if (manifest === undefined) {
    return { refused: 'invalid manifest', reason: 'The manifest is not a manifest of an update.' };
  }
  const named = new Map(
    [manifest.launchAsset, ...manifest.assets].map((asset) => [asset.key, asset]),
  );
  const files = request.files.map((file) => ({
    key: file.key,
    content: Buffer.from(file.content, 'base64'),
  }));
  for (const file of files) {
    const asset = named.get(file.key);
    const digest = sha256Of(file.content);
    if (asset === undefined || digest.hex !== file.key || digest.base64url !== asset.hash) {
      return {
        refused: 'wrong file',
        reason: `The file ${file.key} is not a file of the manifest with that hash.`,
      };
    }
  }

  return db.transaction(async (tx) => {
    await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext('app_updates'))`);
    const [existing] = await tx.select().from(appUpdates).where(eq(appUpdates.id, manifest.id));
    if (existing !== undefined) {
      return { refused: 'exists', reason: `The update ${manifest.id} is already published.` };
    }
    const [latest] = await tx
      .select()
      .from(appUpdates)
      .where(
        and(
          eq(appUpdates.runtimeVersion, manifest.runtimeVersion),
          eq(appUpdates.platform, request.platform),
        ),
      )
      .orderBy(desc(appUpdates.createdAt))
      .limit(1);
    const createdAt = new Date(manifest.createdAt);
    if (latest !== undefined && latest.storeSchema > request.storeSchema) {
      return {
        refused: 'lower schema',
        reason: `The update needs version ${String(request.storeSchema)} of the local store, which is lower than version ${String(latest.storeSchema)} of the latest update ${latest.id}. Apps whose store has the newer version could not open it.`,
      };
    }
    if (latest !== undefined && createdAt <= latest.createdAt) {
      return {
        refused: 'not newer',
        reason: `The update is not newer than the latest update ${latest.id} of ${latest.createdAt.toISOString()}.`,
      };
    }
    if (files.length > 0) {
      await tx
        .insert(appUpdateAssets)
        .values(
          files.map((file) => ({
            key: file.key,
            contentType: named.get(file.key)?.contentType ?? 'application/octet-stream',
            content: file.content,
          })),
        )
        .onConflictDoNothing();
    }
    const stored = await tx
      .select({ key: appUpdateAssets.key })
      .from(appUpdateAssets)
      .where(inArray(appUpdateAssets.key, [...named.keys()]));
    const have = new Set(stored.map((file) => file.key));
    const missing = [...named.keys()].filter((key) => !have.has(key));
    if (missing.length > 0) {
      return {
        refused: 'missing file',
        reason: `The API does not have the files ${missing.join(', ')} of the manifest.`,
      };
    }
    const [update] = await tx
      .insert(appUpdates)
      .values({
        id: manifest.id,
        runtimeVersion: manifest.runtimeVersion,
        platform: request.platform,
        manifest: request.manifest,
        signature: request.signature,
        storeSchema: request.storeSchema,
        rollbackOf: request.rollbackOf ?? null,
        createdAt,
      })
      .returning();
    if (update === undefined) throw new Error('The update was not stored.');
    return { stored: summaryOf(update) };
  });
}

/** The updates, the newest first. */
export async function updateList(db: Database): Promise<UpdateSummary[]> {
  const rows = await db.select().from(appUpdates).orderBy(desc(appUpdates.createdAt));
  return rows.map(summaryOf);
}

/** An update with its manifest, which a rollback serves again under a new ID. */
export async function updateWithManifest(
  db: Database,
  id: string,
): Promise<{ update: UpdateSummary; manifest: string } | undefined> {
  const [update] = await db.select().from(appUpdates).where(eq(appUpdates.id, id));
  return update === undefined
    ? undefined
    : { update: summaryOf(update), manifest: update.manifest };
}

/** The latest update for a runtime version and platform, counted as one more request. */
async function latestUpdate(
  db: Database,
  runtimeVersion: string,
  platform: (typeof updatePlatforms)[number],
): Promise<typeof appUpdates.$inferSelect | undefined> {
  const [latest] = await db
    .select()
    .from(appUpdates)
    .where(and(eq(appUpdates.runtimeVersion, runtimeVersion), eq(appUpdates.platform, platform)))
    .orderBy(desc(appUpdates.createdAt))
    .limit(1);
  if (latest !== undefined) {
    await db
      .update(appUpdates)
      .set({ requests: sql`${appUpdates.requests} + 1` })
      .where(eq(appUpdates.id, latest.id));
  }
  return latest;
}

/** A body of type multipart/mixed with one part named manifest (RFC 2046). */
function manifestPart(manifest: string, signature: string, boundary: string): string {
  return [
    `--${boundary}`,
    'content-disposition: form-data; name="manifest"',
    'content-type: application/json; charset=utf-8',
    `expo-signature: ${signature}`,
    '',
    manifest,
    `--${boundary}--`,
    '',
  ].join('\r\n');
}

/** Whether an accept header admits a multipart/mixed answer. */
function acceptsMultipart(accept: string): boolean {
  return accept
    .split(',')
    .map((range) => range.split(';')[0]?.trim().toLowerCase())
    .some((type) => type === 'multipart/mixed' || type === 'multipart/*' || type === '*/*');
}

/**
 * The update server (SWR-API-099). `GET /manifest` answers with the latest
 * update for the runtime version and platform in the request headers, as a
 * multipart/mixed body whose manifest part carries the signature, or 204
 * when there is none. `GET /assets/:key` serves a file of an update, which
 * never changes.
 */
export function updateRoutes({ db }: { db: Database }): Hono {
  const updates = new Hono();

  updates.get('/manifest', async (c) => {
    const protocol = c.req.header('expo-protocol-version') ?? '0';
    if (protocol !== '0' && protocol !== '1') {
      return c.json({ error: 'Expected version 0 or 1 of the Expo Updates protocol.' }, 406);
    }
    const platform = updatePlatforms.find((each) => each === c.req.header('expo-platform'));
    if (platform === undefined) {
      return c.json({ error: 'Expected the platform android or ios.' }, 400);
    }
    const runtimeVersion = c.req.header('expo-runtime-version');
    if (runtimeVersion === undefined || runtimeVersion === '') {
      return c.json({ error: 'Expected the runtime version.' }, 400);
    }
    if (!acceptsMultipart(c.req.header('accept') ?? '*/*')) {
      return c.json({ error: 'The update server answers only with multipart/mixed.' }, 406);
    }
    c.header('expo-protocol-version', protocol);
    c.header('expo-sfv-version', '0');
    c.header('cache-control', 'private, max-age=0');
    const latest = await latestUpdate(db, runtimeVersion, platform);
    if (latest === undefined) return c.body(null, 204);
    const boundary = `teoriproffs-${latest.id}`;
    c.header('content-type', `multipart/mixed; boundary=${boundary}`);
    return c.body(manifestPart(latest.manifest, latest.signature, boundary));
  });

  updates.get('/assets/:key', async (c) => {
    const key = c.req.param('key');
    if (!/^[0-9a-f]{64}$/.test(key)) return c.json({ error: 'There is no such file.' }, 404);
    const [asset] = await db.select().from(appUpdateAssets).where(eq(appUpdateAssets.key, key));
    if (asset === undefined) return c.json({ error: 'There is no such file.' }, 404);
    c.header('content-type', asset.contentType);
    c.header('cache-control', 'public, max-age=31536000, immutable');
    return c.body(new Uint8Array(asset.content));
  });

  return updates;
}
