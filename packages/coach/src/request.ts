import type {
  DocumentBlockParam,
  MessageCreateParamsStreaming,
  MessageParam,
} from '@anthropic-ai/sdk/resources/messages';
import type { ContentRelease, Question } from '@teoriproffs/content-schema';

import { grounding, type DocumentSource } from './grounding.ts';
import { coachInstructions } from './instructions.ts';
import { removeContactDetails } from './privacy.ts';
import type { CoachQuestion } from './protocol.ts';

/** How the gateway calls the model. */
export interface ModelSettings {
  /** The model, or on Bedrock its inference profile, for example eu.anthropic.claude-haiku-5-5. */
  model: string;
  /** The most tokens of one answer. */
  maxTokens: number;
  /**
   * Thinking stays off while the coach passes the quality gate without it,
   * and is otherwise adaptive at the lowest effort that passes (ADR-005,
   * section 2).
   */
  thinking: { type: 'disabled' } | { type: 'adaptive'; effort: 'low' | 'medium' | 'high' };
}

/** The model of the pilot: Claude Haiku 5.5 through Bedrock's EU inference profile (ADR-005, D-105). */
export const pilotModel: ModelSettings = {
  model: 'eu.anthropic.claude-haiku-5-5',
  maxTokens: 1024,
  thinking: { type: 'disabled' },
};

/** An earlier question of the same conversation, with the coach's answer. */
export interface CoachTurn {
  question: string;
  answer: string;
}

/** A model request, with the source of each of its documents by document index. */
export interface ModelRequest {
  params: MessageCreateParamsStreaming;
  documents: readonly DocumentSource[];
}

/** Lets the model cache everything up to the block that carries it (ADR-005, section 2). */
const cachePoint = { type: 'ephemeral' } as const;

/**
 * Builds the model request for a coach question that passed the check
 * (SWR-AI-002). It holds the fixed instructions, the documents with the
 * explanations and the provisions, the practice question with its options,
 * the earlier turns of the conversation and the new question, and nothing
 * else: no account ID, name or contact detail of the learner (SWR-AI-022).
 * Every text of the learner passes through removeContactDetails
 * (SWR-AI-023).
 *
 * The documents and the practice question open the first user message, so
 * that every turn of a conversation starts with the same blocks and reuses
 * the cache. Citations are on for every document, as the API requires them
 * on all documents or on none. The request sets no temperature, which the
 * API no longer accepts.
 */
export function modelRequest(
  settings: ModelSettings,
  release: ContentRelease,
  question: Question,
  coachQuestion: CoachQuestion,
  earlierTurns: readonly CoachTurn[],
): ModelRequest {
  const sources = grounding(release, question, coachQuestion.language);
  const documents = sources.documents.map(({ title, text }): DocumentBlockParam => ({
    type: 'document',
    source: { type: 'text', media_type: 'text/plain', data: text },
    title,
    citations: { enabled: true },
  }));

  const messages: MessageParam[] = [];
  const questions = [...earlierTurns.map((turn) => turn.question), coachQuestion.text];
  for (const [index, text] of questions.entries()) {
    const learnerText = removeContactDetails(text);
    messages.push(
      index === 0
        ? {
            role: 'user',
            content: [
              ...documents,
              { type: 'text', text: sources.question, cache_control: cachePoint },
              { type: 'text', text: learnerText },
            ],
          }
        : { role: 'user', content: learnerText },
    );
    const answer = earlierTurns[index]?.answer;
    if (answer !== undefined) messages.push({ role: 'assistant', content: answer });
  }

  const thinking =
    settings.thinking.type === 'disabled'
      ? { thinking: { type: 'disabled' as const } }
      : {
          thinking: { type: 'adaptive' as const },
          output_config: { effort: settings.thinking.effort },
        };

  return {
    params: {
      model: settings.model,
      max_tokens: settings.maxTokens,
      stream: true,
      system: [
        {
          type: 'text',
          text: coachInstructions(release.package, coachQuestion.language),
          cache_control: cachePoint,
        },
      ],
      messages,
      ...thinking,
    },
    documents: sources.documents.map(({ source }) => source),
  };
}
