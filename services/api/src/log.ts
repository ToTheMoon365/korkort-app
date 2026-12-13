/** A value in a log entry: a count, a cost, a code or an ID, never a text that a person wrote. */
export type LogValue = string | number | boolean | null | { [field: string]: LogValue };

/**
 * One entry of the API's log: what happened and the facts about it. An entry
 * holds no identity number, payment data, sign-in code, session token or
 * text of a coach conversation (SWR-API-091, SWR-AI-025).
 */
export interface LogEntry {
  event: string;
  [field: string]: LogValue;
}

export type LogLevel = 'info' | 'warn' | 'error';

/** Writes the API's log. */
export type Logger = (level: LogLevel, entry: LogEntry) => void;

/** Writes each entry as one line of JSON, which the hosting's log collects (ADR-003). */
export const jsonLogger: Logger = (level, entry) => {
  const line = JSON.stringify({ level, time: new Date().toISOString(), ...entry });
  if (level === 'info') console.log(line);
  else console.error(line);
};
