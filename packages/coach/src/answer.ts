import type {
  MessageDeltaUsage,
  RawMessageStreamEvent,
  StopReason,
  Usage,
} from '@anthropic-ai/sdk/resources/messages';

import type { DocumentSource } from './grounding.ts';

/** The tokens of one model call, split the way they are billed. */
export interface TokenUsage {
  /** Input after the last cache point, at the input price. */
  input: number;
  /** Input written to the cache for five minutes. */
  cacheWrite5m: number;
  /** Input written to the cache for an hour. */
  cacheWrite1h: number;
  /** Input read from the cache. */
  cacheRead: number;
  output: number;
}

/** A piece of the answer for the app. */
export type AnswerPart = { type: 'text'; text: string } | { type: 'source'; provisionId: string };

/** A citation that points to no document that the gateway sent (SWR-AI-003). */
export interface DroppedCitation {
  /** The type of the citation, for example char_location. */
  type: string;
  /** The document index that it gives, if it gives one. */
  documentIndex?: number;
}

/** Reads the event stream of one model answer. */
export interface AnswerReader {
  /** The parts of the answer that one event of the stream carries, in order. */
  read(event: RawMessageStreamEvent): AnswerPart[];
  /** The tokens of the call so far. */
  readonly usage: TokenUsage;
  /** Why the model stopped, once it has. */
  readonly stopReason: StopReason | null;
  /** The citations that were dropped, for the log. */
  readonly droppedCitations: readonly DroppedCitation[];
}

/**
 * Reads the event stream of one model answer for a request with the given
 * documents. Text becomes text parts. Each citation of a provision becomes
 * a source part with the provision ID, the first time the answer cites the
 * provision (SWR-AI-003). A citation of an explanation is valid but names
 * no provision, so it is left out. A citation of a document that was not
 * sent is dropped and kept for the log. Thinking is never passed on.
 *
 * The reader passes the values of an event on as they are. The gateway
 * checks every event against the event schema before it sends it
 * (SWR-AI-006).
 */
export function answerReader(documents: readonly DocumentSource[]): AnswerReader {
  let usage: TokenUsage = { input: 0, cacheWrite5m: 0, cacheWrite1h: 0, cacheRead: 0, output: 0 };
  let stopReason: StopReason | null = null;
  const droppedCitations: DroppedCitation[] = [];
  const cited = new Set<string>();

  function read(event: RawMessageStreamEvent): AnswerPart[] {
    switch (event.type) {
      case 'message_start':
        usage = withUsage(usage, event.message.usage);
        return [];
      case 'message_delta':
        usage = withUsage(usage, event.usage);
        stopReason = event.delta.stop_reason;
        return [];
      case 'content_block_start':
        return event.content_block.type === 'text' && event.content_block.text !== ''
          ? [{ type: 'text', text: event.content_block.text }]
          : [];
      case 'content_block_delta': {
        const { delta } = event;
        if (delta.type === 'text_delta') {
          return delta.text === '' ? [] : [{ type: 'text', text: delta.text }];
        }
        if (delta.type !== 'citations_delta') return [];
        const { citation } = delta;
        const documentIndex = 'document_index' in citation ? citation.document_index : undefined;
        const source =
          citation.type === 'char_location' ? documents[citation.document_index] : undefined;
        if (source === undefined) {
          droppedCitations.push(
            documentIndex === undefined
              ? { type: citation.type }
              : { type: citation.type, documentIndex },
          );
          return [];
        }
        if (source.kind !== 'provision' || cited.has(source.provisionId)) return [];
        cited.add(source.provisionId);
        return [{ type: 'source', provisionId: source.provisionId }];
      }
      default:
        return [];
    }
  }

  return {
    read,
    get usage() {
      return usage;
    },
    get stopReason() {
      return stopReason;
    },
    droppedCitations,
  };
}

/**
 * The usage after an event that reports it. The first event reports the
 * input, and later ones the output so far. A count that an event leaves
 * out keeps its earlier value.
 */
function withUsage(previous: TokenUsage, usage: Usage | MessageDeltaUsage): TokenUsage {
  const cacheWrite = usage.cache_creation_input_tokens;
  const byTime = 'cache_creation' in usage ? usage.cache_creation : null;
  let { cacheWrite5m, cacheWrite1h } = previous;
  if (byTime !== null) {
    cacheWrite5m = byTime.ephemeral_5m_input_tokens;
    cacheWrite1h = byTime.ephemeral_1h_input_tokens;
  } else if (cacheWrite !== null) {
    // Without the split, the writes are taken as five-minute writes, which
    // is all that the gateway asks for.
    cacheWrite5m = cacheWrite - cacheWrite1h;
  }
  return {
    input: usage.input_tokens ?? previous.input,
    cacheWrite5m,
    cacheWrite1h,
    cacheRead: usage.cache_read_input_tokens ?? previous.cacheRead,
    output: usage.output_tokens,
  };
}
