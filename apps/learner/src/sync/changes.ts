// Tells the sync that the learner made something new on the device: an
// answer, a submitted exam or a changed setting. The sync then starts
// within 5 seconds (SWR-APP-086).

type Listener = () => void;

const listeners = new Set<Listener>();

/** Notes a new answer, a submitted exam or a changed setting. */
export function noteChange(): void {
  for (const listener of listeners) listener();
}

/** Calls the listener at each change, until the returned function is called. */
export function onChange(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
