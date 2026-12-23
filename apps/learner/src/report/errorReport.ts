// The error report of a question (SWR-APP-053, D-118), which the report screen
// and the report sheet of a practice session (S20) share.
import { queueReport, type Database, type StoredQuestion } from '@teoriproffs/local-store';
import { getRandomBytes } from 'expo-crypto';

import type { Language } from '../i18n/languages';

/** The categories of an error report (D-118), as the API takes them. */
export const reportCategories = [
  'wrong-answer',
  'explanation',
  'translation',
  'image',
  'other',
] as const;
export type ReportCategory = (typeof reportCategories)[number];

/** The longest comment (SWR-APP-053). */
export const maxComment = 500;

const idBytes = 10;

/**
 * Keeps the report on the device, with the question ID, the content version
 * and the content language shown, until the next sync sends it (SWR-APP-054).
 */
export function sendReport(
  db: Database,
  question: StoredQuestion,
  language: Language,
  category: ReportCategory,
  comment: string,
): void {
  queueReport(
    db,
    {
      kind: 'error-report',
      report: {
        questionId: question.id,
        contentVersion: question.version,
        contentLanguage: language,
        category,
        comment: comment.trim(),
      },
    },
    { now: Date.now(), random: getRandomBytes(idBytes) },
  );
}
