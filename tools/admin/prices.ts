// The price table in the admin (SWR-ADM-016): the business owner sets the
// price with VAT of each package, and of the bundle of a country with more
// than one, for 1, 3 and 12 months. The API's orders take their amount only
// from this table (SWR-API-034).
import type { PriceView } from '@teoriproffs/api';

import type { AdminIo } from './admin.ts';
import type { AdminClient } from './client.ts';

/** The client with the stored session, or undefined after telling how to sign in. */
type SignedIn = () => Promise<AdminClient | undefined>;

/** An amount in öre as kronor with two decimals, such as 349.00. */
function kronor(amount: number): string {
  return `${String(Math.trunc(amount / 100))}.${String(amount % 100).padStart(2, '0')}`;
}

/** A price in kronor, such as 349, 349.5 or 349,50, in öre. */
function oreIn(text: string): number | undefined {
  const match = /^(\d{1,5})(?:[.,](\d{1,2}))?$/.exec(text);
  if (match === null) return undefined;
  return Number(match[1]) * 100 + Number((match[2] ?? '0').padEnd(2, '0'));
}

/** An access period, such as " 1 month" or "12 months", with the numbers in line. */
function period(months: number): string {
  return `${String(months).padStart(2)} ${months === 1 ? 'month' : 'months'}`;
}

function priceLine(price: PriceView, width: number): string {
  const label = `${price.product.padEnd(width)}  ${period(price.months).padEnd('12 months'.length)}`;
  if (price.amount === null) return `${label}  no price`;
  return `${label}  ${kronor(price.amount)} ${price.currency}, of which VAT ${kronor(price.vat ?? 0)}`;
}

/** Shows the price of every package and country bundle for each access period. */
export async function showPrices(
  args: readonly string[],
  io: AdminIo,
  signedIn: SignedIn,
): Promise<number> {
  if (args.length > 0) {
    io.print('Usage: pnpm admin prices');
    return 2;
  }
  const client = await signedIn();
  if (client === undefined) return 2;
  const prices = await client.prices();
  const width = Math.max(...prices.map((price) => price.product.length));
  for (const price of prices) io.print(priceLine(price, width));
  for (const bundle of prices.filter((price) => price.kind === 'bundle' && price.months === 3)) {
    io.print(`${bundle.product} gives access to ${bundle.packages.join(', ')}.`);
  }
  return 0;
}

/** Sets the price with VAT of a package or a country bundle for an access period. */
export async function setPrice(
  args: readonly string[],
  io: AdminIo,
  signedIn: SignedIn,
): Promise<number> {
  const [product, months, price, ...rest] = args;
  const amount = price === undefined ? undefined : oreIn(price);
  if (
    product === undefined ||
    rest.length > 0 ||
    (months !== '1' && months !== '3' && months !== '12') ||
    amount === undefined
  ) {
    io.print('Usage: pnpm admin price <package or bundle> <1, 3 or 12> <kronor with VAT>');
    return 2;
  }
  const client = await signedIn();
  if (client === undefined) return 2;
  const set = await client.setPrice({ product, months: Number(months), amount });
  io.print(
    `${set.product} costs ${kronor(amount)} ${set.currency} for ${period(set.months).trim()}, of which VAT ${kronor(set.vat ?? 0)}.`,
  );
  return 0;
}
