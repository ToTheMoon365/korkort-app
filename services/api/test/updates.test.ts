// The update server of the app (ADR-010, WP-012): the API serves the latest
// signed update for each runtime version and platform with version 1 of the
// Expo Updates protocol (SWR-API-099, SWR-API-100), and refuses an update
// that would lower the schema version of the local store (SWR-API-101).
import { createHash, generateKeyPairSync, randomUUID, sign, verify } from 'node:crypto';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { type UpdateSummary } from '../src/index.ts';

import {
  adminRequest,
  invite,
  manifestIn,
  signedIn,
  staffSignedIn,
  testApi,
  type TestApi,
} from './harness.ts';

const now = new Date('2027-02-10T09:00:00Z');
const hour = 60 * 60 * 1000;
const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });

let api: TestApi;
let owner: string;

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'], now });
  api = await testApi();
  owner = await staffSignedIn(api, 'owner@example.org');
});

afterEach(async () => {
  vi.useRealTimers();
  await api.close();
});

/** A file of an update with its SHA-256 in hexadecimal and in base64url. */
function file(text: string) {
  const content = Buffer.from(text);
  const digest = createHash('sha256').update(content).digest();
  return { key: digest.toString('hex'), hash: digest.toString('base64url'), content };
}

/** An update as the publish command sends it, signed with the test key. */
function update(
  runtimeVersion: string,
  createdAt: Date,
  options: {
    bundle?: string;
    storeSchema?: number;
    platform?: 'android' | 'ios';
    id?: string;
  } = {},
) {
  const bundle = file(options.bundle ?? `bundle of ${createdAt.toISOString()}`);
  const image = file('the bytes of an image');
  const url = (each: { key: string }) =>
    `https://api.teoriproffs.example/api/updates/assets/${each.key}`;
  const manifest = JSON.stringify({
    id: options.id ?? randomUUID(),
    createdAt: createdAt.toISOString(),
    runtimeVersion,
    launchAsset: {
      hash: bundle.hash,
      key: bundle.key,
      contentType: 'application/javascript',
      url: url(bundle),
    },
    assets: [
      {
        hash: image.hash,
        key: image.key,
        contentType: 'image/png',
        fileExtension: '.png',
        url: url(image),
      },
    ],
    metadata: {},
    extra: { expoClient: { name: 'Teoriproffs' } },
  });
  const signature = sign('sha256', Buffer.from(manifest), privateKey).toString('base64');
  return {
    platform: options.platform ?? 'android',
    storeSchema: options.storeSchema ?? 5,
    manifest,
    signature: `sig="${signature}", keyid="main"`,
    files: [bundle, image].map((each) => ({
      key: each.key,
      content: each.content.toString('base64'),
    })),
  };
}

async function publish(body: object) {
  return adminRequest(api, owner, 'POST', '/updates', body);
}

/** Asks the update server as an app with the runtime version on the platform does. */
function ask(runtimeVersion: string, platform = 'android', headers: Record<string, string> = {}) {
  return api.app.request('/api/updates/manifest', {
    headers: {
      'expo-protocol-version': '1',
      'expo-platform': platform,
      'expo-runtime-version': runtimeVersion,
      'expo-expect-signature': 'sig, keyid="main", alg="rsa-v1_5-sha256"',
      accept: 'multipart/mixed,application/expo+json,application/json',
      ...headers,
    },
  });
}

describe('the update server (SWR-API-099, SWR-API-100)', () => {
  it('TC-API-055 serves the latest signed update for each runtime version and platform', async () => {
    const first = update('1', now);
    const second = update('1', new Date(now.getTime() + hour));
    const other = update('2', new Date(now.getTime() + hour / 2));
    for (const each of [first, second, other]) expect((await publish(each)).status).toBe(201);

    const latest = await ask('1');
    expect(latest.status).toBe(200);
    expect(latest.headers.get('expo-protocol-version')).toBe('1');
    expect(latest.headers.get('expo-sfv-version')).toBe('0');
    expect(latest.headers.get('cache-control')).toBe('private, max-age=0');
    expect(latest.headers.get('content-type')).toMatch(/^multipart\/mixed; boundary=/);
    const served = await manifestIn(latest);
    expect(served).toEqual({ manifest: second.manifest, signature: second.signature });
    const sig = /sig="([^"]+)"/.exec(served?.signature ?? '')?.[1] ?? '';
    expect(
      verify('sha256', Buffer.from(served?.manifest ?? ''), publicKey, Buffer.from(sig, 'base64')),
    ).toBe(true);

    expect(await manifestIn(await ask('2'))).toEqual({
      manifest: other.manifest,
      signature: other.signature,
    });
    for (const none of [await ask('3'), await ask('1', 'ios')]) {
      expect(none.status).toBe(204);
      expect(await none.text()).toBe('');
      expect(none.headers.get('expo-protocol-version')).toBe('1');
    }

    // The files are served as they were published, and never change.
    const manifest = JSON.parse(second.manifest) as {
      launchAsset: { url: string; hash: string };
      assets: { url: string; hash: string }[];
    };
    for (const asset of [manifest.launchAsset, ...manifest.assets]) {
      const response = await api.app.request(new URL(asset.url).pathname);
      expect(response.status).toBe(200);
      expect(response.headers.get('cache-control')).toBe('public, max-age=31536000, immutable');
      const bytes = Buffer.from(await response.arrayBuffer());
      expect(createHash('sha256').update(bytes).digest('base64url')).toBe(asset.hash);
    }
    const launch = await api.app.request(new URL(manifest.launchAsset.url).pathname);
    expect(launch.headers.get('content-type')).toBe('application/javascript');

    // Each request counts for the update that it got, without any ID of the device.
    const list = await adminRequest(api, owner, 'GET', '/updates');
    const { updates } = (await list.json()) as { updates: UpdateSummary[] };
    expect(updates.map((each) => [each.runtimeVersion, each.requests])).toEqual([
      ['1', 1],
      ['2', 1],
      ['1', 0],
    ]);
  });

  it('answers a malformed request, and a missing file, with an error', async () => {
    expect((await ask('1', 'web')).status).toBe(400);
    expect((await ask('')).status).toBe(400);
    expect((await ask('1', 'android', { 'expo-protocol-version': '2' })).status).toBe(406);
    expect((await ask('1', 'android', { accept: 'application/json' })).status).toBe(406);
    const weighted = await ask('1', 'android', {
      accept: 'application/expo+json, multipart/mixed;q=0.5',
    });
    expect(weighted.status).toBe(204);
    expect((await api.app.request(`/api/updates/assets/${'0'.repeat(64)}`)).status).toBe(404);
    expect((await api.app.request('/api/updates/assets/not-a-key')).status).toBe(404);
  });
});

describe('publishing an update (SWR-API-101)', () => {
  it('refuses an update that would lower the store schema, or that is not newer', async () => {
    expect((await publish(update('1', now, { storeSchema: 5 }))).status).toBe(201);

    const lower = await publish(update('1', new Date(now.getTime() + hour), { storeSchema: 4 }));
    expect(lower.status).toBe(409);
    const refusal = (await lower.json()) as { refused: string; error: string };
    expect(refusal.refused).toBe('lower schema');
    expect(refusal.error).toMatch(
      /needs version 4 of the local store, which is lower than version 5/,
    );
    const older = await publish(update('1', new Date(now.getTime() - hour)));
    expect(older.status).toBe(409);
    expect(await older.json()).toMatchObject({ refused: 'not newer' });

    // Another runtime version or platform has its own latest update.
    expect((await publish(update('2', now, { storeSchema: 4 }))).status).toBe(201);
    expect((await publish(update('1', now, { storeSchema: 4, platform: 'ios' }))).status).toBe(201);
    expect(
      (await publish(update('1', new Date(now.getTime() + hour), { storeSchema: 6 }))).status,
    ).toBe(201);
  });

  it('refuses a manifest with wrong or missing files, and an update that exists', async () => {
    const id = randomUUID();
    const good = update('1', now, { id });
    const wrong = {
      ...good,
      files: [{ ...good.files[0], content: Buffer.from('x').toString('base64') }],
    };
    expect((await publish(wrong)).status).toBe(400);
    const missing = await publish({ ...good, files: [] });
    expect(missing.status).toBe(409);
    expect(await missing.json()).toMatchObject({ refused: 'missing file' });
    expect((await publish({ ...good, manifest: '{}' })).status).toBe(400);
    expect((await publish({ ...good, signature: 'not a signature' })).status).toBe(400);
    expect((await publish(good)).status).toBe(201);
    const again = await publish(update('1', new Date(now.getTime() + hour), { id }));
    expect(again.status).toBe(409);
    expect(await again.json()).toMatchObject({ refused: 'exists' });
    // A later update may name the files that the API already has without sending them.
    const reuse = update('1', new Date(now.getTime() + 2 * hour), {
      bundle: `bundle of ${now.toISOString()}`,
    });
    expect((await publish({ ...reuse, files: [] })).status).toBe(201);
  });

  it('lets only staff publish and list updates', async () => {
    await invite(api, 'tester@example.org');
    const learner = await signedIn(api, 'tester@example.org');
    expect((await adminRequest(api, learner, 'POST', '/updates', update('1', now))).status).toBe(
      403,
    );
    expect((await adminRequest(api, learner, 'GET', '/updates')).status).toBe(403);
    expect((await adminRequest(api, owner, 'GET', `/updates/${randomUUID()}`)).status).toBe(404);
  });
});
