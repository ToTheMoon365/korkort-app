// The test coach of a development build without the API's address (D-177),
// so that the coach can be tried on a phone before the pilot's server runs,
// as the sign-in has its test server (D-137). It answers through the same
// updates as the gateway (client.ts), so that the conversation and its
// screen stay the same, and it never reaches the network: after a wait, in
// which the coach's bubble shows its typing dots, it writes a fixed answer
// word by word, which says that the AI coach is not set up yet. It allows
// the free version's 3 questions a day, which it counts by the phone's
// calendar day in the SQLite key-value store for small preferences, where
// the AI notice is kept too (notice.ts). A release build never has it, and
// says instead that the coach opens when the pilot's server runs (D-116).
import Storage from 'expo-sqlite/kv-store';

import type { CoachUpdate } from './client';

/** The coach questions a day of the free version, which the test coach allows (SWR-APP-229). */
export const freeQuestions = 3;
/** How long the test coach takes before its answer starts, so that the typing dots show (SWR-APP-228). */
export const thinkingTime = 1500;
/** How long the test coach takes for each word of its answer. */
export const wordTime = 60;

/** The day and the number of the questions asked on it, such as "2026-12-22 2". */
const key = 'testCoachQuestions';

/** The phone's calendar day, such as 2026-12-22. */
function dayOf(at: Date): string {
  const two = (value: number) => String(value).padStart(2, '0');
  return `${String(at.getFullYear())}-${two(at.getMonth() + 1)}-${two(at.getDate())}`;
}

/** The questions that the learner has asked the test coach on the day. */
function askedOn(day: string): number {
  const [storedDay, count] = (Storage.getItemSync(key) ?? '').split(' ');
  const asked = Number(count);
  return storedDay === day && Number.isInteger(asked) && asked > 0 ? asked : 0;
}

/** The questions that the learner has left today with the test coach (SWR-APP-229). */
export function testQuestionsLeft(now = new Date()): number {
  return Math.max(0, freeQuestions - askedOn(dayOf(now)));
}

/** Waits the time, or until the signal aborts. */
function pause(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    if (signal.aborted) {
      resolve();
      return;
    }
    const finish = () => {
      clearTimeout(timer);
      signal.removeEventListener('abort', finish);
      resolve();
    };
    const timer = setTimeout(finish, ms);
    signal.addEventListener('abort', finish);
  });
}

/** The words of a text, each with the spaces after it, as the answer arrives. */
function wordsOf(text: string): string[] {
  return text.match(/\S+\s*/g) ?? [];
}

/**
 * Asks the test coach, which answers with the fixed answer in the content
 * language. The question counts at once, as at the gateway (SWR-AI-009), and
 * a question after the last of the day gets the gateway's refusal. Leaving
 * the coach ends the answer.
 */
export async function* askTestCoach(
  answer: string,
  signal: AbortSignal,
  now: () => Date = () => new Date(),
): AsyncGenerator<CoachUpdate> {
  const day = dayOf(now());
  const asked = askedOn(day);
  if (asked >= freeQuestions) {
    yield { type: 'error', error: 'daily-limit', questionsLeft: 0 };
    return;
  }
  Storage.setItemSync(key, `${day} ${String(asked + 1)}`);
  await pause(thinkingTime, signal);
  for (const word of wordsOf(answer)) {
    if (signal.aborted) return;
    yield { type: 'text', text: word };
    await pause(wordTime, signal);
  }
  if (!signal.aborted) yield { type: 'end', questionsLeft: freeQuestions - asked - 1 };
}
