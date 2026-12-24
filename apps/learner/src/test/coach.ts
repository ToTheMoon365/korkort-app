// A stand-in for the API's coach route (POST /api/coach) for the tests: it
// answers with the status and the stream of JSON lines that the route sends
// (services/api/src/coach.ts), part by part, with the given pauses.
import type { CoachEvent } from '@teoriproffs/coach/protocol';

/** A part of the streamed body, as text or bytes, sent after a pause in milliseconds. */
export interface StreamPart {
  data: string | Uint8Array;
  pauseMs?: number;
}

/** The lines of the events, as the route writes them. */
export function eventLines(events: readonly CoachEvent[]): string {
  return events.map((event) => `${JSON.stringify(event)}\n`).join('');
}

/** A response whose body streams the parts. */
export function streamedResponse(status: number, parts: readonly StreamPart[]) {
  const encoder = new TextEncoder();
  let next = 0;
  return {
    status,
    body: {
      getReader: () => ({
        read: async (): Promise<
          { done: false; value: Uint8Array } | { done: true; value?: Uint8Array }
        > => {
          const part = parts[next];
          if (part === undefined) return { done: true };
          next += 1;
          if (part.pauseMs !== undefined) {
            await new Promise((resolve) => setTimeout(resolve, part.pauseMs));
          }
          const { data } = part;
          return { done: false, value: typeof data === 'string' ? encoder.encode(data) : data };
        },
        cancel: () => Promise.resolve(),
      }),
    },
  };
}

/** A request that reached the stand-in. */
export interface CoachCall {
  url: string;
  authorization: string | undefined;
  body: unknown;
}
