// The publish command of the app's updates (ADR-010, WP-012): it signs each
// update with the business owner's code signing key (SWR-API-100), and the
// API refuses an update or a rollback that would lower the schema version of
// the local store (SWR-API-101).
import { X509Certificate, generateKeyPairSync, verify } from 'node:crypto';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { addStaff, type UpdateManifest } from '@teoriproffs/api';
import {
  adminRequest,
  lastCode,
  manifestIn,
  testApi,
  type TestApi,
} from '@teoriproffs/api/testing';
import { schemaVersion } from '@teoriproffs/local-store';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { runAdmin, type AdminIo } from './admin.ts';
import { buildUpdate, runtimeVersionIn, signManifest } from './updates.ts';

// Each test starts the API on a new PGlite database, which can take several
// seconds on a busy machine.
vi.setConfig({ testTimeout: 30_000, hookTimeout: 30_000 });

// 10:00 in Stockholm on 10 February 2027.
const now = new Date('2027-02-10T09:00:00Z');
const hour = 60 * 60 * 1000;
const apiUrl = 'https://api.teoriproffs.example';
// The app's code signing certificate (part 2 of WP-012) holds the public key.
const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
const privateKeyPem = privateKey.export({ type: 'pkcs8', format: 'pem' });
let api: TestApi;
let folder: string;
let keyFile: string;
let printed: string[];
let io: AdminIo;

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'], now });
  vi.stubEnv('TEORIPROFFS_UPDATE_KEY', undefined);
  api = await testApi();
  await addStaff(api.db, 'owner@example.org', now);
  folder = await mkdtemp(path.join(tmpdir(), 'teoriproffs-updates-'));
  keyFile = path.join(folder, 'code-signing-key.pem');
  await writeFile(keyFile, privateKeyPem);
  printed = [];
  io = {
    fetch: (url, init) => Promise.resolve(api.app.request(url, init)),
    ask: () => Promise.resolve(lastCode(api, 'owner@example.org')),
    print: (line) => {
      printed.push(line);
    },
    sessionFile: path.join(folder, 'teoriproffs', 'admin-session.json'),
    apiUrl,
  };
  await runAdmin(['sign-in', 'owner@example.org'], io);
});

afterEach(async () => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  await api.close();
  await rm(folder, { recursive: true, force: true });
});

/** Runs a command and returns its exit code and what it printed. */
async function admin(...args: string[]): Promise<{ code: number; output: string }> {
  printed = [];
  const code = await runAdmin(args, io);
  return { code, output: printed.join('\n') };
}

/** Writes a folder as `expo export` does, with a bundle and an image for Android. */
async function exported(bundle: string): Promise<string> {
  const output = await mkdtemp(path.join(folder, 'export-'));
  await mkdir(path.join(output, '_expo', 'static', 'js', 'android'), { recursive: true });
  await mkdir(path.join(output, 'assets'));
  const bundlePath = '_expo/static/js/android/entry-0a1b2c.hbc';
  await writeFile(path.join(output, bundlePath), bundle);
  await writeFile(path.join(output, 'assets', '5f4dcc3b'), 'the bytes of an image');
  const metadata = {
    version: 0,
    bundler: 'metro',
    fileMetadata: {
      android: { bundle: bundlePath, assets: [{ path: 'assets/5f4dcc3b', ext: 'png' }] },
    },
  };
  await writeFile(path.join(output, 'metadata.json'), JSON.stringify(metadata));
  await writeFile(
    path.join(output, 'expoConfig.json'),
    JSON.stringify({ name: 'Teoriproffs', slug: 'teoriproffs' }),
  );
  return output;
}

/** The update that an app with the runtime version gets, with its signature. */
async function served(runtimeVersion: string) {
  const response = await api.app.request('/api/updates/manifest', {
    headers: {
      'expo-protocol-version': '1',
      'expo-platform': 'android',
      'expo-runtime-version': runtimeVersion,
      accept: 'multipart/mixed',
    },
  });
  const part = await manifestIn(response);
  if (part === null) throw new Error(`No update for runtime version ${runtimeVersion}.`);
  const signature = /^sig="([^"]+)", keyid="main"$/.exec(part.signature)?.[1] ?? '';
  return {
    manifest: JSON.parse(part.manifest) as UpdateManifest,
    verifies: verify(
      'sha256',
      Buffer.from(part.manifest),
      publicKey,
      Buffer.from(signature, 'base64'),
    ),
  };
}

function publish(...args: string[]) {
  return admin('update-publish', ...args, '--key', keyFile, '--runtime-version', '1');
}

/** The ID in the line that the publish command printed. */
function idIn(output: string): string {
  const id = /update ([0-9a-f-]{36})/.exec(output)?.[1];
  if (id === undefined) throw new Error(`No update ID in: ${output}`);
  return id;
}

describe('the publish command (SWR-API-100, SWR-API-101)', () => {
  it('TC-API-056 signs an update, and refuses an update or a rollback with a lower store schema', async () => {
    const first = await publish('--from', await exported('the first bundle'));
    const firstId = idIn(first.output);
    expect(first).toEqual({
      code: 0,
      output: `Published update ${firstId} for runtime version 1 on android, with version ${String(schemaVersion)} of the local store: 2 files, 0.0 MB.`,
    });
    const update = await served('1');
    expect(update.verifies).toBe(true);
    expect(update.manifest).toMatchObject({
      id: firstId,
      createdAt: now.toISOString(),
      runtimeVersion: '1',
      launchAsset: { contentType: 'application/javascript' },
      assets: [{ contentType: 'image/png', fileExtension: '.png' }],
      extra: { expoClient: { name: 'Teoriproffs', slug: 'teoriproffs' } },
    });
    expect(update.manifest.launchAsset.url).toBe(
      `${apiUrl}/api/updates/assets/${update.manifest.launchAsset.key}`,
    );

    // A later version of the app raises the schema of its local store.
    vi.setSystemTime(now.getTime() + hour);
    const raised = await buildUpdate(await exported('the raised bundle'), {
      platform: 'android',
      runtimeVersion: '1',
      apiUrl,
    });
    const text = JSON.stringify(raised.manifest);
    const { token } = JSON.parse(await readFile(io.sessionFile, 'utf8')) as { token: string };
    const response = await adminRequest(api, token, 'POST', '/updates', {
      platform: 'android',
      storeSchema: schemaVersion + 1,
      manifest: text,
      signature: signManifest(text, privateKeyPem),
      files: raised.files.map((file) => ({
        key: file.key,
        content: file.content.toString('base64'),
      })),
    });
    expect(response.status).toBe(201);

    // An update from an older checkout, and a rollback to the first update, would lower it.
    vi.setSystemTime(now.getTime() + 2 * hour);
    const refusal = `Error: The update needs version ${String(schemaVersion)} of the local store, which is lower than version ${String(schemaVersion + 1)} of the latest update ${raised.manifest.id}. Apps whose store has the newer version could not open it.`;
    expect(await publish('--from', await exported('an older bundle'))).toEqual({
      code: 1,
      output: refusal,
    });
    expect(await admin('update-rollback', firstId, '--key', keyFile)).toEqual({
      code: 1,
      output: refusal,
    });
    expect((await served('1')).manifest.id).toBe(raised.manifest.id);
  });

  it('rolls back to an earlier update under a new ID, signed anew', async () => {
    const firstId = idIn((await publish('--from', await exported('the first bundle'))).output);
    const first = (await served('1')).manifest;
    vi.setSystemTime(now.getTime() + hour);
    const secondId = idIn((await publish('--from', await exported('a broken bundle'))).output);

    vi.setSystemTime(now.getTime() + 2 * hour);
    const rollback = await admin('update-rollback', firstId, '--key', keyFile);
    expect(rollback.code).toBe(0);
    const rollbackId = /as update ([0-9a-f-]{36})\.$/.exec(rollback.output)?.[1] ?? '';
    expect(rollback.output).toBe(`Rolled back to update ${firstId} as update ${rollbackId}.`);
    const update = await served('1');
    expect(update.verifies).toBe(true);
    expect(update.manifest).toEqual({
      ...first,
      id: rollbackId,
      createdAt: new Date(now.getTime() + 2 * hour).toISOString(),
    });

    const list = await admin('updates');
    const store = `store version ${String(schemaVersion)}`;
    expect(list.output.split('\n')).toEqual([
      `2027-02-10T11:00:00.000Z  ${rollbackId}  runtime 1 on android, ${store}, 1 request, a rollback to ${firstId}`,
      `2027-02-10T10:00:00.000Z  ${secondId}  runtime 1 on android, ${store}, 0 requests`,
      `2027-02-10T09:00:00.000Z  ${firstId}  runtime 1 on android, ${store}, 1 request`,
    ]);
  });

  it('tells what is missing before it publishes', async () => {
    expect(await admin('update-publish', '--runtime-version', '1')).toEqual({
      code: 2,
      output: 'Give the code signing key with --key <file> or in TEORIPROFFS_UPDATE_KEY.',
    });
    expect((await admin('update-publish', '--platform', 'web')).code).toBe(2);
    expect(
      await admin('update-rollback', '9f1c6a52-3c1e-4d55-9b0e-2b7d0a1c4e11', '--key', keyFile),
    ).toEqual({
      code: 1,
      output: 'Error: There is no such update.',
    });
    expect(await admin('updates')).toEqual({ code: 0, output: 'No updates.' });
  });
});

describe('the runtime version of the app', () => {
  it('is the fingerprint that expo-updates works out, as EAS Build does', () => {
    expect(
      runtimeVersionIn(
        '{"runtimeVersion":"b1b7cc96fc15597f","fingerprintSources":[],"workflow":"managed"}',
      ),
    ).toBe('b1b7cc96fc15597f');
    for (const output of [
      '',
      'Error: no config',
      'null',
      '{}',
      '{"runtimeVersion":""}',
      '{"runtimeVersion":1}',
    ]) {
      expect(runtimeVersionIn(output)).toBeUndefined();
    }
  });
});

describe('the certificate in the app (SWR-APP-143)', () => {
  it('is a certificate for signing code that is valid for at least another year', async () => {
    const certificate = new X509Certificate(
      await readFile(
        path.join(
          import.meta.dirname,
          '..',
          '..',
          'apps',
          'learner',
          'certs',
          'code-signing-certificate.pem',
        ),
      ),
    );
    // signManifest signs with RSA, and expo-updates requires the extended key usage for signing code.
    expect(certificate.publicKey.asymmetricKeyType).toBe('rsa');
    expect(certificate.keyUsage).toContain('1.3.6.1.5.5.7.3.3');
    const inAYear = Date.now() + 365 * 24 * 60 * 60 * 1000;
    expect(Date.parse(certificate.validFrom)).toBeLessThan(Date.now());
    expect(Date.parse(certificate.validTo)).toBeGreaterThan(inAYear);
  });
});
