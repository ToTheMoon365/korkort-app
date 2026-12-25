// Tells the sync that the learner made something new on the device: an
// answer, a submitted exam or a changed setting. The sync then starts
// within 5 seconds (SWR-APP-086). And tells the pages when the app itself
// changed the study in the store behind them, and when a sync has ended.

type Listener = () => void;

const listeners = new Set<Listener>();
const pageListeners = new Set<Listener>();
const syncListeners = new Set<Listener>();

/** Notes a new answer, a submitted exam or a changed setting. */
export function noteChange(): void {
  for (const listener of listeners) listener();
}

/** Calls the listener at each change, until the returned function is called. */
export function onChange(listener: Listener): () => void {
  return listen(listeners, listener);
}

/**
 * Notes that the app changed the study behind the page that shows, such as an
 * exam that it submitted while the learner did something else (D-188), so
 * that the pages read the store again.
 */
export function noteBehindPages(): void {
  for (const listener of pageListeners) listener();
}

/** Calls the listener each time the study changed behind the pages, until the returned function is called. */
export function onBehindPages(listener: Listener): () => void {
  return listen(pageListeners, listener);
}

/** Notes that a sync has ended, with or without an answer. */
export function noteSynced(): void {
  for (const listener of syncListeners) listener();
}

/** Calls the listener after each sync, until the returned function is called. */
export function onSynced(listener: Listener): () => void {
  return listen(syncListeners, listener);
}

/** Calls the listener each time the study in the store may have changed, by the learner, the app or a sync. */
export function onStudy(listener: Listener): () => void {
  const stops = [onChange(listener), onBehindPages(listener), onSynced(listener)];
  return () => {
    for (const stop of stops) stop();
  };
}

function listen(to: Set<Listener>, listener: Listener): () => void {
  to.add(listener);
  return () => {
    to.delete(listener);
  };
}
