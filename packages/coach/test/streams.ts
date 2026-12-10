// Model event streams for the tests, in the shape that the Messages API
// streams them. The tests replay them instead of calling the model.
import type {
  RawContentBlockDeltaEvent,
  RawContentBlockStartEvent,
  RawContentBlockStopEvent,
  RawMessageDeltaEvent,
  RawMessageStartEvent,
  RawMessageStopEvent,
  RawMessageStreamEvent,
  StopReason,
  Usage,
} from '@anthropic-ai/sdk/resources/messages';

export function messageStart(usage: Partial<Usage> = {}): RawMessageStartEvent {
  return {
    type: 'message_start',
    message: {
      id: 'msg_test',
      type: 'message',
      role: 'assistant',
      model: 'eu.anthropic.claude-haiku-5-5',
      content: [],
      container: null,
      diagnostics: null,
      stop_reason: null,
      stop_details: null,
      stop_sequence: null,
      usage: {
        input_tokens: 0,
        output_tokens: 1,
        cache_creation_input_tokens: 0,
        cache_read_input_tokens: 0,
        cache_creation: { ephemeral_5m_input_tokens: 0, ephemeral_1h_input_tokens: 0 },
        inference_geo: null,
        output_tokens_details: null,
        server_tool_use: null,
        service_tier: 'standard',
        speed: null,
        ...usage,
      },
    },
  };
}

export function textStart(index: number): RawContentBlockStartEvent {
  return {
    type: 'content_block_start',
    index,
    content_block: { type: 'text', text: '', citations: null },
  };
}

export function thinkingStart(index: number): RawContentBlockStartEvent {
  return {
    type: 'content_block_start',
    index,
    content_block: { type: 'thinking', thinking: '', signature: '' },
  };
}

export function textDelta(index: number, text: string): RawContentBlockDeltaEvent {
  return { type: 'content_block_delta', index, delta: { type: 'text_delta', text } };
}

export function thinkingDelta(index: number, thinking: string): RawContentBlockDeltaEvent {
  return { type: 'content_block_delta', index, delta: { type: 'thinking_delta', thinking } };
}

/** A citation of a passage of a plain text document. */
export function citation(
  index: number,
  documentIndex: number,
  citedText: string,
): RawContentBlockDeltaEvent {
  return {
    type: 'content_block_delta',
    index,
    delta: {
      type: 'citations_delta',
      citation: {
        type: 'char_location',
        cited_text: citedText,
        document_index: documentIndex,
        document_title: null,
        start_char_index: 0,
        end_char_index: citedText.length,
        file_id: null,
      },
    },
  };
}

export function blockStop(index: number): RawContentBlockStopEvent {
  return { type: 'content_block_stop', index };
}

export function messageDelta(stopReason: StopReason, outputTokens: number): RawMessageDeltaEvent {
  return {
    type: 'message_delta',
    delta: { container: null, stop_details: null, stop_reason: stopReason, stop_sequence: null },
    usage: {
      input_tokens: null,
      cache_creation_input_tokens: null,
      cache_read_input_tokens: null,
      output_tokens: outputTokens,
      output_tokens_details: null,
      server_tool_use: null,
    },
  };
}

export const messageStop: RawMessageStopEvent = { type: 'message_stop' };

/**
 * An answer about test-q-1-01 that cites the wording of its provision,
 * which is document 3 of the request after the three explanations.
 */
export function citedAnswer(): RawMessageStreamEvent[] {
  return [
    messageStart({
      input_tokens: 40,
      cache_creation_input_tokens: 1800,
      cache_read_input_tokens: 0,
      cache_creation: { ephemeral_5m_input_tokens: 1800, ephemeral_1h_input_tokens: 0 },
    }),
    textStart(0),
    textDelta(0, 'Answer A is right, '),
    blockStop(0),
    textStart(1),
    citation(1, 3, 'Detta är den påhittade lydelsen av 1 kap. 1 §'),
    textDelta(1, 'because test rule 1.1 says so.'),
    blockStop(1),
    messageDelta('end_turn', 60),
    messageStop,
  ];
}
