// The publish command of the app's updates (ADR-010, WP-012). It exports
// the app with `expo export`, builds the manifest of version 1 of the Expo
// Updates protocol, signs it with the business owner's code signing key
// (SWR-API-100) and sends it with its files to the API, which refuses an
// update or a rollback that would lower the schema version of the local
// store (SWR-API-101). The private key never leaves the computer that
// publishes.
import { execFileSync } from 'node:child_process';
import { createHash, createPrivateKey, randomUUID, sign } from 'node:crypto';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { parseArgs } from 'node:util';

import type { UpdateManifest, UpdateSummary } from '@teoriproffs/api';
import { schemaVersion } from '@teoriproffs/local-store';

import type { AdminIo } from './admin.ts';
import type { AdminClient } from './client.ts';

/** The key ID that the app's code signing metadata names. */
const signingKeyId = 'main';

/** The folder of the learner app, which `expo export` runs in. */
const appFolder = path.join(import.meta.dirname, '..', '..', 'apps', 'learner');

/** The client with the stored session and the address of its API, or undefined after telling how to sign in. */
export type Connect = () => Promise<{ client: AdminClient; apiUrl: string } | undefined>;

/** The content types of the files that an export holds, by extension. */
const contentTypes: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  gif: 'image/gif',
  webp: 'image/webp',
  svg: 'image/svg+xml',
  ttf: 'font/ttf',
  otf: 'font/otf',
  json: 'application/json',
  mp3: 'audio/mpeg',
  wav: 'audio/wav',
  mp4: 'video/mp4',
};

/** What `expo export` writes in metadata.json. */
interface ExportMetadata {
  fileMetadata: Record<
    string,
    { bundle: string; assets: { path: string; ext: string }[] } | undefined
  >;
}

/** A file of an update with its SHA-256 in hexadecimal, which is also its key. */
export interface UpdateFile {
  key: string;
  hash: string;
  content: Buffer;
}

function updateFile(content: Buffer): UpdateFile {
  const digest = createHash('sha256').update(content).digest();
  return { key: digest.toString('hex'), hash: digest.toString('base64url'), content };
}

/**
 * Builds the manifest of an update from the folder that `expo export`
 * wrote, with `expoConfig.json` holding the public app configuration.
 */
export async function buildUpdate(
  folder: string,
  options: {
    platform: string;
    runtimeVersion: string;
    apiUrl: string;
    id?: string;
    createdAt?: Date;
  },
): Promise<{ manifest: UpdateManifest; files: UpdateFile[] }> {
  const metadata = JSON.parse(
    await readFile(path.join(folder, 'metadata.json'), 'utf8'),
  ) as ExportMetadata;
  const platform = metadata.fileMetadata[options.platform];
  if (platform === undefined) {
    throw new Error(`The export in ${folder} has no files for ${options.platform}.`);
  }
  const expoClient = JSON.parse(
    await readFile(path.join(folder, 'expoConfig.json'), 'utf8'),
  ) as Record<string, unknown>;
  const url = (file: UpdateFile) => new URL(`/api/updates/assets/${file.key}`, options.apiUrl).href;

  const bundle = updateFile(await readFile(path.join(folder, platform.bundle)));
  const files = [bundle];
  const assets: UpdateManifest['assets'] = [];
  for (const asset of platform.assets) {
    const file = updateFile(await readFile(path.join(folder, asset.path)));
    files.push(file);
    assets.push({
      hash: file.hash,
      key: file.key,
      contentType: contentTypes[asset.ext.toLowerCase()] ?? 'application/octet-stream',
      fileExtension: `.${asset.ext}`,
      url: url(file),
    });
  }
  return {
    manifest: {
      id: options.id ?? randomUUID(),
      createdAt: (options.createdAt ?? new Date()).toISOString(),
      runtimeVersion: options.runtimeVersion,
      launchAsset: {
        hash: bundle.hash,
        key: bundle.key,
        contentType: 'application/javascript',
        url: url(bundle),
      },
      assets,
      metadata: {},
      extra: { expoClient },
    },
    files,
  };
}

/**
 * Signs the text of a manifest with RSA and SHA-256 (rsa-v1_5-sha256), and
 * returns the value of the expo-signature header.
 */
export function signManifest(manifest: string, privateKey: string): string {
  const signature = sign('sha256', Buffer.from(manifest, 'utf8'), createPrivateKey(privateKey));
  return `sig="${signature.toString('base64')}", keyid="${signingKeyId}"`;
}

/** The private key from --key or TEORIPROFFS_UPDATE_KEY, or undefined after telling how to give it. */
async function privateKeyFrom(file: string | undefined, io: AdminIo): Promise<string | undefined> {
  const keyFile = file ?? process.env.TEORIPROFFS_UPDATE_KEY;
  if (keyFile === undefined) {
    io.print('Give the code signing key with --key <file> or in TEORIPROFFS_UPDATE_KEY.');
    return undefined;
  }
  try {
    return await readFile(keyFile, 'utf8');
  } catch (error) {
    io.print(`Error: cannot read the code signing key in ${keyFile}: ${(error as Error).message}`);
    return undefined;
  }
}

/**
 * The environment in which Expo reads the app's configuration for an
 * update. The update carries the configuration, so it must name the same
 * API as the build, whose fingerprint covers the configuration too.
 */
function appEnvironment(apiUrl: string): NodeJS.ProcessEnv {
  return { ...process.env, TEORIPROFFS_API_URL: new URL(apiUrl).origin };
}

/**
 * The runtime version of the app for a platform. The app's configuration
 * sets the fingerprint policy, so the runtime version is a hash of its
 * native parts, which expo-updates works out as EAS Build does.
 */
function resolvedRuntimeVersion(platform: string, apiUrl: string): string | undefined {
  const output = execFileSync(
    'npx',
    ['expo-updates', 'runtimeversion:resolve', '--platform', platform],
    { cwd: appFolder, encoding: 'utf8', env: appEnvironment(apiUrl) },
  );
  return runtimeVersionIn(output);
}

/** The runtime version in the output of `expo-updates runtimeversion:resolve`. */
export function runtimeVersionIn(output: string): string | undefined {
  try {
    const resolved: unknown = JSON.parse(output);
    const version: unknown =
      typeof resolved === 'object' && resolved !== null
        ? Reflect.get(resolved, 'runtimeVersion')
        : undefined;
    return typeof version === 'string' && version !== '' ? version : undefined;
  } catch {
    return undefined;
  }
}

/** Exports the app for a platform into a folder, with its public configuration. */
async function exportApp(platform: string, folder: string, apiUrl: string): Promise<void> {
  const env = appEnvironment(apiUrl);
  execFileSync('npx', ['expo', 'export', '--platform', platform, '--output-dir', folder], {
    cwd: appFolder,
    stdio: 'inherit',
    env,
  });
  const config = execFileSync('npx', ['expo', 'config', '--json', '--type', 'public'], {
    cwd: appFolder,
    encoding: 'utf8',
    env,
  });
  await writeFile(path.join(folder, 'expoConfig.json'), config);
}

/** The size of files in megabytes, with one decimal. */
function megabytes(files: readonly UpdateFile[]): string {
  const size = files.reduce((sum, file) => sum + file.content.length, 0);
  return (size / 1_000_000).toFixed(1);
}

/**
 * Publishes an update: exports the app, or takes the folder of an earlier
 * export with --from, then builds, signs and sends the update.
 */
export async function publishUpdate(
  args: readonly string[],
  io: AdminIo,
  connect: Connect,
): Promise<number> {
  const { values, positionals } = parseArgs({
    args: [...args],
    options: {
      from: { type: 'string' },
      key: { type: 'string' },
      platform: { type: 'string', default: 'android' },
      'runtime-version': { type: 'string' },
    },
    allowPositionals: true,
  });
  if (positionals.length > 0 || (values.platform !== 'android' && values.platform !== 'ios')) {
    io.print(
      'Usage: pnpm admin update-publish [--from <folder>] [--key <file>] [--platform android|ios] [--runtime-version <version>]',
    );
    return 2;
  }
  const privateKey = await privateKeyFrom(values.key, io);
  if (privateKey === undefined) return 2;
  const session = await connect();
  if (session === undefined) return 2;
  const runtimeVersion =
    values['runtime-version'] ?? resolvedRuntimeVersion(values.platform, session.apiUrl);
  if (runtimeVersion === undefined) {
    io.print('The runtime version of the app could not be worked out. Give --runtime-version.');
    return 2;
  }

  const exported = values.from ?? (await mkdtemp(path.join(tmpdir(), 'teoriproffs-update-')));
  try {
    if (values.from === undefined) await exportApp(values.platform, exported, session.apiUrl);
    const { manifest, files } = await buildUpdate(exported, {
      platform: values.platform,
      runtimeVersion,
      apiUrl: session.apiUrl,
    });
    const text = JSON.stringify(manifest);
    const update = await session.client.publishUpdate({
      platform: values.platform,
      storeSchema: schemaVersion,
      manifest: text,
      signature: signManifest(text, privateKey),
      files: files.map((file) => ({ key: file.key, content: file.content.toString('base64') })),
    });
    io.print(
      `Published update ${update.id} for runtime version ${update.runtimeVersion} on ${update.platform}, with version ${String(update.storeSchema)} of the local store: ${String(files.length)} files, ${megabytes(files)} MB.`,
    );
    return 0;
  } finally {
    if (values.from === undefined) await rm(exported, { recursive: true, force: true });
  }
}

/**
 * Rolls back to an earlier update: publishes its manifest again under a new
 * ID and time, signed anew. The API refuses it when the earlier update's
 * local store has a lower schema version than the latest update's.
 */
export async function rollBackUpdate(
  args: readonly string[],
  io: AdminIo,
  connect: Connect,
): Promise<number> {
  const { values, positionals } = parseArgs({
    args: [...args],
    options: { key: { type: 'string' } },
    allowPositionals: true,
  });
  const [id, ...rest] = positionals;
  if (id === undefined || rest.length > 0) {
    io.print('Usage: pnpm admin update-rollback <id> [--key <file>]');
    return 2;
  }
  const privateKey = await privateKeyFrom(values.key, io);
  if (privateKey === undefined) return 2;
  const session = await connect();
  if (session === undefined) return 2;
  const earlier = await session.client.updateWithManifest(id);
  const manifest = {
    ...(JSON.parse(earlier.manifest) as UpdateManifest),
    id: randomUUID(),
    createdAt: new Date().toISOString(),
  };
  const text = JSON.stringify(manifest);
  const update = await session.client.publishUpdate({
    platform: earlier.update.platform,
    storeSchema: earlier.update.storeSchema,
    manifest: text,
    signature: signManifest(text, privateKey),
    rollbackOf: earlier.update.id,
    files: [],
  });
  io.print(`Rolled back to update ${earlier.update.id} as update ${update.id}.`);
  return 0;
}

/** Lists the app's updates, the newest first. */
export async function listUpdates(
  args: readonly string[],
  io: AdminIo,
  connect: Connect,
): Promise<number> {
  if (args.length > 0) {
    io.print('Usage: pnpm admin updates');
    return 2;
  }
  const session = await connect();
  if (session === undefined) return 2;
  const updates = await session.client.updates();
  if (updates.length === 0) {
    io.print('No updates.');
    return 0;
  }
  for (const update of updates) io.print(updateLine(update));
  return 0;
}

function updateLine(update: UpdateSummary): string {
  const rollback = update.rollbackOf === null ? '' : `, a rollback to ${update.rollbackOf}`;
  return `${update.createdAt}  ${update.id}  runtime ${update.runtimeVersion} on ${update.platform}, store version ${String(update.storeSchema)}, ${String(update.requests)} ${update.requests === 1 ? 'request' : 'requests'}${rollback}`;
}
