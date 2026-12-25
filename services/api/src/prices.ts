// The price table (SWR-API-033), which the business owner sets in the admin
// (SWR-ADM-016). Each price includes Swedish VAT of 25% and is kept in öre
// (ADR-007, section 5). Orders take their amount only from this table
// (SWR-API-034).
import { accessPeriods } from '@teoriproffs/core';
import { and, eq } from 'drizzle-orm';
import { z } from 'zod';

import { productIn, productsOf, type Catalogue } from './catalogue.ts';
import type { Database } from './db/database.ts';
import { prices } from './db/schema.ts';

/** The currency of the pilot's prices. Prices in other currencies follow with SWR-API-054. */
const currency = 'SEK';

/** The VAT in a price that includes Swedish VAT of 25%, rounded to the nearest öre. */
export function vatIn(amount: number): number {
  return Math.round(amount / 5);
}

/** A price as the business owner sets it: at least 1 krona and at most 10,000 kronor. */
export const priceRequest = z.object({
  product: z.string().min(1).max(100),
  months: z.literal(accessPeriods, { error: 'must be 1, 3 or 12' }),
  /** The price with VAT in öre. */
  amount: z
    .number()
    .int({ error: 'must be a whole number of öre' })
    .min(100, { error: 'must be at least 1 krona' })
    .max(1_000_000, { error: 'must be at most 10,000 kronor' }),
});

/** The price of a product for an access period, or null while it has none. */
export interface PriceView {
  product: string;
  kind: 'package' | 'bundle';
  /** The packages that a purchase gives access to. */
  packages: string[];
  months: number;
  /** The price with VAT in öre, or null while the product has no price for the period. */
  amount: number | null;
  vat: number | null;
  currency: string;
  changedAt: string | null;
}

/** Sets the price of a product for an access period, or refuses a product that the catalogue lacks. */
export async function setPrice(
  db: Database,
  catalogue: Catalogue,
  request: z.output<typeof priceRequest>,
  now: Date,
): Promise<PriceView | 'unknown product'> {
  const product = productIn(catalogue, request.product);
  if (product === undefined) return 'unknown product';
  const values = { amount: request.amount, currency, changedAt: now };
  await db
    .insert(prices)
    .values({ product: product.id, months: request.months, ...values })
    .onConflictDoUpdate({ target: [prices.product, prices.months], set: values });
  return {
    product: product.id,
    kind: product.kind,
    packages: product.packages,
    months: request.months,
    amount: request.amount,
    vat: vatIn(request.amount),
    currency,
    changedAt: now.toISOString(),
  };
}

/** Every product of the catalogue for each access period, with its price or null. */
export async function priceList(db: Database, catalogue: Catalogue): Promise<PriceView[]> {
  const rows = await db.select().from(prices);
  return productsOf(catalogue).flatMap((product) =>
    accessPeriods.map((months): PriceView => {
      const row = rows.find((each) => each.product === product.id && each.months === months);
      return {
        product: product.id,
        kind: product.kind,
        packages: product.packages,
        months,
        amount: row?.amount ?? null,
        vat: row === undefined ? null : vatIn(row.amount),
        currency: row?.currency ?? currency,
        changedAt: row?.changedAt.toISOString() ?? null,
      };
    }),
  );
}

/** The price of a product for an access period, or undefined while it has none. */
export async function priceOf(
  db: Database,
  product: string,
  months: number,
): Promise<{ amount: number; currency: string } | undefined> {
  const [row] = await db
    .select({ amount: prices.amount, currency: prices.currency })
    .from(prices)
    .where(and(eq(prices.product, product), eq(prices.months, months)));
  return row;
}
