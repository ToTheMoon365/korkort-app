// Whether the app is getting to know a new learner right now (S31, D-140).
// It lives only in memory: the right code of a new account starts it, and the
// end of S31 or the skip ends it. If the app closes during S31, the next start
// opens the home screen, so that S31 shows only once (SWR-APP-154).
const listeners = new Set<() => void>();
let active = false;

function changed(): void {
  listeners.forEach((listener) => {
    listener();
  });
}

export const introduction = {
  /** Whether S31 shows now. */
  active: (): boolean => active,
  start: (): void => {
    active = true;
    changed();
  },
  end: (): void => {
    if (!active) return;
    active = false;
    changed();
  },
  /** Calls the listener when S31 starts or ends. */
  subscribe: (listener: () => void): (() => void) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};
