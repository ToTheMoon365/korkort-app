// Asks the coach through the API (SWR-APP-035) and reads the answer as it
// arrives (SWR-APP-037). The API streams one JSON event per line
// (services/api/README.md), and the app checks each event with the
// gateway's own schema.
import { coachEventSchema, type CoachEvent, type CoachQuestion } from '@teoriproffs/coach/protocol';

/** The part of a streamed response body that the client reads. */
interface StreamReader {
  read(): Promise<{ done: false; value: Uint8Array } | { done: true; value?: Uint8Array }>;
  cancel(): Promise<void>;
}

/** The part of a response that the client reads. */
interface StreamedResponse {
  status: number;
  body: { getReader(): StreamReader } | null;
}

/**
 * The part of `fetch` that the client uses. The app passes the fetch of
 * expo/fetch, whose response body streams, and tests answer as the API does.
 */
export type StreamFetch = (
  url: string,
  init: { method: 'POST'; headers: Record<string, string>; body: string; signal: AbortSignal },
) => Promise<StreamedResponse>;

/**
 * Why a question got no answer, apart from the gateway's own errors: the
 * coach is unavailable (SWR-APP-042), the account has no access to the
 * package, or the session has ended.
 */
export type CoachFailure = 'unavailable' | 'no-access' | 'signed-out';

/** What the app learns while it asks: the gateway's events, or a failure. */
export type CoachUpdate = CoachEvent | { type: 'failure'; failure: CoachFailure };

/**
 * Sends the question and yields the events of the answer as they arrive. It
 * ends after the gateway's `end` or `error` event, or with one failure: when
 * the network or the API fails, when the stream breaks off or holds an event
 * that the app does not know. When the signal aborts, because the learner
 * has left the coach, it ends without a failure.
 */
export async function* askCoach(
  fetch: StreamFetch,
  apiUrl: string,
  token: string,
  question: CoachQuestion,
  signal: AbortSignal,
): AsyncGenerator<CoachUpdate, void, undefined> {
  let response: StreamedResponse;
  try {
    response = await fetch(`${apiUrl.replace(/\/$/, '')}/api/coach`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
      body: JSON.stringify(question),
      signal,
    });
  } catch {
    if (!signal.aborted) yield failure('unavailable');
    return;
  }
  if (response.status !== 200 || response.body === null) {
    yield failure(failureOf(response.status));
    return;
  }

  const reader = response.body.getReader();
  try {
    for await (const line of linesOf(reader)) {
      if (line.trim() === '') continue;
      const event = eventOf(line);
      if (event === undefined) {
        await reader.cancel().catch(() => undefined);
        break;
      }
      yield event;
      if (event.type === 'end' || event.type === 'error') return;
    }
  } catch {
    if (signal.aborted) return;
  }
  // The stream broke off before the answer ended.
  yield failure('unavailable');
}

function failure(reason: CoachFailure): CoachUpdate {
  return { type: 'failure', failure: reason };
}

/**
 * What an HTTP status other than 200 means: 401 that the session has ended,
 * 403 that the account has no access to the package, and anything else,
 * such as 503 while the coach is switched off, that it is unavailable.
 */
function failureOf(status: number): CoachFailure {
  if (status === 401) return 'signed-out';
  return status === 403 ? 'no-access' : 'unavailable';
}

/**
 * The lines of a streamed body, decoded as UTF-8. A character whose bytes
 * are split between two parts of the stream, as Arabic letters may be, is
 * decoded once both parts have arrived.
 */
async function* linesOf(reader: StreamReader): AsyncGenerator<string, void, undefined> {
  const decoder = new TextDecoder();
  let pending = '';
  for (;;) {
    const part = await reader.read();
    pending += part.done ? decoder.decode() : decoder.decode(part.value, { stream: true });
    const lines = pending.split('\n');
    pending = lines.pop() ?? '';
    yield* lines;
    if (part.done) break;
  }
  if (pending !== '') yield pending;
}

/** The event on a line, or undefined when the line holds no event that the app knows. */
function eventOf(line: string): CoachEvent | undefined {
  try {
    const parsed = coachEventSchema.safeParse(JSON.parse(line));
    return parsed.success ? parsed.data : undefined;
  } catch {
    return undefined;
  }
}
