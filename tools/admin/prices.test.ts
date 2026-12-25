// The prices in the admin (SWR-ADM-016): the business owner sets the price
// of each package and of the country bundle for 1, 3 and 12 months, and a
// purchase of the bundle gives every package of the country access for the
// bundle's period (SWR-API-033, SWR-API-038). A stand-in answers for Mollie.
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { addStaff, mollie, schema } from '@teoriproffs/api';
import {
  fakeMollie,
  invite,
  lastCode,
  signedIn,
  testApi,
  type FakeMollie,
  type TestApi,
} from '@teoriproffs/api/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { runAdmin, type AdminIo } from './admin.ts';

// Each test starts the API on a new PGlite database, which can take several
// seconds on a busy machine.
vi.setConfig({ testTimeout: 30_000, hookTimeout: 30_000 });

// 10:00 in Stockholm on 10 February 2027.
const now = new Date('2027-02-10T09:00:00Z');
const apiUrl = 'https://api.teoriproffs.example';
const catalogue = [
  { id: 'se-b', country: 'SE', licenceCategory: 'B' },
  { id: 'se-am', country: 'SE', licenceCategory: 'AM' },
];
let api: TestApi;
let stand: FakeMollie;
let folder: string;
let printed: string[];
let io: AdminIo;

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'], now });
  stand = fakeMollie();
  api = await testApi({
    catalogue,
    payments: {
      provider: mollie({ apiKey: stand.apiKey, fetch: stand.fetch }),
      webhookUrl: `${apiUrl}/api/payments/webhook`,
      resultUrl: 'https://teoriproffs.example/kop/resultat',
      checkoutUrl: 'https://teoriproffs.example/kop',
    },
  });
  await addStaff(api.db, 'owner@example.org', now);
  folder = await mkdtemp(path.join(tmpdir(), 'teoriproffs-prices-'));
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
  await api.close();
  await rm(folder, { recursive: true, force: true });
});

/** Runs a command and returns its exit code and what it printed. */
async function admin(...args: string[]): Promise<{ code: number; output: string }> {
  printed = [];
  const code = await runAdmin(args, io);
  return { code, output: printed.join('\n') };
}

/** Buys a product for the tester as the app and the web checkout do, and returns Mollie's payment ID. */
async function buy(learner: string, product: string, months: number): Promise<string> {
  const tokenResponse = await api.app.request('/api/checkout-tokens', {
    method: 'POST',
    headers: { authorization: `Bearer ${learner}` },
  });
  const { token } = (await tokenResponse.json()) as { token: string };
  const response = await api.app.request('/api/orders', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ checkoutToken: token, product, months }),
  });
  expect(response.status).toBe(201);
  const [order] = await api.db.select().from(schema.orders);
  if (order?.paymentId === undefined || order.paymentId === null) {
    throw new Error('The order has no payment.');
  }
  return order.paymentId;
}

describe('the prices (SWR-API-033, SWR-API-038, SWR-ADM-016)', () => {
  it('TC-API-021 stores the prices set in the admin, and the 3-month bundle gives every package of the country 3 months', async () => {
    const prices = {
      'se-b': ['199', '349', '599'],
      'se-am': ['149', '249', '449'],
      'se-bundle': ['249', '449', '699,50'],
    };
    for (const [product, amounts] of Object.entries(prices)) {
      for (const [index, months] of ['1', '3', '12'].entries()) {
        expect((await admin('price', product, months, amounts[index] ?? '')).code).toBe(0);
      }
    }
    expect(await admin('price', 'se-bundle', '3', '449')).toEqual({
      code: 0,
      output: 'se-bundle costs 449.00 SEK for 3 months, of which VAT 89.80.',
    });
    expect((await admin('price', 'se-b', '1', '199')).output).toBe(
      'se-b costs 199.00 SEK for 1 month, of which VAT 39.80.',
    );
    expect((await admin('prices')).output.split('\n')).toEqual([
      'se-b        1 month   199.00 SEK, of which VAT 39.80',
      'se-b        3 months  349.00 SEK, of which VAT 69.80',
      'se-b       12 months  599.00 SEK, of which VAT 119.80',
      'se-am       1 month   149.00 SEK, of which VAT 29.80',
      'se-am       3 months  249.00 SEK, of which VAT 49.80',
      'se-am      12 months  449.00 SEK, of which VAT 89.80',
      'se-bundle   1 month   249.00 SEK, of which VAT 49.80',
      'se-bundle   3 months  449.00 SEK, of which VAT 89.80',
      'se-bundle  12 months  699.50 SEK, of which VAT 139.90',
      'se-bundle gives access to se-b, se-am.',
    ]);

    // A tester buys the 3-month bundle in test mode and pays at 10:05.
    await invite(api, 'tester@example.org', { accessEndsOn: '2027-03-31' });
    const learner = await signedIn(api, 'tester@example.org');
    const paymentId = await buy(learner, 'se-bundle', 3);
    expect(stand.payment(paymentId).amount).toEqual({ currency: 'SEK', value: '449.00' });
    stand.pay(paymentId, new Date('2027-02-10T09:05:00Z'));
    const webhook = await api.app.request('/api/payments/webhook', {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: `id=${paymentId}`,
    });
    expect(webhook.status).toBe(200);
    const purchased = (await api.db.select().from(schema.entitlements))
      .filter((entitlement) => entitlement.source === 'web-purchase')
      .map((entitlement) => [entitlement.package, entitlement.endsOn]);
    expect(purchased).toEqual([
      ['se-b', '2027-05-10'],
      ['se-am', '2027-05-10'],
    ]);
  });

  it('refuses a price that is not one, and a product that the catalogue lacks', async () => {
    const usage = 'Usage: pnpm admin price <package or bundle> <1, 3 or 12> <kronor with VAT>';
    expect(await admin('price', 'se-b', '6', '100')).toEqual({ code: 2, output: usage });
    expect(await admin('price', 'se-b', '3', '12.345')).toEqual({ code: 2, output: usage });
    expect(await admin('price', 'se-b', '3')).toEqual({ code: 2, output: usage });
    expect(await admin('price', 'se-x', '3', '100')).toEqual({
      code: 1,
      output: 'Error: There is no package or bundle se-x.',
    });
    const cheap = await admin('price', 'se-b', '3', '0.50');
    expect(cheap.code).toBe(1);
    expect(cheap.output).toMatch(/^Error: Invalid price\.\n.*must be at least 1 krona/s);
    expect(await admin('prices', 'se-b')).toEqual({ code: 2, output: 'Usage: pnpm admin prices' });
  });
});
