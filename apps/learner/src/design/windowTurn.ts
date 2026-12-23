// One window at a time (D-188). A sheet, a dialog and a question at the start
// each open in a window over the app, and an iPhone shows only one of them: a
// second one that opens meanwhile never comes, and the app does not know it.
// What the learner opens meets no other window, because a window covers the
// app. What comes by itself, such as the popup of an exam that the learner
// left, waits for its turn here.
import { useEffect, useState } from 'react';

/** How long no window has shown when one comes by itself, so that the one before it has gone out, in ms. */
const restMs = 500;

/** A window that waits for its turn. */
interface Waiting {
  open: () => void;
}

/** The windows that show now. */
const showing = new Set<object>();
let waiting: readonly Waiting[] = [];
let rest: ReturnType<typeof setTimeout> | undefined;

/** Gives the next window its turn, once no window has shown for a while. */
function settle(): void {
  clearTimeout(rest);
  rest =
    waiting.length === 0
      ? undefined
      : setTimeout(() => {
          const [next] = waiting;
          // A window that the learner opened meanwhile comes first, and settles again when it goes.
          if (next === undefined || showing.size > 0) return;
          waiting = waiting.slice(1);
          showing.add(next);
          next.open();
        }, restMs);
}

function gone(window: object): void {
  if (showing.delete(window)) settle();
}

/** Says that a window which the learner opened shows, so that none comes over it by itself. */
export function useOpenWindow(open: boolean): void {
  useEffect(() => {
    if (!open) return undefined;
    const window = {};
    showing.add(window);
    return () => {
      gone(window);
    };
  }, [open]);
}

/**
 * Whether a window that comes by itself may show now: from its turn until it
 * no longer wants to.
 *
 * @param first Whether it goes before the others that wait, as when time runs.
 */
export function useWindowTurn(wants: boolean, first = false): boolean {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!wants) return undefined;
    const window: Waiting = {
      open: () => {
        setOpen(true);
      },
    };
    waiting = first ? [window, ...waiting] : [...waiting, window];
    settle();
    return () => {
      waiting = waiting.filter((other) => other !== window);
      setOpen(false);
      gone(window);
    };
  }, [wants, first]);
  return wants && open;
}
