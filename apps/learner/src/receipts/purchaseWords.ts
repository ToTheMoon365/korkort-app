// What a purchase is, cost and gave, in words, for its row in the settings
// (S24), its receipt (S51) and the receipt's file. The day and the time are
// those in Sweden (SWR-APP-328).
import type { DevicePurchase } from '@teoriproffs/local-store';
import type { TFunction } from 'i18next';

import { swedishDay, writtenDate } from '../dates';
import type { Language } from '../i18n/languages';

/** The words of a purchase: how to say them, and in which language. */
export interface Words {
  t: TFunction;
  language: Language;
}

/** What a receipt says that the purchase is (SWR-APP-329). */
type PurchaseState = 'paid' | 'waiting' | 'refunded' | 'test';

export function stateOf({ status, refundedAt, test }: DevicePurchase): PurchaseState {
  if (status === 'waiting') return 'waiting';
  if (typeof refundedAt === 'number') return 'refunded';
  return test ? 'test' : 'paid';
}

/**
 * An amount in the currency's minor unit, such as "349 kr" or "69,80 kr", with
 * the digits of the offer's prices in every language. `exact` writes the whole
 * amounts with their decimals too, as the lines of a file do.
 */
export function moneyWords({ t, language }: Words, amount: number, exact = false): string {
  const whole = amount % 100 === 0 && !exact;
  const price = new Intl.NumberFormat(`${language}-u-nu-latn`, {
    minimumFractionDigits: whole ? 0 : 2,
    maximumFractionDigits: whole ? 0 : 2,
  }).format(amount / 100);
  return t('purchase.price', { price });
}

/** The VAT of a price in per cent, such as 25. */
export function vatPercent({ amount, vat }: DevicePurchase): number {
  return Math.round((vat / (amount - vat)) * 100);
}

/** The day in Sweden at a time, written out, such as "20 december 2026". */
export function dayWords({ language }: Words, time: number): string {
  return writtenDate(swedishDay(time), language);
}

/** The access period of a purchase, such as "3 månader". */
export function periodWords({ t }: Words, { months }: DevicePurchase): string {
  return t('purchase.months', { count: months });
}

/** What holds for a purchase, in the line of its row (SWR-APP-327). */
export function purchaseLine(words: Words, purchase: DevicePurchase): string {
  const { t } = words;
  const { status, amount, orderedAt, paidAt, refundedAt } = purchase;
  if (status === 'waiting') return t('receipts.waits');
  if (typeof refundedAt === 'number') {
    return t('receipts.refundedOn', { date: dayWords(words, refundedAt) });
  }
  return t('receipts.priceAndDay', {
    price: moneyWords(words, amount),
    date: dayWords(words, paidAt ?? orderedAt),
  });
}

/** The app stores, with the page on which each shows what someone has bought (SWR-APP-333). */
const stores: Readonly<Record<string, { name: string; purchases: string }>> = {
  'app-store': { name: 'App Store', purchases: 'https://reportaproblem.apple.com' },
  'google-play': {
    name: 'Google Play',
    purchases: 'https://play.google.com/store/account/orderhistory',
  },
};

/** The store in which the learner paid, or undefined for a purchase anywhere else. */
export function storeOf({ soldBy }: DevicePurchase) {
  return stores[soldBy];
}

/** Where the learner paid. A seller that this version of the app does not know says its own name. */
export function paidWithWords({ t }: Words, purchase: DevicePurchase): string {
  if (purchase.soldBy === 'web') return t('receipts.web');
  return storeOf(purchase)?.name ?? purchase.soldBy;
}

/**
 * The last day that the access has, or had: that of the period, or the day of
 * the refund, on which the access ended. Undefined while the purchase waits.
 */
export function lastDayOfPurchase({ endsOn, refundedAt }: DevicePurchase): string | undefined {
  return typeof refundedAt === 'number' ? swedishDay(refundedAt) : (endsOn ?? undefined);
}
