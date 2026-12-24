// The coach's conversations as AI-coachen shows them (S45, D-180): each
// conversation with its practice question and whether it is about road
// signs, and the search and the choices that narrow them.
import {
  coachConversations,
  publishedQuestions,
  publishedRoadSigns,
  type CoachConversation,
  type CoachExchange,
  type Database,
  type StoredQuestion,
  type StoredRoadSign,
} from '@teoriproffs/local-store';

import { textIn } from '../i18n/contentText';
import type { Language } from '../i18n/languages';

/** A coach conversation with its practice question (SWR-APP-235). */
export interface Conversation {
  question: StoredQuestion;
  /** The learner's coach questions with the coach's answers, oldest first. */
  exchanges: CoachExchange[];
  /** When the learner last asked the coach about the question, in milliseconds since 1970. */
  lastAsked: number;
  /** Whether the question is about road signs (SWR-APP-238). */
  aboutRoadSigns: boolean;
}

/** A provision by its name, number and section, as the content schema matches a provision to a source. */
function provisionKey(source: { name: string; number: string; section: string }): string {
  return JSON.stringify([source.name, source.number, source.section]);
}

/**
 * Tells whether a question is about road signs (SWR-APP-238, D-180): its
 * picture or the picture of one of its options is a road sign of the
 * package, or it cites a provision that a road sign of the package cites.
 * The questions need no field of their own, so the rule holds for every
 * bank as it is imported.
 */
export function roadSignRule(
  signs: readonly StoredRoadSign[],
): (question: StoredQuestion) => boolean {
  const images = new Set(signs.map((sign) => sign.image));
  const provisions = new Set(signs.flatMap((sign) => sign.sources.map(provisionKey)));
  return (question) =>
    (question.media?.type === 'image' && images.has(question.media.file)) ||
    question.options.some(
      (option) => option.image !== undefined && images.has(option.image.file),
    ) ||
    question.sources.some((source) => provisions.has(provisionKey(source)));
}

/**
 * The conversations whose practice question is in the package on the phone,
 * the one with the latest exchange first. A conversation about a question
 * that a later release withdrew stays in the store, but does not show.
 */
export function conversationsOf(
  conversations: readonly CoachConversation[],
  questions: readonly StoredQuestion[],
  signs: readonly StoredRoadSign[],
): Conversation[] {
  const byId = new Map(questions.map((question) => [question.id, question]));
  const aboutRoadSigns = roadSignRule(signs);
  return conversations.flatMap(({ questionId, exchanges }) => {
    const question = byId.get(questionId);
    const last = exchanges.at(-1);
    if (question === undefined || last === undefined) return [];
    return [
      { question, exchanges, lastAsked: last.askedAt, aboutRoadSigns: aboutRoadSigns(question) },
    ];
  });
}

/** The coach conversations of the package from the store on the phone. */
export function readConversations(db: Database, packageId: string): Conversation[] {
  return conversationsOf(
    coachConversations(db, packageId),
    publishedQuestions(db, packageId),
    publishedRoadSigns(db, packageId),
  );
}

/** A choice of AI-coachen (SWR-APP-237). */
export type Choice = { kind: 'all' } | { kind: 'road-signs' } | { kind: 'test-area'; id: string };

/**
 * The choices of AI-coachen (SWR-APP-237): all of them, the conversations
 * about road signs when there are any, and each test area that has
 * conversations, in the package's order. The page opened from Vägmärken
 * keeps its choice of road signs while it has none, so that it can say so.
 */
export function choicesOf(
  conversations: readonly Conversation[],
  testAreas: readonly { id: string }[],
  kept?: Choice,
): Choice[] {
  const roadSigns = kept?.kind === 'road-signs' || conversations.some((one) => one.aboutRoadSigns);
  return [
    { kind: 'all' },
    ...(roadSigns ? [{ kind: 'road-signs' } as const] : []),
    ...testAreas
      .filter((area) => conversations.some((one) => one.question.testArea === area.id))
      .map((area) => ({ kind: 'test-area', id: area.id }) as const),
  ];
}

/** Whether two choices are the same. */
export function sameChoice(a: Choice, b: Choice): boolean {
  return a.kind === b.kind && (a.kind !== 'test-area' || (b.kind === 'test-area' && a.id === b.id));
}

/** Whether a conversation belongs to a choice. */
export function inChoice(conversation: Conversation, choice: Choice): boolean {
  switch (choice.kind) {
    case 'all':
      return true;
    case 'road-signs':
      return conversation.aboutRoadSigns;
    case 'test-area':
      return conversation.question.testArea === choice.id;
  }
}

/**
 * Whether the practice question in the language shown, one of the learner's
 * questions or one of the coach's answers holds the search text, regardless
 * of capital letters (SWR-APP-236). An empty search holds every
 * conversation.
 */
export function matches(conversation: Conversation, search: string, language: Language): boolean {
  const wanted = search.trim().toLocaleLowerCase();
  if (wanted === '') return true;
  const texts = [
    textIn(conversation.question.text, language).text,
    ...conversation.exchanges.flatMap((exchange) => [exchange.question, exchange.answer]),
  ];
  return texts.some((text) => text.toLocaleLowerCase().includes(wanted));
}
