// The receipt as a file (SWR-APP-330, SWR-APP-331), as settings.js in
// docs/06-ux/mockups/src/home draws it (S51, D-207): one page of A4 with who
// sells and who buys, the purchase with its VAT, how it was paid, and what the
// buyer agreed to. The law asks for that confirmation in a form that the buyer
// can keep (lag 2005:59, 2 kap. 4 §).
import type { DevicePurchase } from '@teoriproffs/local-store';

import { swedishDay, swedishTime, writtenDate } from '../dates';
import { checkUpTo, laneUpTo, rightEdgeUpTo, roadUpTo } from '../design/logo';
import { logoColours } from '../design/tokens';
import { directionOf } from '../i18n/languages';
import { guaranteeDays } from '../purchase/guarantee';

import {
  dayWords,
  lastDayOfPurchase,
  moneyWords,
  paidWithWords,
  periodWords,
  vatPercent,
  type Words,
} from './purchaseWords';

/**
 * Who sells Hela vägen, line by line. Before the launch the company's name,
 * registration number, address and email address take its place (#346). Until
 * then every purchase is a test in which no money moves.
 */
const seller: readonly string[] = ['Teoriproffs'];

/** A page of A4 in points, which is what a printer counts in. */
export const page = { width: 595, height: 842 } as const;

/** Writes a text into HTML, where these signs mean something else. */
function plain(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

/** The name of the file, such as "Kvitto Teoriproffs 2026-12-20". */
export function fileName({ t }: Words, { orderedAt, paidAt }: DevicePurchase): string {
  return t('receipts.file.name', { day: swedishDay(paidAt ?? orderedAt) });
}

/** The mark of the app, as on the paper receipt. */
const mark = `<svg viewBox="0 0 48 48"><rect x=".55" y=".55" width="46.9" height="46.9" rx="12.4" fill="#ffffff" stroke="#e7dfd1" stroke-width="1.1"/><g transform="translate(-4.24 10.71) scale(.10026)"><path d="${checkUpTo(1, 1)}" fill="${logoColours.navy}"/><path d="${roadUpTo(1)}" fill="${logoColours.green}"/><path d="${laneUpTo(1, 0)}" fill="${logoColours.lines}"/><path d="${rightEdgeUpTo(1)}" fill="${logoColours.navy}"/></g></svg>`;

/** A length on a page that is 793 wide, as A4 is in the pixels of a print on Android. */
const u = (length: number) => `calc(${String(length)} * var(--u))`;

/**
 * The look of the page. Each phone counts the pixels of a print in its own
 * way, so every length follows the width that the page gets, and the page
 * looks the same on them all. A web view that is too old for that counts as
 * Android does.
 */
const style = `
  @page { margin: 0; }
  * { box-sizing: border-box; margin: 0; }
  body { container-type: inline-size; --u: 1px; background: #ffffff; -webkit-print-color-adjust: exact; }
  @supports (width: 1cqw) { body { --u: calc(100cqw / 793); } }
  main { padding: ${u(56)} ${u(60)}; color: #1e2a3b;
    font: ${u(20)}/1.45 Roboto, -apple-system, 'Helvetica Neue', sans-serif; }
  .top { display: flex; align-items: center; gap: ${u(16)}; font-size: ${u(27)}; font-weight: 600; }
  .top svg { flex: none; width: ${u(68)}; height: ${u(68)}; }
  h1 { margin-inline-start: auto; font-size: ${u(42)}; line-height: 1.25; font-weight: 600; }
  .who { display: flex; justify-content: space-between; gap: ${u(24)}; margin-top: ${u(44)}; white-space: nowrap; }
  .who .buyer { min-width: 0; white-space: normal; overflow-wrap: anywhere; }
  .who small { display: block; font-size: ${u(16)}; color: #4a5568; }
  .lines { margin-top: ${u(44)}; border-top: ${u(2)} solid #1e2a3b; }
  .lines div { display: flex; justify-content: space-between; gap: ${u(24)}; padding: ${u(5)} 0; }
  .lines div:first-child { padding-top: ${u(18)}; font-weight: 600; }
  .lines .sum { margin-top: ${u(14)}; padding: ${u(16)} 0; border: solid #d9d0c1; border-width: ${u(1)} 0;
    font-size: ${u(25)}; font-weight: 600; }
  p { margin-top: ${u(14)}; }
  .paid { margin-top: ${u(26)}; }
  h2 { margin-top: ${u(40)}; font-size: ${u(23)}; line-height: 1.4; font-weight: 600; }
  h2 + p { margin-top: ${u(8)}; }
`;

/** The receipt of a purchase that has been paid, as a page of HTML that the phone prints to a file. */
export function receiptHtml(words: Words, purchase: DevicePurchase, buyer: string): string {
  const { t, language } = words;
  const { amount, vat, number, orderedAt, paidAt, refundedAt, soldBy, test } = purchase;
  const at = paidAt ?? orderedAt;
  const day = dayWords(words, at);
  const time = swedishTime(at, language);
  const lastDay = lastDayOfPurchase(purchase);
  const rows = (lines: readonly string[]) => lines.map(plain).join('<br>');
  const line = (name: string, value: string) =>
    `<div><span>${plain(name)}</span><span>${plain(value)}</span></div>`;
  const paid =
    soldBy === 'web'
      ? t('receipts.file.paidOnWeb', { day, time })
      : t('receipts.file.paidWith', { way: paidWithWords(words, purchase), day, time });
  const back =
    typeof refundedAt === 'number'
      ? t('receipts.file.refunded', { day: dayWords(words, refundedAt) })
      : undefined;
  const says = [paid, back, test ? t('receipts.file.noMoney') : undefined].filter(
    (text) => text !== undefined,
  );
  return `<!DOCTYPE html>
<html lang="${language}" dir="${directionOf(language)}">
<head><meta charset="utf-8"><title>${plain(fileName(words, purchase))}</title><style>${style}</style></head>
<body><main>
  <div class="top">${mark}<span>Teoriproffs</span><h1>${plain(t('receipts.receipt'))}</h1></div>
  <div class="who">
    <div><small>${plain(t('receipts.file.seller'))}</small>${rows(seller)}</div>
    <div class="buyer"><small>${plain(t('receipts.file.buyer'))}</small>${plain(buyer)}</div>
    <div><small>${plain(t('receipts.number'))}</small>${rows([number, day, t('receipts.file.clock', { time })])}</div>
  </div>
  <div class="lines">
    ${line(t('receipts.file.item', { period: periodWords(words, purchase) }), moneyWords(words, amount - vat, true))}
    ${lastDay === undefined ? '' : line(t('receipts.file.until', { date: writtenDate(lastDay, language) }), '')}
    ${line(t('receipts.file.vat', { percent: vatPercent(purchase) }), moneyWords(words, vat, true))}
    <div class="sum"><span>${plain(t('receipts.total'))}</span><span>${plain(moneyWords(words, amount, true))}</span></div>
  </div>
  <p class="paid">${rows(says)}</p>
  <h2>${plain(t('receipts.file.holds'))}</h2>
  <p>${plain(t('receipts.file.renews'))}</p>
  <p>${plain(t('receipts.file.withdrawal'))}</p>
  <p>${plain(t('receipts.file.guarantee', { days: guaranteeDays }))}</p>
</main></body>
</html>`;
}
