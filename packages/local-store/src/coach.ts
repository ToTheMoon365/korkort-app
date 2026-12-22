// The coach's history on the device (SWR-APP-233, D-179): each answered
// coach question with the coach's answer and the provisions that it cites,
// so that the coach shows them when it opens for the practice question
// again, and the learner need not spend another question on it. It stays
// on the device in the pilot (PD-031).
import type { Database } from './database.ts';

/** A coach question of the learner with the coach's whole answer. */
export interface CoachExchange {
  question: string;
  answer: string;
  /** The IDs of the provisions that the answer cites, in the order that they arrived. */
  sources: string[];
  /** Whether the test coach of a development build gave the answer, whose fixed text no AI wrote (D-177). */
  preview: boolean;
  /** When the learner asked, in milliseconds since 1970. */
  askedAt: number;
}

/** Keeps an answered coach question about the practice question. */
export function saveCoachExchange(
  db: Database,
  packageId: string,
  questionId: string,
  exchange: CoachExchange,
): void {
  db.runSync(
    `INSERT INTO coach_exchanges (package, question_id, asked_at, question, answer, sources, preview)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      packageId,
      questionId,
      exchange.askedAt,
      exchange.question,
      exchange.answer,
      JSON.stringify(exchange.sources),
      exchange.preview ? 1 : 0,
    ],
  );
}

/** The IDs in a stored list of provisions, or none if the list cannot be read. */
function sourcesOf(text: string): string[] {
  try {
    const value: unknown = JSON.parse(text);
    return Array.isArray(value) ? value.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

interface ExchangeRow {
  asked_at: number;
  question: string;
  answer: string;
  sources: string;
  preview: number;
}

function exchangeOf(row: ExchangeRow): CoachExchange {
  return {
    question: row.question,
    answer: row.answer,
    sources: sourcesOf(row.sources),
    preview: row.preview === 1,
    askedAt: row.asked_at,
  };
}

/** The answered coach questions about the practice question, oldest first. */
export function coachExchanges(
  db: Database,
  packageId: string,
  questionId: string,
): CoachExchange[] {
  return db
    .getAllSync<ExchangeRow>(
      `SELECT asked_at, question, answer, sources, preview FROM coach_exchanges
       WHERE package = ? AND question_id = ? ORDER BY asked_at, id`,
      [packageId, questionId],
    )
    .map(exchangeOf);
}

/** The coach exchanges about one practice question, oldest first. */
export interface CoachConversation {
  questionId: string;
  exchanges: CoachExchange[];
}

/** When the learner last asked the coach in a conversation. */
function lastAsked(conversation: CoachConversation): number {
  return conversation.exchanges.at(-1)?.askedAt ?? 0;
}

/**
 * The coach conversations of the package, one for each practice question,
 * the one with the latest exchange first (SWR-APP-235, D-180).
 */
export function coachConversations(db: Database, packageId: string): CoachConversation[] {
  const rows = db.getAllSync<ExchangeRow & { question_id: string }>(
    `SELECT question_id, asked_at, question, answer, sources, preview FROM coach_exchanges
     WHERE package = ? ORDER BY asked_at, id`,
    [packageId],
  );
  const byQuestion = new Map<string, CoachExchange[]>();
  for (const row of rows) {
    const exchanges = byQuestion.get(row.question_id) ?? [];
    exchanges.push(exchangeOf(row));
    byQuestion.set(row.question_id, exchanges);
  }
  return [...byQuestion]
    .map(([questionId, exchanges]) => ({ questionId, exchanges }))
    .sort((a, b) => lastAsked(b) - lastAsked(a));
}
