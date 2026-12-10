import type { RawMessageStreamEvent } from '@anthropic-ai/sdk/resources/messages';
import { describe, expect, it } from 'vitest';

import { answerReader, type AnswerPart, type DocumentSource } from '../src/index.ts';

import {
  blockStop,
  citation,
  citedAnswer,
  messageDelta,
  messageStart,
  messageStop,
  textDelta,
  textStart,
  thinkingDelta,
  thinkingStart,
} from './streams.ts';

const documents: DocumentSource[] = [
  { kind: 'explanation', optionId: 'a' },
  { kind: 'explanation', optionId: 'b' },
  { kind: 'explanation', optionId: 'c' },
  { kind: 'provision', provisionId: 'testforordningen-1-1' },
  { kind: 'provision', provisionId: 'testforordningen-1-2' },
];

function readAll(events: RawMessageStreamEvent[]) {
  const reader = answerReader(documents);
  const parts: AnswerPart[] = events.flatMap((event) => reader.read(event));
  return { reader, parts };
}

describe('the answer reader', () => {
  it('passes the text on and maps each citation of a provision to its ID (SWR-AI-003)', () => {
    const { reader, parts } = readAll(citedAnswer());
    expect(parts).toEqual([
      { type: 'text', text: 'Answer A is right, ' },
      { type: 'source', provisionId: 'testforordningen-1-1' },
      { type: 'text', text: 'because test rule 1.1 says so.' },
    ]);
    expect(reader.stopReason).toBe('end_turn');
    expect(reader.droppedCitations).toEqual([]);
  });

  it('names each provision once, and leaves out citations of explanations', () => {
    const { parts } = readAll([
      messageStart(),
      textStart(0),
      citation(0, 4, 'lydelsen av 1 kap. 2 §'),
      citation(0, 1, 'Answer B is wrong'),
      textDelta(0, 'First.'),
      citation(0, 4, 'lydelsen av 1 kap. 2 §'),
      citation(0, 3, 'lydelsen av 1 kap. 1 §'),
      textDelta(0, 'Second.'),
      blockStop(0),
      messageDelta('end_turn', 20),
      messageStop,
    ]);
    expect(parts).toEqual([
      { type: 'source', provisionId: 'testforordningen-1-2' },
      { type: 'text', text: 'First.' },
      { type: 'source', provisionId: 'testforordningen-1-1' },
      { type: 'text', text: 'Second.' },
    ]);
  });

  it('drops a citation of a document that was not sent, and keeps it for the log', () => {
    const { reader, parts } = readAll([
      messageStart(),
      textStart(0),
      citation(0, 5, 'a passage from nowhere'),
      citation(0, -1, 'another one'),
      textDelta(0, 'Text.'),
      blockStop(0),
      messageDelta('end_turn', 5),
      messageStop,
    ]);
    expect(parts).toEqual([{ type: 'text', text: 'Text.' }]);
    expect(reader.droppedCitations).toEqual([
      { type: 'char_location', documentIndex: 5 },
      { type: 'char_location', documentIndex: -1 },
    ]);
  });

  it('never passes thinking on, and skips empty text', () => {
    const { parts } = readAll([
      messageStart(),
      thinkingStart(0),
      thinkingDelta(0, 'The learner asks about option C.'),
      blockStop(0),
      textStart(1),
      textDelta(1, ''),
      textDelta(1, 'C is wrong.'),
      blockStop(1),
      messageDelta('end_turn', 30),
      messageStop,
    ]);
    expect(parts).toEqual([{ type: 'text', text: 'C is wrong.' }]);
  });

  it('counts the tokens of the call the way they are billed', () => {
    const { reader } = readAll(citedAnswer());
    expect(reader.usage).toEqual({
      input: 40,
      cacheWrite5m: 1800,
      cacheWrite1h: 0,
      cacheRead: 0,
      output: 60,
    });

    const cached = answerReader(documents);
    cached.read(
      messageStart({
        input_tokens: 25,
        cache_creation_input_tokens: 0,
        cache_read_input_tokens: 1800,
        cache_creation: null,
      }),
    );
    expect(cached.usage).toEqual({
      input: 25,
      cacheWrite5m: 0,
      cacheWrite1h: 0,
      cacheRead: 1800,
      output: 1,
    });
    cached.read(messageDelta('max_tokens', 1024));
    expect(cached.usage.output).toBe(1024);
    expect(cached.stopReason).toBe('max_tokens');
  });
});
