// The Bedrock adapter against recorded responses in Bedrock's wire format:
// AWS's binary event stream, whose chunks carry the Messages API's events.
// No test calls the live model (WP-020, acceptance criterion 2).
import { crc32 } from 'node:zlib';

import { citedAnswer } from '@teoriproffs/coach/testing';
import { afterEach, describe, expect, it } from 'vitest';

import { bedrockModel } from '../src/index.ts';
import { ask, citedEvents, learner, testCoach, type ModelEvent } from './coach-helpers.ts';
import { testApi, type TestApi } from './harness.ts';

let api: TestApi;

afterEach(async () => {
  await api.close();
});

/** One message of AWS's event stream: a prelude, string headers, the payload and checksums. */
function eventMessage(headers: Record<string, string>, payload: Buffer): Buffer {
  const headerBytes = Buffer.concat(
    Object.entries(headers).map(([name, value]) => {
      const nameBytes = Buffer.from(name);
      const valueBytes = Buffer.from(value);
      const header = Buffer.alloc(4 + nameBytes.length + valueBytes.length);
      header.writeUInt8(nameBytes.length, 0);
      nameBytes.copy(header, 1);
      // Type 7 is a string.
      header.writeUInt8(7, 1 + nameBytes.length);
      header.writeUInt16BE(valueBytes.length, 2 + nameBytes.length);
      valueBytes.copy(header, 4 + nameBytes.length);
      return header;
    }),
  );
  const length = 12 + headerBytes.length + payload.length + 4;
  const message = Buffer.alloc(length);
  message.writeUInt32BE(length, 0);
  message.writeUInt32BE(headerBytes.length, 4);
  message.writeUInt32BE(crc32(message.subarray(0, 8)), 8);
  headerBytes.copy(message, 12);
  payload.copy(message, 12 + headerBytes.length);
  message.writeUInt32BE(crc32(message.subarray(0, length - 4)), length - 4);
  return message;
}

/** A model answer as Bedrock streams it: each event as the base64 bytes of a chunk. */
function bedrockStream(events: readonly ModelEvent[]): Uint8Array<ArrayBuffer> {
  const stream = Buffer.concat(
    events.map((event) =>
      eventMessage(
        { ':event-type': 'chunk', ':content-type': 'application/json', ':message-type': 'event' },
        Buffer.from(
          JSON.stringify({ bytes: Buffer.from(JSON.stringify(event)).toString('base64') }),
        ),
      ),
    ),
  );
  return new Uint8Array(stream);
}

interface Call {
  url: string;
  headers: Headers;
  body: Record<string, unknown>;
}

/** A network that answers every call with the response, and records the calls. */
function network(response: () => Response) {
  const calls: Call[] = [];
  const send: typeof fetch = (input, init) => {
    calls.push({
      url: input instanceof Request ? input.url : input.toString(),
      headers: new Headers(init?.headers),
      body: JSON.parse(typeof init?.body === 'string' ? init.body : '{}') as Record<
        string,
        unknown
      >,
    });
    return Promise.resolve(response());
  };
  return { send, calls };
}

const keys = { accessKeyId: 'AKIATEORIPROFFSTEST', secretAccessKey: 'test-secret' };

describe('the Bedrock adapter (ADR-005)', () => {
  it('calls the EU inference profile from Paris, signed with the IAM keys, and streams the decoded answer', async () => {
    const { send, calls } = network(
      () =>
        new Response(bedrockStream(citedAnswer()), {
          headers: { 'content-type': 'application/vnd.amazon.eventstream' },
        }),
    );
    api = await testApi({
      coach: testCoach(bedrockModel({ ...keys, fetch: send })),
      log: () => undefined,
    });
    const { token } = await learner(api);

    const { events } = await ask(api, token);

    expect(events).toEqual(citedEvents(19));
    expect(calls).toHaveLength(1);
    const [call] = calls;
    expect(call?.url).toBe(
      'https://bedrock-runtime.eu-west-3.amazonaws.com/model/eu.anthropic.claude-haiku-5-5/invoke-with-response-stream',
    );
    expect(call?.headers.get('authorization')).toMatch(
      /^AWS4-HMAC-SHA256 Credential=AKIATEORIPROFFSTEST\/\d{8}\/eu-west-3\/bedrock\/aws4_request, /,
    );
    expect(call?.body).toMatchObject({
      // The SDK names the version of the Messages API that it speaks.
      anthropic_version: expect.any(String) as unknown,
      max_tokens: 1024,
      thinking: { type: 'disabled' },
    });
    expect(call?.body).not.toHaveProperty('model');
    expect(JSON.stringify(call?.body.messages)).toContain('Why is A right?');
  });

  it('ends with unavailable and does not count the question when Bedrock refuses the call', async () => {
    const { send, calls } = network(() =>
      Response.json(
        { message: 'You do not have access to the model with the specified model ID.' },
        { status: 403, headers: { 'x-amzn-errortype': 'AccessDeniedException:http://internal' } },
      ),
    );
    api = await testApi({
      coach: testCoach(bedrockModel({ ...keys, fetch: send })),
      log: () => undefined,
    });
    const { token } = await learner(api);

    const { events } = await ask(api, token);

    expect(events).toEqual([{ type: 'error', error: 'unavailable', questionsLeft: 20 }]);
    expect(calls).toHaveLength(1);
  });
});
